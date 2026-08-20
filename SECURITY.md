# Security policy

Copyright (c) 2026 Alex Imperiale.

## Reporting a vulnerability

Report suspected vulnerabilities privately to **Alex Imperiale Security** at
**aleximperiale@outlook.com**. Do not open a public issue containing exploit details,
credentials, customer metadata, or source from a private Salesforce org.

We target an acknowledgement within 2 business days, an initial assessment within 5 business
days, and a remediation decision within 10 business days. Confirmed critical issues receive a
coordinated release as quickly as practical.

## Supported versions

Security fixes are applied to the latest release on `main`. Until Boundary publishes versioned
releases, users should update to the current `main` revision before reporting a resolved issue.

## Security model

Boundary 0.1 is a local, read-only static analyzer. It reads supported Salesforce DX source files
from the path supplied by the user and writes reports to the selected output directory. It does
not authenticate to Salesforce, execute Apex or Flow, deploy metadata, modify source files, or
send project contents over the network.

The CLI has zero runtime package dependencies. Report generation escapes project-controlled text
before placing it in HTML. SARIF and JSON output are created with the platform JSON serializer.

Boundary treats Salesforce metadata and source as untrusted input. It does not execute values
found in source files or construct shell commands from them. Recursive scanning excludes `.git`,
`node_modules`, Salesforce local state, coverage output, and Boundary's default report directory.

## Salesforce data access measurement

Boundary ships no production Apex and therefore contains no production SOQL, no user-mode query
enforcement sites, and no sharing opt-outs. The measured counts for this release are:

| Measure | Count |
|---|---:|
| Production SOQL queries | 0 |
| Queries using `WITH USER_MODE` | 0 |
| Production classes declared `without sharing` | 0 |

The counts can be reproduced after stripping test fixtures from the product measurement:

```bash
find . -path './test/fixtures' -prune -o -name '*.cls' -type f -print0 \
  | xargs -0 perl -0777 -pe 's!/\*.*?\*/!!gs; s!//.*$!!gm' \
  | grep '\[[:space:]]*SELECT' | wc -l
find . -path './test/fixtures' -prune -o -name '*.cls' -type f -print0 \
  | xargs -0 perl -0777 -pe 's!/\*.*?\*/!!gs; s!//.*$!!gm' \
  | grep 'WITH USER_MODE' | wc -l
find . -path './test/fixtures' -prune -o -name '*.cls' -type f -print0 \
  | xargs -0 perl -0777 -pe 's!/\*.*?\*/!!gs; s!//.*$!!gm' \
  | grep 'without sharing' | wc -l
```

The intentionally unsafe files under `test/fixtures` are detector inputs, not deployable product
code. They are excluded from the production counts above.

## Secrets

No credentials, tokens, private keys, Salesforce authentication files, or customer metadata are
committed. The ignore rules exclude common Salesforce local state. Reports can contain source
paths and excerpts, so teams should treat generated report directories according to the
sensitivity of the scanned project.

## Deliberate limitations

Boundary does not claim to prove that an org is secure. Version 0.1 does not connect to a live org,
resolve profiles or permission-set groups, calculate record-level sharing, inspect managed-package
implementation details, or observe runtime conversations. It provides deterministic release-review
findings over the local source it can see.
