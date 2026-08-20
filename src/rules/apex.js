import { lineAt } from '../files.js';

function finding(ruleId, severity, message, file, offset, evidence) {
  return { ruleId, severity, message, path: file.path, line: lineAt(file.content, offset), evidence };
}

export function scanApex(file) {
  const findings = [];
  const source = file.content;
  if (/Test\.cls$/i.test(file.path) || /@IsTest\b/i.test(source)) return findings;
  if (!/@InvocableMethod\b/.test(source)) return findings;

  const declaration = /\b(public|global)\s+(?:(with|without|inherited)\s+sharing\s+)?class\s+\w+/i.exec(source);
  if (!declaration || !/\b(with|inherited)\s+sharing\b/i.test(declaration[0])) {
    findings.push(finding('BND-A001', 'high', 'Invocable Apex class does not declare with sharing or inherited sharing.', file, declaration?.index ?? 0, declaration?.[0] ?? 'class declaration not found'));
  }

  for (const match of source.matchAll(/\[(\s*SELECT\b[\s\S]*?)\]/gi)) {
    if (!/\bWITH\s+USER_MODE\b/i.test(match[0])) {
      findings.push(finding('BND-A002', 'high', 'SOQL in an invocable action does not enforce field and object access with USER_MODE.', file, match.index, match[0].slice(0, 180)));
    }
  }

  for (const match of source.matchAll(/Database\.query\s*\(([^;]+)\)/gi)) {
    if (!/AccessLevel\.USER_MODE/i.test(match[0])) {
      findings.push(finding('BND-A003', 'high', 'Dynamic SOQL in an invocable action does not use AccessLevel.USER_MODE.', file, match.index, match[0].slice(0, 180)));
    }
  }

  for (const match of source.matchAll(/(^|[;{}]\s*)(insert|update|upsert|delete|undelete|merge)\s+(?!as\s+user\b)/gim)) {
    findings.push(finding('BND-A004', 'high', 'DML in an invocable action is not explicitly performed as the running user.', file, match.index + match[1].length, match[0].trim()));
  }
  return findings;
}
