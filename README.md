# Boundary

**Know what every Agentforce agent can reach before it reaches production.**

Boundary is a zero-dependency static analyzer for Salesforce Agentforce projects. It maps
agents to actions and executable targets, detects dangerous permission paths, and produces
reviewable HTML, JSON, and SARIF reports for security reviews and CI gates.

## Why Boundary

An Agentforce release spans more than its instructions. Its real capability is the combined
result of agent actions, Flow and Apex execution, the running user's permissions, confirmation
controls, and the data returned to the reasoning engine. Reviewing each piece separately can
miss the path that joins them.

Boundary starts with the questions a release reviewer needs answered:

- Which actions can this agent invoke?
- Which Apex classes, flows, and prompt templates sit behind those actions?
- Which actions can mutate data without confirmation?
- Does invocable Apex preserve record, object, and field access?
- Does an agent permission set grant broader access than the job requires?
- What privilege paths changed in this release?

## Quick start

Requires Node.js 20 or newer. Boundary has no runtime package dependencies.

```bash
npx github:Alex Imperiale/boundary analyze ./my-salesforce-project
```

Or clone and run it locally:

```bash
npm test
node bin/boundary.js analyze ../my-salesforce-project --output boundary-report
open boundary-report/index.html
```

The command exits with status `1` when it finds a high or critical issue. Change the gate with
`--fail-on critical`, `--fail-on medium`, or `--fail-on none`.

## What it checks

| Rule | Severity | Check |
|---|---:|---|
| `BND-A001` | High | Invocable Apex without `with sharing` or `inherited sharing` |
| `BND-A002` | High | Static SOQL without `WITH USER_MODE` |
| `BND-A003` | High | Dynamic SOQL without `AccessLevel.USER_MODE` |
| `BND-A004` | High | DML not explicitly performed as the running user |
| `BND-P001` | High to critical | Broad system permissions such as `ModifyAllData` |
| `BND-P002` | High | Object-level View All or Modify All access |
| `BND-G001` | High | Potentially mutating Agent Script action without confirmation |
| `BND-G002` | Critical | Sensitive output explicitly exposed to the reasoning engine |

These checks are intentionally explainable. Each finding includes the source location,
evidence, and a concrete remediation.

## Reports

Every analysis writes:

- `index.html`, a standalone review report
- `boundary-report.json`, the complete graph and finding model
- `boundary-report.sarif`, compatible with standard code-scanning consumers

The JSON schema is versioned through `schemaVersion`. The graph contains typed nodes for agents,
actions, and targets, plus explicit `can invoke` and `executes` relationships.

## Current scope

Version 0.1 analyzes Agent Script, Apex, and permission-set source in a local Salesforce DX
project. It does not yet calculate the union of profile, permission-set group, sharing-rule,
and runtime record access from a live org. Findings are release-review signals, not proof that
an exploit is possible.

The next product layer will add live-org effective-access resolution, deployment-to-deployment
graph diffs, policy exceptions with expiry, and an in-org certification workspace.

## Development

```bash
npm test
npm run check
node bin/boundary.js analyze test/fixtures --fail-on none
```

Fixtures are deliberately insecure and verify that each detector fails closed. See
[SECURITY.md](SECURITY.md) for the product's own security model and reporting process.

## License

MIT. Copyright (c) 2026 Alex Imperiale.
