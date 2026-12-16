# Secret scanning

Alcovia uses Gitleaks configuration in [`.gitleaks.toml`](../.gitleaks.toml). Gitleaks was not installed in the current environment during this setup, so installation must be performed explicitly by each developer or CI administrator; it was not silently installed.

## Installation

Install Gitleaks using the approved package manager for your operating system and verify it with `gitleaks version`. Pin the version in CI/tooling documentation so local and CI results are reproducible. Do not install it through application dependencies.

## Local scanning without Git

Because this workspace is not a Git repository, scan the directory tree directly:

```sh
gitleaks dir --config .gitleaks.toml --redact --exit-code 1 .
```

The configuration excludes actual `.env` files and generated/dependency directories, while example files remain in scope. `--redact` must be used whenever output is shared.

## Developer workflow

Run the directory scan before sharing a patch or creating a future commit. Treat every finding as potentially real until the owner confirms it is a safe example or test fixture. Never paste the detected value into an issue, log, chat or pull request.

## False positives

Use the narrowest possible source-level exclusion and document the reason near the fixture. Do not add broad path or regex allowlists. Safe example placeholders should remain visible to scanning and should be classified as non-credentials during review.

## Future CI integration

In any future CI provider, run the same pinned Gitleaks version and configuration against the checked-out directory or commit range. Fail the job on findings, retain redacted reports as protected artifacts, and require security review for any allowlist change. Also enable the hosting provider's secret-scanning/push-protection feature when a remote repository is created.

## Current audit limitation

Gitleaks was unavailable in the current environment, so no scanner execution, synthetic detection test, or exit-status verification could be truthfully reported as passed. The configuration and workflow are prepared for execution once the tool is explicitly installed.
