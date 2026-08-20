function escape(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character]);
}

export function renderSarif(report) {
  const levels = { critical: 'error', high: 'error', medium: 'warning', low: 'note' };
  return {
    version: '2.1.0',
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    runs: [{
      tool: {
        driver: {
          name: 'Boundary',
          informationUri: 'https://github.com',
          rules: Object.entries(report.rules).map(([id, rule]) => ({ id, shortDescription: { text: rule.title }, help: { text: rule.remediation } }))
        }
      },
      results: report.findings.map((finding) => ({
        ruleId: finding.ruleId,
        level: levels[finding.severity],
        message: { text: finding.message },
        locations: [{ physicalLocation: { artifactLocation: { uri: finding.path }, region: { startLine: finding.line } } }]
      }))
    }]
  };
}

export function renderHtml(report) {
  const cards = ['critical', 'high', 'medium', 'low'].map((severity) => `<div class="card ${severity}"><strong>${report.summary.severity[severity]}</strong><span>${severity}</span></div>`).join('');
  const rows = report.findings.map((finding) => `<tr><td><span class="pill ${escape(finding.severity)}">${escape(finding.severity)}</span></td><td><strong>${escape(report.rules[finding.ruleId].title)}</strong><br><small>${escape(finding.message)}</small></td><td><code>${escape(finding.path)}:${finding.line}</code></td><td>${escape(report.rules[finding.ruleId].remediation)}</td></tr>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Boundary report</title><style>
:root{color-scheme:dark;--bg:#09111f;--panel:#121d2f;--line:#26354d;--text:#edf4ff;--muted:#9eb0c8;--accent:#6ee7d8}*{box-sizing:border-box}body{margin:0;background:radial-gradient(circle at top right,#18314b 0,var(--bg) 42%);color:var(--text);font:15px/1.55 ui-sans-serif,system-ui,sans-serif}main{max-width:1180px;margin:auto;padding:64px 28px}header{display:flex;justify-content:space-between;gap:30px;align-items:end;margin-bottom:35px}h1{font-size:54px;letter-spacing:-.045em;margin:0}h1 span{color:var(--accent)}p{color:var(--muted);margin:8px 0}.cards{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin:28px 0}.card{background:var(--panel);border:1px solid var(--line);border-top:3px solid;border-radius:12px;padding:19px}.card strong{font-size:32px;display:block}.card span{text-transform:uppercase;color:var(--muted);font-size:11px;letter-spacing:.12em}.critical{border-color:#fb7185}.high{border-color:#f97316}.medium{border-color:#facc15}.low{border-color:#60a5fa}section{background:rgba(18,29,47,.92);border:1px solid var(--line);border-radius:15px;overflow:hidden}table{border-collapse:collapse;width:100%}th,td{text-align:left;padding:15px;border-bottom:1px solid var(--line);vertical-align:top}th{color:var(--muted);font-size:11px;text-transform:uppercase;letter-spacing:.1em}small{color:var(--muted)}code{color:#c4b5fd}.pill{display:inline-block;border:1px solid;border-radius:99px;padding:3px 8px;font-size:10px;text-transform:uppercase}@media(max-width:800px){header{display:block}h1{font-size:42px}.cards{grid-template-columns:repeat(2,1fr)}section{overflow:auto}}
</style></head><body><main><header><div><p>Agentforce blast-radius analysis</p><h1><span>Boundary</span> report</h1><p>${escape(report.project)} · ${report.summary.files} files · ${escape(report.generatedAt)}</p></div><p>${report.graph.nodes.length} graph nodes · ${report.graph.edges.length} relationships</p></header><div class="cards">${cards}</div><section><table><thead><tr><th>Severity</th><th>Finding</th><th>Location</th><th>Remediation</th></tr></thead><tbody>${rows || '<tr><td colspan="4">No findings.</td></tr>'}</tbody></table></section></main></body></html>\n`;
}
