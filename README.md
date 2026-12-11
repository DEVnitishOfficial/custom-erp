# custom-erp

Tyloones' product built on **ERPNext v16**. ERPNext runs "headless" as the backend, and we build a new web frontend (Next.js) on top of it.

- **What stays standard:** ERPNext's flows, DocTypes, fields and forms. We change the design, not how ERPNext works.
- **What we add:** new screens or backend changes only when a client needs them. Those go into our own Frappe app, never into ERPNext itself.
- **Indian tax and compliance** (GST, e-invoice, e-way bill, GSTR-1, TDS) comes from the **India Compliance** app.

## The two repositories

| Repository | What it holds |
| --- | --- |
| **custom-erp** (this one) | The development setup (dev container), `apps.json` (which apps and versions to install), the Next.js frontend in `web/`, and later the deployment files |
| **custom-erp-backend** | Our Frappe app, `custom_erp_backend`: our APIs, DocTypes, hooks and fixtures |

Frappe, ERPNext and India Compliance are **not stored in either repo**. Bench downloads them at the versions pinned below.

**Why two repos?** Bench installs a Frappe app from the **top level of its git repo**, both in development (`bench get-app`) and when building the server image (`apps.json`). So our backend app needs a repo of its own. Everything else lives here.

## Folder structure

```
custom-erp/                          ← this repo
├── .devcontainer/
│   ├── devcontainer.json            VS Code dev container settings
│   ├── docker-compose.yml           dev services: frappe, mariadb, redis-cache, redis-queue, web, proxy
│   └── Caddyfile                    proxy routes: which paths go to Frappe, which to Next.js
├── .vscode/                         debug settings for Frappe (launch.json, tasks.json, settings.json)
├── development/
│   ├── installer.py                 creates the bench and the dev site
│   └── frappe-bench/                created by installer.py, NOT in git
│       ├── apps/
│       │   ├── frappe/              ┐
│       │   ├── erpnext/             ├ downloaded by bench, never edited
│       │   ├── india_compliance/    ┘
│       │   └── custom_erp_backend/  ← the custom-erp-backend repo, cloned here
│       └── sites/                   site data and settings
├── web/                             Next.js frontend (see web/README.md)
│   └── src/
│       ├── app/                     pages (/, /login) and the Lumen design tokens (globals.css)
│       └── lib/frappe.ts            helper for calling Frappe
├── apps.json                        apps and versions bench installs
├── .gitattributes                   keeps LF line endings
├── .gitignore
└── README.md
```

## Pinned versions

| Component | Version | Set in |
| --- | --- | --- |
| Frappe | v16.65.0 | the installer command (`-t v16.65.0`, see Getting started) |
| ERPNext | v16.63.0 | `apps.json` |
| India Compliance | v16.12.0 | `apps.json` |
| Bench image (Python 3.14, Node 24) | `frappe/bench:v5.31.1` | `.devcontainer/docker-compose.yml` |
| MariaDB | 11.8 | `.devcontainer/docker-compose.yml` |
| Redis | 8.6-alpine | `.devcontainer/docker-compose.yml` |
| Next.js (React 19, Tailwind CSS 4) | 16.5.1 | `web/package.json` |
| Node.js for the `web` container | `node:24.24.0-bookworm-slim` | `.devcontainer/docker-compose.yml` |
| Proxy | `caddy:2.11.9-alpine` | `.devcontainer/docker-compose.yml` |

MariaDB and Redis use the same versions as frappe_docker's production files, so development matches production. To upgrade, change the version here and in the file named in the table, rebuild, and test.

## How the development environment works

```
Browser: http://localhost:8080
     │
     ▼
┌────────────────────────────────────┐
│ proxy (Caddy), port 8080           │
└────┬─────────────────────────┬─────┘
     │ /api /assets /files     │ everything else
     │ /desk /socket.io        │ (/, /login, ...)
     ▼                         ▼
┌─────────────────────┐   ┌─────────────────────┐
│ frappe              │   │ web                 │
│ bench, Python, Node │   │ Next.js dev server  │
│ VS Code runs here   │   │ port 3000           │
└────┬────────────────┘   └─────────────────────┘
     ▼
mariadb · redis-cache · redis-queue
(database data is kept in the Docker volume "mariadb-data")
```

- **One address for everything:** `http://localhost:8080`. The proxy sends Frappe's paths to the `frappe` container and everything else to Next.js. Because the browser sees one address, Frappe's login cookie (`sid`) works for both. With two addresses (3000 and 8000), the browser would not send the cookie to Next.js's API calls. Production will work the same way.
- You write code in VS Code. It runs inside the `frappe` container, which has bench, Python and Node.
- The `web` container starts the Next.js dev server by itself, and picks up file changes without a restart.
- This repo is mounted into the container at `/workspace`, so files you change are the same files on your disk.
- Your `~/.ssh` folder is mounted **read-only**, so git inside the container can clone and push with your own key.
- The database keeps its data when containers are rebuilt. Only `docker volume rm` deletes it.

## Getting started

### What you need
- **Windows:** WSL2 with Ubuntu. Give WSL at least 8 GB of memory in `C:\Users\<you>\.wslconfig`.
- **Docker:** Docker Desktop with WSL integration turned on, or Docker Engine on Linux.
- **VS Code** with the **WSL** and **Dev Containers** extensions.
- **A GitHub SSH key** in `~/.ssh` (inside WSL on Windows), with access to the Tyloones-Development organization.

