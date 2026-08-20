import assert from 'node:assert/strict';
import { test } from 'node:test';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { analyzeProject } from '../src/analyzer.js';
import { renderHtml, renderSarif } from '../src/reporters.js';

const fixture = path.join(path.dirname(fileURLToPath(import.meta.url)), 'fixtures');

test('detects permission, Apex, and confirmation risks', async () => {
  const report = await analyzeProject(fixture);
  const ids = new Set(report.findings.map((finding) => finding.ruleId));
  assert.deepEqual(ids, new Set(['BND-A001', 'BND-A002', 'BND-A004', 'BND-P001', 'BND-G001']));
  assert.equal(report.summary.severity.critical, 1);
  assert.equal(report.summary.severity.high, 4);
});

test('builds agent action and target relationships', async () => {
  const report = await analyzeProject(fixture);
  assert.equal(report.graph.nodes.length, 5);
  assert.equal(report.graph.edges.length, 4);
  assert.equal(report.graph.nodes.find((node) => node.label === 'update_contact').confirmation, false);
  assert.equal(report.findings.filter((finding) => finding.ruleId === 'BND-G001').length, 1);
});

test('emits portable HTML and SARIF reports', async () => {
  const report = await analyzeProject(fixture);
  const html = renderHtml(report);
  const sarif = renderSarif(report);
  assert.match(html, /Boundary report/);
  assert.equal(sarif.version, '2.1.0');
  assert.equal(sarif.runs[0].results.length, report.findings.length);
});
