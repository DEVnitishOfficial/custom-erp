# 07 – Git workflow

## Branches and pull requests

- `main` is the shared branch in both repos. Don't commit to it directly.
- Make a branch per change, push it, and open a pull request:
  ```bash
  git switch main && git pull
  git switch -c feat/short-description
  # ... work, commit ...
  git push -u origin feat/short-description
  ```
- Branch name prefixes: `feat/` (new feature), `fix/` (bug fix), `docs/` (documentation only), `setup/` (dev setup and tooling).
- After the pull request is merged: `git switch main && git pull`, then delete the branch with `git branch -d <name>`.
- One exception so far: on 2026-12-17 the payments and buying branches (`feat/payments-receivables`, `feat/buying-orders`, `feat/buying-receipts`, `feat/buying-bills`, and backend `feat/buying-and-payments`) were merged straight into `main` with merge commits, without pull requests, as part of the handover. Their remote branches can be deleted. Neither repo protects `main` on GitHub yet, so nothing stops a direct push; turning on branch protection is worth doing.

## Commit messages

Start with a type, then a short description in the present tense:

```
feat: add get_session_info API for the Next.js frontend
fix: keep redirect-to on failed login
docs: add Mac setup steps to README
```

## Two repos: merge order

When a frontend change needs a backend change (a new API, for example):

1. Open both pull requests, and link them in their descriptions.
2. **Merge the backend pull request first** (custom-erp-backend), then the frontend one (custom-erp). Otherwise `main` of custom-erp calls an API that does not exist yet.

## Where to run git

| Repo | Folder | Run git from |
| --- | --- | --- |
| custom-erp | `~/work/custom-erp` (Windows: inside WSL) | your laptop terminal (WSL / macOS Terminal) or the dev container |
| custom-erp-backend | `development/frappe-bench/apps/custom_erp_backend` | same |

On Windows, run git **inside WSL**, not with Git for Windows on the `\\wsl.localhost\...` path: that fails with "dubious ownership".

VS Code's Source Control panel lists only custom-erp at first, because the backend repo sits in a folder git ignores. To add it: `Ctrl+Shift+P` / `Cmd+Shift+P` → **Git: Open Repository** → pick `development/frappe-bench/apps/custom_erp_backend`.

## Identity

Commits must use your **work** identity. Set it per repo:

```bash
git config --local user.name "Your Name"
git config --local user.email "you@tyloones.com"
```

Check before you push: `git log --format='%an <%ae>' -3`.

## What never goes into git

- Secrets: `.env` files, passwords, API keys, access tokens. `.env` and `.env.*` are ignored; use `.env.example` to show which variables exist.
- The bench (`development/frappe-bench/`), `node_modules/`, `.next/`: all generated, all ignored.
- Personal files: editor scratch files (for example SQLTools' `*.session.sql`, ignored) and personal notes.
