# 02 – Architecture

## The two repositories

| Repository | What it holds |
| --- | --- |
| **[custom-erp](https://github.com/Tyloones-Development/custom-erp)** | The development setup (dev container), `apps.json`, the Next.js frontend in `web/`, these docs, and later the deployment files |
| **[custom-erp-backend](https://github.com/Tyloones-Development/custom-erp-backend)** | Our Frappe app, `custom_erp_backend`: APIs, DocTypes, hooks and fixtures |

**Frappe, ERPNext and India Compliance are in neither repo.** Bench downloads them at the versions pinned in `apps.json` and the installer command. Both repos hold only our own code.

**Why two repos:** bench installs a Frappe app from the **top level of its git repository**, both in development (`bench get-app`) and when building a server image (`apps.json`). If our app sat in a subfolder of custom-erp, neither would work without our own glue scripts. See [06 – Decisions](06-decisions.md#d04--two-repositories).

### How they sit on your disk

```
custom-erp/                              ← repo 1
├── .devcontainer/                       dev container: services and proxy routes
├── docs/                                this documentation
├── web/                                 Next.js frontend
├── apps.json                            apps and versions bench installs
└── development/
    ├── installer.py                     creates the bench and the site
    └── frappe-bench/                    created by installer.py, ignored by git
        ├── apps/
        │   ├── frappe/                  ┐
        │   ├── erpnext/                 ├ downloaded, never edited
        │   ├── india_compliance/        ┘
        │   └── custom_erp_backend/      ← repo 2, cloned here
        └── sites/dev.localhost/         the dev site's settings and files
```

The backend repo lives **inside** the custom-erp folder on disk, but custom-erp's git ignores `development/frappe-bench/`. So each repo only tracks its own files.

## Development: the containers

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

| Container | What runs in it |
| --- | --- |
| `frappe` | bench and the Frappe processes started by `bench start`: web server (8000), realtime/socket.io (9000), background worker, scheduler, asset watcher. VS Code and your terminals run here. |
| `web` | The Next.js dev server (3000) |
| `proxy` | Caddy: one address (8080) for the browser |
| `mariadb` | The database |
| `redis-cache` | Frappe's cache |
| `redis-queue` | Frappe's background job queue and realtime messages |

Details: [03 – Development environment](03-dev-environment.md).

## Why one address (the proxy)

When you log in, Frappe sets a **`sid` cookie**: your session. A browser sends a cookie back only to the **same address** (scheme, host and port) that set it.

- **Without a proxy:** Next.js at `localhost:3000` and Frappe at `localhost:8000` are different addresses. After login, Next.js's API calls would not carry the cookie, so every call would be "not logged in". Cross-origin rules (CORS) would block them as well.
- **With the proxy:** everything is at `localhost:8080`. The browser sends the cookie with every request, and the proxy passes each one to the right container.

The proxy also sets the header `X-Frappe-Site-Name: dev.localhost`. Frappe's web server (`frappe/app.py`, `init_request`) and realtime server (`realtime/middlewares/authenticate.js`) both use it to choose the site.

Production will use the same idea: one domain, with a proxy in front of Next.js and Frappe.

## How a request travels

**Example: the frontend asks who is logged in.**

1. The browser calls `GET http://localhost:8080/api/method/custom_erp_backend.api.session.get_session_info`, with the `sid` cookie.
2. Caddy sees a path starting with `/api/`, and sends it to `frappe:8000` with `X-Frappe-Site-Name: dev.localhost`.
3. Frappe opens the site `dev.localhost`, finds the session from the cookie, and calls our function `get_session_info` in `custom_erp_backend/api/session.py`.
4. The function returns the user, full name and CSRF token as JSON.
5. Next.js shows "Logged in as ...".

**Example: the browser opens `/login`.**

1. The browser asks for `http://localhost:8080/login`.
2. Caddy sees a path that is not Frappe's, and sends it to `web:3000`.
3. Next.js renders our login page.

## Production (planned, not built yet)

The cloud is not chosen yet (AWS, GCP or Azure), so the plan only fixes the shape. It follows [frappe_docker](https://github.com/frappe/frappe_docker)'s production layout, plus our frontend and proxy:

```
Internet ──► proxy (TLS, one domain)
               ├── /api, /assets, /files, /socket.io, /desk ──► frontend (nginx from the Frappe image)
               │                                                   ├──► backend (gunicorn: Frappe web)
               │                                                   └──► websocket (realtime)
               └── everything else ──► web (Next.js, production build)

backend, queue-short, queue-long, scheduler  ──► db (MariaDB) · redis-cache · redis-queue
configurator (runs once: writes site settings)   volumes: sites, logs, db-data
```

- **Two images we build:** one Frappe image (Frappe + ERPNext + India Compliance + `custom_erp_backend`, from `apps.json`), and one image for `web`.
- **Same versions as development:** MariaDB 11.8 and Redis 8.6 are already pinned to match frappe_docker's production files.
- **Open item:** both repos are private, so building the Frappe image needs a GitHub access token to download `custom_erp_backend`. We will set that up with the deployment.
