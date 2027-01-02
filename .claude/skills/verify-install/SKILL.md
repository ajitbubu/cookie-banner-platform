---
name: verify-install
description: Check that the downloaded consent-banner.js works on a real page. Use after changing src/lib/export.ts, src/lib/siteRuntime.js, InstallScreen or the SDK version, and before telling anyone the install works.
---

# Verify install

Run from the repo root:

```bash
bash .claude/skills/verify-install/verify.sh
```

It starts the app on its own port, creates a banner through the UI, downloads
`consent-banner.js`, loads it on a plain page in a headless browser, and checks that:

1. The banner shows, and Google consent is denied by default before anything else.
2. Reject All hides the banner and grants nothing.
3. Accept All saves the choice and tells Google it is granted.
4. The banner stays hidden on the next visit.

Report each PASS/FAIL line as printed. On a failure, find the cause; do not loosen the check.

Needs the gstack browser (`~/.claude/skills/gstack`) and free ports 5199 and 8971.
It does not cover rules other than the first visitor's, or a real Tag Manager container, Safari, Firefox or screen readers. Say so.
