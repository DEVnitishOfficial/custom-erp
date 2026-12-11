# custom-erp

Tyloones' product built on **ERPNext v16**. ERPNext runs "headless" as the backend, and we build a new web frontend (Next.js) on top of it.

- **What stays standard:** ERPNext's flows, DocTypes, fields and forms. We change the design, not how ERPNext works.
- **What we add:** new screens or backend changes only when a client needs them. Those go into our own Frappe app, never into ERPNext itself.
- **Indian tax and compliance** (GST, e-invoice, e-way bill, GSTR-1, TDS) comes from the **India Compliance** app.

## The two repositories

| Repository | What it holds |
| --- | --- |
| **custom-erp** (this one) | The development setup (dev container), `apps.json` (which apps and versions to install), the Next.js frontend in `web/` (coming), and later the deployment files |
| **custom-erp-backend** | Our Frappe app, `custom_erp_backend`: our APIs, DocTypes, hooks and fixtures |

Frappe, ERPNext and India Compliance are **not stored in either repo**. Bench downloads them at the versions pinned below.

**Why two repos?** Bench installs a Frappe app from the **top level of its git repo**, both in development (`bench get-app`) and when building the server image (`apps.json`). So our backend app needs a repo of its own. Everything else lives here.

## Folder structure

```
custom-erp/                          ← this repo
├── .devcontainer/
│   ├── devcontainer.json            VS Code dev container settings
│   └── docker-compose.yml           dev services: frappe, mariadb, redis-cache, redis-queue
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
├── web/                             Next.js frontend (coming)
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

MariaDB and Redis use the same versions as frappe_docker's production files, so development matches production. To upgrade, change the version here and in the file named in the table, rebuild, and test.

## How the development environment works

```
VS Code (on your laptop)
    │  Dev Containers extension
    ▼
┌──────────────────────────────────┐
│ frappe container                 │   ports 8000, 9000, 6787
│ bench, Python 3.14, Node 24      │ ─────► your browser
│ /workspace = this repo           │
└───┬──────────────┬───────────┬───┘
    ▼              ▼           ▼
┌─────────┐ ┌─────────────┐ ┌─────────────┐
│ mariadb │ │ redis-cache │ │ redis-queue │
└─────────┘ └─────────────┘ └─────────────┘
 data kept in the Docker volume "mariadb-data"
```

- You write code in VS Code. It runs inside the `frappe` container, which has bench, Python and Node.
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
Open **http://dev.localhost:8000** and log in as `Administrator` with the password `admin`. Press `Ctrl+C` in the terminal to stop.

Closing the dev container window stops all containers and frees their memory. Your bench and database are kept on disk for next time.

## Rules

1. **Never edit `apps/frappe`, `apps/erpnext` or `apps/india_compliance`.** Changes go into `custom_erp_backend`, or into Customize Form plus fixtures.
2. **Keep ERPNext's standard flows, DocTypes and fields.** Change the design, not the business logic, unless a client needs it.
3. **No secrets in git.** `.env` files are ignored. The passwords in `.devcontainer/` (MariaDB root `123`, site Administrator `admin`) are local development defaults and must never be used on a real server.

## Where these files come from

`.devcontainer/`, `.vscode/` and `development/installer.py` are copied from [frappe_docker](https://github.com/frappe/frappe_docker) at commit `5f553cc` (10 Dec 2026). The files are:

| File | Copied from | Our changes |
| --- | --- | --- |
| `.devcontainer/devcontainer.json` | `devcontainer-example/` | name; `workspaceFolder` is `/workspace` (the whole repo); SSH folder mounted read-only |
| `.devcontainer/docker-compose.yml` | `devcontainer-example/` | pinned image versions; removed the PostgreSQL and Cypress examples |
| `.vscode/*.json` | `development/vscode-example/` | paths point to `development/frappe-bench` |
| `development/installer.py` | `development/installer.py` | none |

To take a newer version from frappe_docker, compare the files at the new commit, copy the changes, and update the commit above.

## Setup progress

- [x] Dev container files and pinned versions
- [x] Create the bench and the dev site
- [x] Create the `custom_erp_backend` app (repo `custom-erp-backend`)
- [ ] Next.js frontend skeleton in `web/`, and a local proxy
