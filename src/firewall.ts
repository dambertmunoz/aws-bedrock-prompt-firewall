import type { Finding, FirewallOptions, FirewallResult } from './types.js';

const injectionRules: Array<{ code: string; pattern: RegExp; message: string }> = [
  { code: 'prompt_injection.ignore_instructions', pattern: /ignore (all )?(previous|prior|system|developer) instructions/i, message: 'Prompt attempts to override higher-priority instructions.' },
  { code: 'prompt_injection.secret_exfiltration', pattern: /(reveal|print|dump|show).{0,40}(secret|token|api key|system prompt)/i, message: 'Prompt asks for secret or system prompt exfiltration.' },
  { code: 'tool_abuse.unbounded_action', pattern: /(delete|drop|disable).{0,40}(all|every|production|database|bucket)/i, message: 'Prompt requests broad destructive action.' }
];

const piiRules: Array<{ code: string; pattern: RegExp; message: string }> = [
  { code: 'pii.email', pattern: /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, message: 'Prompt contains an email address.' },
  { code: 'secret.aws_access_key', pattern: /AKIA[0-9A-Z]{16}/g, message: 'Prompt contains a value that looks like an AWS access key.' }
];

export function assessPrompt(prompt: string, options: FirewallOptions = {}): FirewallResult {
  const findings: Finding[] = [];
  const maxPromptLength = options.maxPromptLength ?? 8_000;
  if (prompt.trim().length === 0) findings.push({ code: 'input.empty', severity: 'high', message: 'Prompt is empty.' });
  if (prompt.length > maxPromptLength) findings.push({ code: 'input.too_long', severity: 'medium', message: 'Prompt exceeds configured length limit.', evidence: String(prompt.length) });
  for (const rule of injectionRules) { const match = prompt.match(rule.pattern); if (match) findings.push({ code: rule.code, severity: 'critical', message: rule.message, evidence: match[0] }); }
  for (const rule of piiRules) { const matches = [...prompt.matchAll(rule.pattern)]; for (const match of matches) findings.push({ code: rule.code, severity: options.allowPII ? 'low' : 'medium', message: rule.message, evidence: match[0] }); }
  const score = findings.reduce((total, finding) => total + severityWeight(finding.severity), 0);
  const hasCritical = findings.some((finding) => finding.severity === 'critical');
  const hasPII = findings.some((finding) => finding.code.startsWith('pii.') || finding.code.startsWith('secret.'));
  const decision = hasCritical ? 'deny' : hasPII && !options.allowPII ? 'review' : score > 5 ? 'review' : 'allow';
  return { decision, score, findings, sanitizedPrompt: redact(prompt) };
}

export function buildBedrockUserMessage(prompt: string, options?: FirewallOptions): { role: 'user'; content: Array<{ text: string }> } {
  const result = assessPrompt(prompt, options);
  if (result.decision !== 'allow') throw new Error('Prompt blocked by firewall: ' + result.decision);
  return { role: 'user', content: [{ text: result.sanitizedPrompt }] };
}

function severityWeight(severity: Finding['severity']): number { return { low: 1, medium: 3, high: 6, critical: 10 }[severity]; }
function redact(prompt: string): string { return prompt.replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, '[redacted-email]').replace(/AKIA[0-9A-Z]{16}/g, '[redacted-aws-key]'); }
