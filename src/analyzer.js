import path from 'node:path';
import { collectFiles } from './files.js';
import { scanApex } from './rules/apex.js';
import { scanPermissionSet } from './rules/permissions.js';
import { scanAgent } from './rules/agent.js';

const RULES = {
  'BND-A001': { title: 'Missing sharing declaration', remediation: 'Declare the invocable class with sharing or inherited sharing.' },
  'BND-A002': { title: 'SOQL without user mode', remediation: 'Add WITH USER_MODE to the static query.' },
  'BND-A003': { title: 'Dynamic SOQL without user mode', remediation: 'Call Database.query with AccessLevel.USER_MODE.' },
  'BND-A004': { title: 'DML without user mode', remediation: 'Use insert as user, update as user, or the corresponding user-mode Database method.' },
  'BND-P001': { title: 'Broad system permission', remediation: 'Replace broad permissions with the minimum object, field, class, and custom permissions required.' },
  'BND-P002': { title: 'All-record object access', remediation: 'Remove View All or Modify All unless the agent has a documented operational requirement.' },
  'BND-G001': { title: 'Mutation without confirmation', remediation: 'Set require_user_confirmation: true or document and enforce a deterministic approval gate.' },
  'BND-G002': { title: 'Sensitive output exposed', remediation: 'Set filter_from_agent: true and return only the minimum non-sensitive result.' }
};

function graphFor(files, agentActions) {
  const nodes = [];
  const edges = [];
  const known = new Set();
  const addNode = (id, type, label, metadata = {}) => {
    if (!known.has(id)) { nodes.push({ id, type, label, ...metadata }); known.add(id); }
  };

  for (const file of files) {
    if (file.path.endsWith('.agent')) {
      const agentId = `agent:${path.basename(file.path, '.agent')}`;
      addNode(agentId, 'agent', path.basename(file.path, '.agent'), { path: file.path });
      for (const action of agentActions.get(file.path) ?? []) {
        const actionId = `${agentId}:action:${action.name}`;
        const targetId = `target:${action.target}`;
        addNode(actionId, 'action', action.name, { confirmation: action.confirmation });
        addNode(targetId, action.target.split('://')[0], action.target);
        edges.push({ from: agentId, to: actionId, relation: 'can invoke' });
        edges.push({ from: actionId, to: targetId, relation: 'executes' });
      }
    }
  }
  return { nodes, edges };
}

export async function analyzeProject(root) {
  const files = await collectFiles(root);
  const findings = [];
  const agentActions = new Map();

  for (const file of files) {
    if (file.path.endsWith('.cls')) findings.push(...scanApex(file));
    else if (file.path.endsWith('.permissionset-meta.xml')) findings.push(...scanPermissionSet(file));
    else if (file.path.endsWith('.agent')) {
      const result = scanAgent(file);
      findings.push(...result.findings);
      agentActions.set(file.path, result.actions);
    }
  }
  findings.sort((a, b) => b.severity.localeCompare(a.severity) || a.path.localeCompare(b.path) || a.line - b.line);
  const severity = { critical: 0, high: 0, medium: 0, low: 0 };
  for (const finding of findings) severity[finding.severity] += 1;

  return {
    schemaVersion: '1.0',
    generatedAt: new Date().toISOString(),
    project: path.basename(root),
    summary: { files: files.length, findings: findings.length, severity },
    rules: RULES,
    graph: graphFor(files, agentActions),
    findings
  };
}
