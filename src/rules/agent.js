import { lineAt } from '../files.js';

const MUTATING = /(create|update|delete|close|submit|approve|reject|send|publish|assign|merge|refund|cancel)/i;
const NON_MUTATING_PREFIX = /^(preview|propose|recommend|validate|detect|check|list|get|search|summarize|analyze|explain)[_-]/i;

export function scanAgent(file) {
  const findings = [];
  const actions = [];
  const lines = file.content.split('\n');
  let current = null;

  for (let index = 0; index < lines.length; index += 1) {
    const line = lines[index];
    const actionMatch = /^\s{4,}([A-Za-z][\w-]*):\s*$/.exec(line);
    if (actionMatch && !['inputs', 'outputs', 'actions', 'reasoning', 'logic'].includes(actionMatch[1])) {
      if (current?.target) actions.push(current);
      current = { name: actionMatch[1], line: index + 1, confirmation: false };
    }
    const target = /target:\s*["']?([^"'\s]+)["']?/.exec(line);
    if (current && target) current.target = target[1];
    if (current && /require_user_confirmation:\s*(true|True)/.test(line)) current.confirmation = true;
  }
  if (current?.target) actions.push(current);

  for (const action of actions) {
    if (MUTATING.test(`${action.name} ${action.target}`) && !NON_MUTATING_PREFIX.test(action.name) && !action.confirmation) {
      findings.push({
        ruleId: 'BND-G001', severity: 'high',
        message: `Potentially mutating action ${action.name} does not require user confirmation.`,
        path: file.path, line: action.line, evidence: action.target
      });
    }
  }

  for (const match of file.content.matchAll(/filter_from_agent:\s*(false|False)/g)) {
    const nearby = file.content.slice(Math.max(0, match.index - 200), match.index + 80);
    if (/(ssn|social.security|password|secret|token|credit.card|bank.account)/i.test(nearby)) {
      findings.push({
        ruleId: 'BND-G002', severity: 'critical',
        message: 'A potentially sensitive output is explicitly exposed to the reasoning engine.',
        path: file.path, line: lineAt(file.content, match.index), evidence: nearby.trim().slice(0, 180)
      });
    }
  }
  return { findings, actions };
}
