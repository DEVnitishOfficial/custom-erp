# custom-erp

Tyloones' product on **ERPNext v16**: a Next.js frontend, with ERPNext (plus India Compliance) as the backend.

This README is only about **setting up and running** the project on your machine. To understand what we are building, how it fits together and why we made each choice, read the [documentation](docs/README.md).

> **Taking over this project?** Status on 2026-12-19:
> - **Done:** the Phase 1 transaction screens and their flow end to end:
>   - **selling:** Customers, Quotations, Sales Orders, Delivery, Sales Invoices, Receivables;
>   - **buying:** Suppliers, Purchase Orders, Goods receipt, Bills with TDS, Payables;
>   - **inventory:** Items, Warehouses, Stock ledger;
>   - **reports:** Profit and loss, Balance sheet, Trial balance, General ledger, Receivables and Payables ageing.
> - **Left:** GST and TDS (e-invoice, e-way bill, GSTR-1), Purchase requisitions, dashboards, the onboarding wizard, automated tests in CI, deployment, WhatsApp. Phase 2 is manufacturing.
>
> Every screen, what each remaining module needs and how to build it are in **[docs/12 – Status and handover](docs/12-status-and-handover.md)**. To continue with Claude Code, start the session with **[docs/13 – Context for Claude](docs/13-context-for-claude.md)**.

