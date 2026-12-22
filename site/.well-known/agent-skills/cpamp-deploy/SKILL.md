---
name: cpamp-deploy
description: Choose and deploy CPAMP for CPA / CLIProxyAPI v8 — Lightweight Panel via panel-github-repository, Full Mode with Docker or the installer, or the v2.0.0-rc.2 Release Candidate — and locate official docs and the v2 Agent Playbook.
---

# CPAMP Deploy

CPAMP is a self-hosted AI gateway observability, token cost analytics, and operations control plane for CPA / CLIProxyAPI v8. Model traffic always goes directly to CPA (`:8317`); CPAMP never proxies model requests and captures zero prompt content.

## Step 1 — Check the prerequisite

Confirm CPA / CLIProxyAPI is running. The 1.x Stable channel is `v1.14.14`; the `v2.0.0-rc.2` Release Candidate ships a single-container runtime that can bundle CPA `v8.1.29` itself.

## Step 2 — Choose a deployment mode

### Option A: Lightweight Panel (existing CPA, no extra services)

Use when CPA is already running and you only want the management UI replaced. It adds no processes, ports or databases. Open `:8317/management.html` and sign in with the CPA Management Key.

Set in CPA `config.yaml`:

```yaml
remote-management:
  disable-control-panel: false
  panel-github-repository: 'https://github.com/cpamp-hq/cpamp'
```

Guide: https://cpamp-docs.seakee.dev/en/deployment/cpa-panel.html

### Option B: Full Mode (recommended for history, cost and automation)

Runs Manager Server at `:18317/management.html` with persistent request history, cost analytics, server-side inspection, health checks and automation. Deploy with Docker or a native package; the installer can deploy CPA too.

```bash
curl -fsSLO https://raw.githubusercontent.com/cpamp-hq/cpamp/main/bin/install-cpamp.sh
bash install-cpamp.sh
```

Docs: https://cpamp-docs.seakee.dev/en/deployment/installer.html · Docker: https://cpamp-docs.seakee.dev/en/deployment/docker.html · Choosing a panel: https://cpamp-docs.seakee.dev/en/guide/choosing-a-panel.html

For 1.x Docker: `docker pull seakee/cpa-manager-plus:latest`.

### Option C: v2 Release Candidate (`v2.0.0-rc.2`)

Try the next generation when you want an all-in-one single-container runtime with supervised CPA v8, optional single-directory host bind storage, six-platform Linux / macOS / Windows Native packages, and signed in-app self-updates.

- Candidate images: `seakee/cpamp:2.0.0-rc.2-full` or `ghcr.io/cpamp-hq/cpamp:2.0.0-rc.2-full` (`full` bundles CPA `v8.1.29`; `slim` connects to external CPA `>= v8.0.55`).
- 1.x users migrate via `bin/upgrade-cpamp-v2.sh` (read-only backups and rollback).
- Release: https://github.com/cpamp-hq/cpamp/releases/tag/v2.0.0-rc.2
- Live demo: https://cpamp-demo.seakee.dev/v2/
- v2 docs: https://cpamp-docs.seakee.dev/next/en/

## Step 3 — Follow the official v2 Agent Playbook and docs

- v2 Agent Playbook (agent-oriented deployment instructions): https://cpamp-docs.seakee.dev/next/agent-deploy-v2.en.md
- 1.x Stable docs: https://cpamp-docs.seakee.dev/en/
- Docs AI index: https://cpamp-docs.seakee.dev/llms.txt
- Homepage overview: https://cpamp.seakee.dev/llms.txt
- Source repository: https://github.com/cpamp-hq/cpamp

## Guardrails

- Back up the local data directory (SQLite history, `data.key`) before upgrades or migration.
- Only operate CPAMP instances and provider credentials you are authorized to manage.
- Never treat CPAMP as a model proxy; routing and upstream auth belong to CPA / CLIProxyAPI.
