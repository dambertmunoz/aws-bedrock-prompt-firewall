import { assessPrompt } from './firewall.js';
const prompt = process.argv.slice(2).join(' ');
console.log(JSON.stringify(assessPrompt(prompt), null, 2));
