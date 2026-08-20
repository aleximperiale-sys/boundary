# Contributing to Boundary

Boundary favors small, deterministic rules with evidence a Salesforce reviewer can verify.

Before submitting a change:

```bash
npm run check
node bin/boundary.js analyze test/fixtures --fail-on none
```

Every new rule should include a focused fixture, a test for its rule identifier and severity,
a remediation that can be acted on, and an entry in the README rule table.

Security vulnerabilities should follow the private process in [SECURITY.md](SECURITY.md).
