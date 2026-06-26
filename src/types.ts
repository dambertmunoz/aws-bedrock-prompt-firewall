export type FirewallDecision = 'allow' | 'review' | 'deny';

export interface Finding { code: string; severity: 'low' | 'medium' | 'high' | 'critical'; message: string; evidence?: string; }
export interface FirewallOptions { allowPII?: boolean; maxPromptLength?: number; }
export interface FirewallResult { decision: FirewallDecision; score: number; findings: Finding[]; sanitizedPrompt: string; }
