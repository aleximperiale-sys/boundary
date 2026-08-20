#!/usr/bin/env node

import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { analyzeProject } from '../src/analyzer.js';
import { renderHtml, renderSarif } from '../src/reporters.js';

function usage() {
  console.log(`Boundary - Agentforce permission and action blast-radius analyzer

Usage:
  boundary analyze [project] [--output directory] [--fail-on severity]

Options:
  --output, -o       Report directory (default: boundary-report)
  --fail-on          Exit 1 at or above: critical, high, medium, low, none
  --help, -h         Show this help`);
}

function parseArgs(argv) {
  const args = [...argv];
  if (args[0] === 'analyze') args.shift();
  let project = '.';
  let output = 'boundary-report';
  let failOn = 'high';

  if (args[0] && !args[0].startsWith('-')) project = args.shift();
  while (args.length) {
    const flag = args.shift();
    if (flag === '--help' || flag === '-h') return { help: true };
    if (flag === '--output' || flag === '-o') output = args.shift();
    else if (flag === '--fail-on') failOn = args.shift();
    else throw new Error(`Unknown option: ${flag}`);
  }
  if (!output || !failOn) throw new Error('An option is missing its value.');
  if (!['critical', 'high', 'medium', 'low', 'none'].includes(failOn)) {
    throw new Error(`Invalid --fail-on severity: ${failOn}`);
  }
  return { project, output, failOn };
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) return usage();

  const project = path.resolve(options.project);
  const output = path.resolve(options.output);
  const report = await analyzeProject(project);
  await mkdir(output, { recursive: true });
  await Promise.all([
    writeFile(path.join(output, 'boundary-report.json'), JSON.stringify(report, null, 2) + '\n'),
    writeFile(path.join(output, 'boundary-report.sarif'), JSON.stringify(renderSarif(report), null, 2) + '\n'),
    writeFile(path.join(output, 'index.html'), renderHtml(report))
  ]);

  const counts = report.summary.severity;
  console.log(`Boundary analyzed ${report.summary.files} files and found ${report.summary.findings} findings.`);
  console.log(`critical=${counts.critical} high=${counts.high} medium=${counts.medium} low=${counts.low}`);
  console.log(`Report: ${path.join(output, 'index.html')}`);

  const rank = { critical: 4, high: 3, medium: 2, low: 1, none: 0 };
  if (rank[options.failOn] > 0 && report.findings.some((finding) => rank[finding.severity] >= rank[options.failOn])) {
    process.exitCode = 1;
  }
}

main().catch((error) => {
  console.error(`Boundary failed: ${error.message}`);
  process.exitCode = 2;
});
