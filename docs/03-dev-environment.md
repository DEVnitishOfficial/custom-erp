# 03 – Development environment

How to install and start it is in the [README](../README.md). This page explains **what is inside** and **why it works the way it does**.

## What a dev container is

A **dev container** is a ready-made Linux machine inside Docker, with every tool the project needs: Python, Node, bench. The **Dev Containers** extension in VS Code opens the project inside it. The VS Code window stays on your laptop, while its terminal, extensions and debugger run in the container.

Why we use one:

- **Same setup for everyone.** The versions are written in files in this repo, not in each person's laptop.
- **Quick onboarding.** A new teammate runs one command instead of installing Python, Node, MariaDB, Redis and bench by hand.
- **Close to production.** Production also runs Frappe in Docker.
- **Clean laptop.** Delete the containers and everything is gone.
- **Private network.** The containers talk to each other by name (`mariadb`, `redis-cache`), and nothing clashes with other programs on your laptop.

## Services

Defined in `.devcontainer/docker-compose.yml`:

| Service | Image | Purpose | Reachable from the laptop |
| --- | --- | --- | --- |
| `frappe` | `frappe/bench:v5.31.1` (Python 3.14, Node 24) | bench and all Frappe processes; VS Code works here | 8000, 9000, 6787 (forwarded by VS Code) |
| `web` | `node:24.24.0-bookworm-slim` | Next.js dev server; runs `npm install` and `next dev` by itself | no (through the proxy) |
| `proxy` | `caddy:2.11.9-alpine` | One address for the browser; routes in `.devcontainer/Caddyfile` | **8080** |
| `mariadb` | `mariadb:11.8` | Database | no |
| `redis-cache` | `redis:8.6-alpine` | Cache | no |
| `redis-queue` | `redis:8.6-alpine` | Background jobs, realtime | no |

Every image runs natively on both Intel/AMD and Apple Silicon (`arm64`) machines.

## Ports

| Port | What | Started by |
| --- | --- | --- |
| 8080 | The proxy: **use this one** | `proxy` container |
| 8000 | Frappe web server (direct) | `bench start` |
| 9000 | Frappe realtime (socket.io) | `bench start` |
| 6787 | Frappe asset watcher (live reload) | `bench start` |
| 3000 | Next.js (only inside Docker) | `web` container |

## Proxy routes

From `.devcontainer/Caddyfile`:

| Path | Goes to |
| --- | --- |
| `/socket.io/*` | `frappe:9000` (realtime) |
| `/api/*`, `/assets/*`, `/files/*`, `/private/files/*`, `/desk`, `/app`, `/printview`, `/update-password`, `/website_script.js` | `frappe:8000` |
| everything else | `web:3000` (Next.js) |

Note: `/login` goes to **our** Next.js login page. Frappe's own login page is still at `http://dev.localhost:8000/login`.

## What is mounted into the containers

| From your laptop | Into | Why |
| --- | --- | --- |
| The repo folder | `/workspace` in `frappe` and `web` | You edit the same files the containers run. Not a copy. |
| `~/.ssh` (read-only) | `/home/frappe/.ssh` in `frappe` | git in the container can clone and push with your key; the container cannot change your keys. |
| Docker volume `mariadb-data` | `/var/lib/mysql` in `mariadb` | The database survives container rebuilds. Only `docker volume rm` deletes it. |

The `frappe` user in the bench image and the `node` user in the Node image both have uid 1000, the same as the first user on most Linux and WSL machines. So files created in the containers belong to you on disk.

## What the installer does

`development/installer.py` (from frappe_docker, unchanged) runs once:

1. `bench init` with `--frappe-branch v16.65.0` and `--apps_path /workspace/apps.json`: downloads Frappe and every app in `apps.json` (ERPNext, India Compliance), creates the Python environment, installs Node packages, builds the assets.
2. Points the bench at the containers: `db_host = mariadb`, `redis_cache = redis://redis-cache:6379`, `redis_queue = redis://redis-queue:6379`.
3. Turns on **developer mode** (`developer_mode = 1`), so DocType changes made in Desk are written to app files.
4. Creates the site with `bench new-site` and installs every app in `apps/` on it.

## What `bench start` runs

From `development/frappe-bench/Procfile`:

| Process | Command | Job |
| --- | --- | --- |
| web | `bench serve --port 8000` | Frappe web server and REST API |
| socketio | `bench socketio` | Realtime updates (port 9000) |
| watch | `bench watch` | Rebuilds JS/CSS assets when they change |
| schedule | `bench schedule` | Runs scheduled jobs |
| worker | `bench worker` | Runs background jobs |

Redis is not in the Procfile: it runs in its own containers.

## Pinned versions

| Component | Version | Set in |
| --- | --- | --- |
| Frappe | v16.65.0 | the installer command (`-t v16.65.0`) |
| ERPNext | v16.63.0 | `apps.json` |
| India Compliance | v16.12.0 | `apps.json` |
| Bench image | `frappe/bench:v5.31.1` | `.devcontainer/docker-compose.yml` |
| MariaDB | 11.8 | `.devcontainer/docker-compose.yml` |
| Redis | 8.6-alpine | `.devcontainer/docker-compose.yml` |
| Next.js / React / Tailwind CSS | 16.5.1 / 19.3.1 / 4.3.3 | `web/package.json` |
| Node (web container) | 24.24.0 | `.devcontainer/docker-compose.yml` |
| Caddy | 2.11.9 | `.devcontainer/docker-compose.yml` |

These were the latest releases on 10–11 Dec 2026. ERPNext v16.63.0 requires Frappe 16.60 or newer; India Compliance v16.12.0 accepts any Frappe and ERPNext v16.

**To upgrade:** change the version in the file named above, rebuild in a test bench, run the Phase 1 flows, then update this table.

## Where these files come from

`.devcontainer/`, `.vscode/` and `development/installer.py` are copied from [frappe_docker](https://github.com/frappe/frappe_docker) at commit `5f553cc` (10 Dec 2026):

| File | Copied from | Our changes |
| --- | --- | --- |
| `.devcontainer/devcontainer.json` | `devcontainer-example/` | name; `workspaceFolder` is `/workspace` (the whole repo); `~/.ssh` mounted read-only; ESLint and Tailwind extensions |
| `.devcontainer/docker-compose.yml` | `devcontainer-example/` | pinned image versions; removed the PostgreSQL and Cypress examples; added `web` and `proxy` |
| `.devcontainer/Caddyfile` | (ours) | proxy routes |
| `.vscode/*.json` | `development/vscode-example/` | paths point to `development/frappe-bench` |
| `development/installer.py` | `development/installer.py` | none |

To take a newer version from frappe_docker: compare the files at the new commit, copy the changes, and update the commit above.

## Memory and disk

| | Typical use |
| --- | --- |
| Images | about 4.5 GB on disk |
| Bench (`development/frappe-bench/`) | a few GB: apps, Python environment, Node packages, assets |
| RAM while working | about 2–4 GB with `bench start` and Next.js |

Closing the dev container window stops all containers (`"shutdownAction": "stopCompose"`) and frees their memory. Disk use stays, so the next start is quick.

## Git identity inside the container

By default, the Dev Containers extension **copies your laptop's global git settings** into the container. On a shared or company laptop, those may not be your work identity. So:

- Turn off `dev.containers.copyGitConfig` in VS Code settings.
- Set `git config --local user.name/user.email` in each repo, and a global identity inside the container.

The container's global settings are lost when the container is rebuilt; the repo-local settings stay, because they live in the repos on disk.