### Open the dev container
1. Clone this repo **inside WSL**, not on the `C:` drive (that is much slower):
   ```bash
   git clone git@github.com:Tyloones-Development/custom-erp.git ~/work/custom-erp
   ```
2. Set your **work** git identity for this repo:
   ```bash
   cd ~/work/custom-erp
   git config --local user.name "Your Name"
   git config --local user.email "you@tyloones.com"
   ```
3. Start Docker Desktop.
4. Open the folder from the WSL terminal: `code .`
5. In VS Code, open the Command Palette (`Ctrl+Shift+P`) and run **Dev Containers: Reopen in Container**. The first time takes a while: it downloads the images, which take about 4.5 GB of disk space.

Tip: in VS Code settings, turn off **`dev.containers.copyGitConfig`**. Otherwise VS Code copies your Windows git identity into the container, which may not be your work identity.

You are inside the container when the bottom-left corner of VS Code shows **"Dev Container: custom-erp"**. Run all `bench` commands there, not in a plain WSL terminal: the database and Redis can only be reached from inside the containers.

### Create the bench and the dev site (first time only)
In a VS Code terminal inside the container:
```bash
cd /workspace/development
python installer.py -j /workspace/apps.json -t v16.65.0 -s dev.localhost
```
- `-j` the apps to install (`apps.json`), `-t` the Frappe version, `-s` the site name.
- It takes 15–25 minutes. It downloads the apps, installs Python and Node packages, builds assets, turns on developer mode, and creates the site `dev.localhost` with all apps installed.
- If it fails halfway, delete `development/frappe-bench/` before running it again. Otherwise the installer skips the bench setup and reuses the broken bench.

### Add our backend app (first time only)
Our Frappe app lives in its own repo, [custom-erp-backend](https://github.com/Tyloones-Development/custom-erp-backend). Clone it into the bench and install it on the site:
```bash
cd /workspace/development/frappe-bench
bench get-app git@github.com:Tyloones-Development/custom-erp-backend.git --branch main
bench --site dev.localhost install-app custom_erp_backend

# set your work git identity for this repo too
cd apps/custom_erp_backend
git config --local user.name "Your Name"
git config --local user.email "you@tyloones.com"
```
- If your SSH config uses a host alias for your work key (for example `github-work`), use it instead of `github.com`.
- If `bench start` is already running, restart it after installing the app. Otherwise the website fails with `No module named 'custom_erp_backend'`.
- The app is not in `apps.json` yet. The repo is private, and the server image build will need an access token to download it. We will add it when we set up deployment.

### Start ERPNext (every day)
```bash
cd /workspace/development/frappe-bench
bench use dev.localhost     # first time only: makes it the default site
bench start
```
Press `Ctrl+C` in the terminal to stop.

Then open:

| Address | What you get |
| --- | --- |
| **http://localhost:8080** | Our Next.js frontend. Log in as `Administrator` with the password `admin`. |
| http://localhost:8080/desk | ERPNext Desk (the standard admin screens), through the same proxy and login |
| http://dev.localhost:8000 | Frappe directly, without the proxy, including Frappe's own login page |

The Next.js dev server starts by itself with the dev container. To see its logs, run `docker logs -f custom-erp_devcontainer-web-1` in a WSL terminal. After `web/package.json` changes (for example after a `git pull`), run `npm install` in `/workspace/web`.

Closing the dev container window stops all containers and frees their memory. Your bench and database are kept on disk for next time.

## Rules

1. **Never edit `apps/frappe`, `apps/erpnext` or `apps/india_compliance`.** Changes go into `custom_erp_backend`, or into Customize Form plus fixtures.
2. **Keep ERPNext's standard flows, DocTypes and fields.** Change the design, not the business logic, unless a client needs it.
3. **Frontend calls go through the proxy.** In Next.js, call relative URLs such as `/api/method/...`, never `http://localhost:8000`. Use the helpers in `web/src/lib/frappe.ts`.
4. **No secrets in git.** `.env` files are ignored. The passwords in `.devcontainer/` (MariaDB root `123`, site Administrator `admin`) are local development defaults and must never be used on a real server.

## Where these files come from

`.devcontainer/`, `.vscode/` and `development/installer.py` are copied from [frappe_docker](https://github.com/frappe/frappe_docker) at commit `5f553cc` (10 Dec 2026). The files are:

| File | Copied from | Our changes |
| --- | --- | --- |
| `.devcontainer/devcontainer.json` | `devcontainer-example/` | name; `workspaceFolder` is `/workspace` (the whole repo); SSH folder mounted read-only; ESLint and Tailwind extensions |
| `.devcontainer/docker-compose.yml` | `devcontainer-example/` | pinned image versions; removed the PostgreSQL and Cypress examples; added the `web` and `proxy` services |
| `.vscode/*.json` | `development/vscode-example/` | paths point to `development/frappe-bench` |
| `development/installer.py` | `development/installer.py` | none |

To take a newer version from frappe_docker, compare the files at the new commit, copy the changes, and update the commit above.

## Setup progress

- [x] Dev container files and pinned versions
- [x] Create the bench and the dev site
- [x] Create the `custom_erp_backend` app (repo `custom-erp-backend`)
- [x] Next.js frontend skeleton in `web/`, and a local proxy (login through Next.js works end to end)
- [ ] Decide how screens are built (from ERPNext's form definitions, or by hand), then the first Phase 1 screens