- [What you need](#what-you-need)
- [First-time setup: Windows](#first-time-setup-windows)
- [First-time setup: macOS](#first-time-setup-macos)
- [First-time setup inside the dev container (Windows and macOS)](#first-time-setup-inside-the-dev-container-windows-and-macos)
- [Daily start: Windows](#daily-start-windows)
- [Daily start: macOS](#daily-start-macos)
- [After pulling changes](#after-pulling-changes)
- [Troubleshooting](#troubleshooting)

## What you need

| | Windows | macOS |
| --- | --- | --- |
| OS | Windows 10/11 with **WSL2** (Ubuntu) | macOS on Apple Silicon (M1 or later) or Intel |
| Memory | 16 GB RAM; give WSL at least 8 GB | 16 GB RAM; give Docker at least 8 GB |
| Disk | About 15 GB free (images, apps, database) | About 15 GB free |
| Docker | Docker Desktop, with WSL integration | Docker Desktop for Mac |
| Editor | VS Code with the **WSL** and **Dev Containers** extensions | VS Code with the **Dev Containers** extension |
| GitHub | An SSH key with access to the Tyloones-Development organization | Same |

You do **not** install Python, Node, MariaDB, Redis or bench yourself. They all run inside Docker containers.

## First-time setup: Windows

All commands below run in the **Ubuntu (WSL) terminal** unless they say PowerShell.

1. **Install WSL with Ubuntu.** In PowerShell **as Administrator**:
   ```powershell
   wsl --install -d Ubuntu-24.04
   ```
   Restart Windows when asked, then open "Ubuntu" from the Start menu and create your Linux user name and password.

2. **Give WSL enough memory.** Create the file `C:\Users\<you>\.wslconfig` with:
   ```ini
   [wsl2]
   memory=10GB
   ```
   (On a 16 GB laptop this leaves about 6 GB for Windows.) Then in PowerShell run `wsl --shutdown`, and open Ubuntu again.

3. **Install Docker Desktop** from https://www.docker.com/products/docker-desktop/. Then in Docker Desktop: **Settings → Resources → WSL integration** → turn on **Ubuntu-24.04** → Apply & restart.
   Check it in the Ubuntu terminal: `docker run --rm hello-world` should print "Hello from Docker!".

4. **Install VS Code** on Windows, then the extensions **WSL** (`ms-vscode-remote.remote-wsl`) and **Dev Containers** (`ms-vscode-remote.remote-containers`).
   In VS Code settings (`Ctrl+,`), search for **`dev.containers.copyGitConfig`** and **untick** it, so your Windows git identity is not copied into the container.

5. **Create an SSH key in Ubuntu** (skip if you already have one there) and add it to GitHub:
   ```bash
   ssh-keygen -t ed25519 -C "you@tyloones.com"
   cat ~/.ssh/id_ed25519.pub      # copy this into GitHub → Settings → SSH and GPG keys
   ssh -T git@github.com          # answer "yes"; it should say "Hi <your-user>!"
   ```
   The `ssh -T` step matters: it saves GitHub's host key, which the container needs (it gets your `~/.ssh` read-only).

6. **Clone the repo inside WSL** (not on `C:`, which is much slower) and set your work git identity:
   ```bash
   mkdir -p ~/work && cd ~/work
   git clone git@github.com:Tyloones-Development/custom-erp.git
   cd custom-erp
   git config --local user.name "Your Name"
   git config --local user.email "you@tyloones.com"
   ```

7. **Open it in VS Code from WSL:**
   ```bash
   code .
   ```
   The bottom-left corner shows **"WSL: Ubuntu-24.04"**.

8. Press `Ctrl+Shift+P` → **Dev Containers: Reopen in Container**. The first time downloads about 4.5 GB of images. When it is done, the bottom-left corner shows **"Dev Container: custom-erp"**.

9. Continue with [First-time setup inside the dev container](#first-time-setup-inside-the-dev-container-windows-and-macos).

## First-time setup: macOS

All commands below run in the **Terminal** app.

1. **Install the Xcode command line tools** (for git), if you don't have them:
   ```bash
   xcode-select --install
   ```

2. **Install Docker Desktop for Mac** from https://www.docker.com/products/docker-desktop/. Pick **Apple chip** or **Intel chip** to match your Mac ( → About This Mac).
   In Docker Desktop: **Settings → Resources** → set **Memory to at least 8 GB** → Apply & restart.
   Check it: `docker run --rm hello-world` should print "Hello from Docker!".

3. **Install VS Code** and the **Dev Containers** extension (`ms-vscode-remote.remote-containers`).
   - In VS Code press `Cmd+Shift+P` → **Shell Command: Install 'code' command in PATH**.
   - In VS Code settings (`Cmd+,`), search for **`dev.containers.copyGitConfig`** and **untick** it.

4. **Create an SSH key** (skip if you already have one) and add it to GitHub:
   ```bash
   ssh-keygen -t ed25519 -C "you@tyloones.com"
   cat ~/.ssh/id_ed25519.pub      # copy this into GitHub → Settings → SSH and GPG keys
   ssh -T git@github.com          # answer "yes"; it should say "Hi <your-user>!"
   ```
   **If your `~/.ssh/config` contains `UseKeychain yes`**, add this line at the very top of that file. The container's Linux SSH does not know that macOS-only option, and would otherwise refuse the whole file:
   ```
   IgnoreUnknown UseKeychain
   ```

5. **Clone the repo** and set your work git identity:
   ```bash
   mkdir -p ~/work && cd ~/work
   git clone git@github.com:Tyloones-Development/custom-erp.git
   cd custom-erp
   git config --local user.name "Your Name"
   git config --local user.email "you@tyloones.com"
   ```

6. **Open it in VS Code:**
   ```bash
   code .
   ```

7. Press `Cmd+Shift+P` → **Dev Containers: Reopen in Container**. The first time downloads about 4.5 GB of images (all images run natively on Apple Silicon). When it is done, the bottom-left corner shows **"Dev Container: custom-erp"**.

8. Continue with the next section.

## First-time setup inside the dev container (Windows and macOS)

From here on, everything is the same on Windows and macOS. Run these commands in a **VS Code terminal inside the dev container** (`` Ctrl+` `` on Windows, `` Ctrl+` `` on macOS too). You are inside when the bottom-left corner shows "Dev Container: custom-erp".

1. **Set your git identity inside the container** (used when you commit from the container):
   ```bash
   git config --global user.name "Your Name"
   git config --global user.email "you@tyloones.com"
   ```

2. **Create the bench and the dev site.** This takes 15–25 minutes (longer on macOS):
   ```bash
   cd /workspace/development
   python installer.py -j /workspace/apps.json -t v16.65.0 -s dev.localhost
   ```
   It downloads Frappe, ERPNext and India Compliance, installs their Python and Node packages, builds the assets, turns on developer mode, and creates the site `dev.localhost` with all apps installed.
   If it fails halfway, delete the folder `development/frappe-bench/` before running it again.

3. **Add our backend app** (repo `custom-erp-backend`):
   ```bash
   cd /workspace/development/frappe-bench
   bench get-app git@github.com:Tyloones-Development/custom-erp-backend.git --branch main
   bench --site dev.localhost install-app custom_erp_backend

   cd apps/custom_erp_backend
   git config --local user.name "Your Name"
   git config --local user.email "you@tyloones.com"
   pre-commit install          # code checks before each commit
   cd ../..
   ```
   If your SSH config uses a host alias for your work key (for example `github-work`), use it instead of `github.com`.

4. **Make `dev.localhost` the default site and start everything:**
   ```bash
   bench use dev.localhost
   bench start
   ```
   Leave this terminal running.

5. **Run the ERPNext setup wizard once.** Open **http://localhost:8080/desk**, log in as `Administrator` with the password `admin`, and complete the wizard (for example: country **India**, currency **INR**, a test company name). India Compliance then creates the GST tax templates and TDS categories.

6. **Add the sample data** (GST-registered test company, items with stock, customers), in a second terminal inside the dev container:
   ```bash
   cd /workspace/development/frappe-bench
   bench --site dev.localhost execute custom_erp_backend.dev.sample_data.create
   ```
   It works only in developer mode and skips what already exists, so it is safe to run again.

7. **Check the frontend.** Open **http://localhost:8080**. Log in as `Administrator` and open **Sales → Quotations** to see it work.

Setup is done. From now on, use the daily start below.

## Daily start: Windows

1. Start **Docker Desktop** and wait until it shows "Engine running".
2. Open the **Ubuntu** terminal:
   ```bash
   cd ~/work/custom-erp
   code .
   ```
3. VS Code opens. If it does not reopen in the container by itself, press `Ctrl+Shift+P` → **Dev Containers: Reopen in Container**. (You can also pick it from **File → Open Recent**, marked "[Dev Container]".)
4. In a VS Code terminal inside the container:
   ```bash
   cd /workspace/development/frappe-bench
   bench start
   ```
5. Open the app in your browser (see [Addresses](#addresses)).

**To stop:** press `Ctrl+C` in the `bench start` terminal, then close the VS Code window. Closing it stops all containers and frees their memory. Your code, bench and database stay on disk. To free all memory, also quit Docker Desktop.

## Daily start: macOS

1. Start **Docker Desktop** and wait until it shows "Engine running".
2. Open **Terminal**:
   ```bash
   cd ~/work/custom-erp
   code .
   ```
3. VS Code opens. If it does not reopen in the container by itself, press `Cmd+Shift+P` → **Dev Containers: Reopen in Container**. (You can also pick it from **File → Open Recent**, marked "[Dev Container]".)
4. In a VS Code terminal inside the container:
   ```bash
   cd /workspace/development/frappe-bench
   bench start
   ```
5. Open the app in your browser (see [Addresses](#addresses)).

**To stop:** press `Ctrl+C` in the `bench start` terminal, then close the VS Code window. Closing it stops all containers and frees their memory. Your code, bench and database stay on disk. To free all memory, also quit Docker Desktop.

### Addresses

| Address | What you get |
| --- | --- |
| **http://localhost:8080** | Our Next.js frontend. Log in as `Administrator` / `admin`. |
| http://localhost:8080/desk | ERPNext Desk (the standard ERPNext screens), with the same login |
| http://dev.localhost:8000 | Frappe directly, without the proxy, with Frappe's own login page |

The passwords above (`admin`, and MariaDB's `123`) are local development defaults. Never use them on a real server.

## After pulling changes

| What changed | What to do (inside the dev container) |
| --- | --- |
| Anything in `web/` | Nothing: the Next.js dev server picks it up. If `web/package.json` changed: `cd /workspace/web && npm install` |
| `.devcontainer/` files | `Ctrl+Shift+P` / `Cmd+Shift+P` → **Dev Containers: Rebuild Container**. Your bench and database are kept. Set the container git identity again (step 1 above). |
| The backend repo | `cd /workspace/development/frappe-bench/apps/custom_erp_backend && git pull`, then `cd ../.. && bench --site dev.localhost migrate`, then restart `bench start` |
| App versions in `apps.json` | Ask in the team channel first; upgrading the bench is a separate procedure |

## Troubleshooting

| Problem | Fix |
| --- | --- |
| `docker: command not found`, or "Cannot connect to the Docker daemon" | Docker Desktop is not running. Start it. On Windows, also check Settings → Resources → WSL integration. |
| `bench: command not found` or `python: command not found` | You are in a normal terminal, not in the container. Check the bottom-left corner of VS Code says "Dev Container: custom-erp". |
| The website shows `No module named 'custom_erp_backend'` | `bench start` was running when the app was installed. Stop it (`Ctrl+C`) and run `bench start` again. |
| http://localhost:8080 shows "502" or does not load | `bench start` is not running (Frappe paths), or the `web` container is still installing packages. Wait a minute; check with `docker logs -f custom-erp_devcontainer-web-1` (run it outside the container). |
| Port 8080 or 8000 is already in use | Another program uses it (for example another Frappe bench). Stop that program. |
| `git push` from the container fails with "Host key verification failed" | Run `ssh -T git@github.com` once **outside** the container (WSL terminal or macOS Terminal), answer "yes", then reopen the container. |
| macOS: git in the container says "Bad configuration option: usekeychain" | Add `IgnoreUnknown UseKeychain` at the top of `~/.ssh/config` on your Mac. |
| Commits show the wrong author | Set the identity again: `git config --local user.name/user.email` in the repo, and turn off `dev.containers.copyGitConfig`. |
| The installer failed halfway | Delete `development/frappe-bench/` and run the installer again. |
| Everything is slow | Give Docker (macOS) or WSL (Windows) more memory, and close other heavy programs. |

More detail on how all this works: [docs/03-dev-environment.md](docs/03-dev-environment.md).
