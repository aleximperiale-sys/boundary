import { lineAt } from '../files.js';

const DANGEROUS = [
  ['ModifyAllData', 'critical'],
  ['ViewAllData', 'high'],
  ['AuthorApex', 'critical'],
  ['ManageUsers', 'critical'],
  ['CustomizeApplication', 'high']
];

export function scanPermissionSet(file) {
  const findings = [];
  for (const [permission, severity] of DANGEROUS) {
    const expression = new RegExp(`<name>${permission}</name>[\\s\\S]{0,160}<enabled>true</enabled>|<enabled>true</enabled>[\\s\\S]{0,160}<name>${permission}</name>`, 'i');
    const match = expression.exec(file.content);
    if (match) findings.push({
      ruleId: 'BND-P001',
      severity,
      message: `Permission set grants broad system permission ${permission}.`,
      path: file.path,
      line: lineAt(file.content, match.index),
      evidence: permission
    });
  }

  for (const match of file.content.matchAll(/<objectPermissions>([\s\S]*?)<\/objectPermissions>/gi)) {
    if (/<modifyAllRecords>true<\/modifyAllRecords>/i.test(match[0]) || /<viewAllRecords>true<\/viewAllRecords>/i.test(match[0])) {
      const object = /<object>([^<]+)<\/object>/i.exec(match[0])?.[1] ?? 'unknown object';
      findings.push({
        ruleId: 'BND-P002', severity: 'high',
        message: `Permission set grants all-record access to ${object}.`,
        path: file.path, line: lineAt(file.content, match.index), evidence: object
      });
    }
  }
  return findings;
}
