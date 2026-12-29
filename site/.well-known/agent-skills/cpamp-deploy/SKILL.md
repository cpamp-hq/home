---
name: cpamp-deploy
description: Choose and deploy CPAMP for CPA / CLIProxyAPI v8 — the v2.0.0 single-image runtime, External CPA slim mode, Lightweight Panel via panel-github-repository, or the 1.x legacy maintenance line — and locate official docs and the AI Agent Playbook.
---

# CPAMP Deploy

CPAMP is a self-hosted AI gateway observability, token cost analytics, and operations control plane for CPA / CLIProxyAPI v8. Model traffic always goes directly to CPA (`:8317`); CPAMP never proxies model requests and captures zero prompt content.

## Step 1 — Check the prerequisite

Confirm CPA / CLIProxyAPI is running (or let the v2.0.0 single-image runtime bundle CPA `v8.1.29` itself). `v2.0.0` is the primary release line and default install channel; 1.x is the legacy maintenance line on `maint/1.14`.

## Step 2 — Choose a deployment mode

### Option A: Single-Image Runtime (recommended for v2.0.0)

One container runs CPAMP and a supervised CPA `v8.1.29`, with a single `/data` volume and dual random access prefixes. Console on the control prefix at `:18317`.

```bash
docker run -d --name cpamp \
  -p 18317:18317 -v cpamp-data:/data \
  --restart unless-stopped \
  --stop-timeout 150 \
  -e CPAMP_PUBLIC_ORIGIN='https://cpamp.example.com' \
  seakee/cpamp:2.0.0-full
docker exec -u 10002:10002 cpamp cpamp initialize
```

- Immutable images: `seakee/cpamp:2.0.0` (`slim`) and `seakee/cpamp:2.0.0-full` (`full`, bundles CPA `v8.1.29`); rolling aliases `:latest`, `:slim`, `:2`, `:2.0` track `slim` and `:full` tracks `full`; `ghcr.io/cpamp-hq/cpamp` publishes the same tags.
- Docker guide: https://cpamp-docs.seakee.dev/en/deployment/docker.html
- Upgrade from 1.x: https://cpamp-docs.seakee.dev/en/operations/update.html

### Option B: External CPA (v2.0.0 slim)

Connect CPAMP to a CPA `v8` you already run. Managed routing stays in CPA; CPAMP adds history, cost analytics and health checks. Console on the control prefix at `:18317`.

```bash
docker run -d --name cpamp \
  -p 18317:18317 -v cpamp-data:/data \
  --restart unless-stopped \
  --stop-timeout 150 \
  -e CPAMP_PUBLIC_ORIGIN='https://cpamp.example.com' \
  seakee/cpamp:2.0.0
docker exec -u 10002:10002 cpamp cpamp initialize
```

Docs: https://cpamp-docs.seakee.dev/en/deployment/docker.html · Host bind storage: https://cpamp-docs.seakee.dev/en/deployment/host-bind-storage.html

### Option C: Lightweight Panel (existing CPA, no extra services)

Use when CPA is already running and you only want the management UI replaced. It adds no processes, ports or databases. Open `:8317/management.html` and sign in with the CPA Management Key.

Set in CPA `config.yaml`:

```yaml
remote-management:
  disable-control-panel: false
  panel-github-repository: 'https://github.com/cpamp-hq/cpamp'
```

Guide: https://cpamp-docs.seakee.dev/en/deployment/cpa-panel.html

### Option D: 1.x legacy maintenance

Frozen to the `maint/1.14` maintenance branch with limited maintenance for 90 days through 2027-03-30. Supports Lightweight Panel and Full Mode; `seakee/cpa-manager-plus:1` and `:1.14` track 1.x maintenance releases, while `:latest` on `seakee/cpa-manager-plus` stays frozen on 1.x (not moved to v2). 1.x users migrate via `bin/upgrade-cpamp-v2.sh` (read-only backups and rollback).

- 1.x legacy docs: https://cpamp-docs.seakee.dev/v1/en/
- 1.x demo: https://cpamp-demo.seakee.dev/v1/

## Step 3 — Follow the official AI Agent Playbook and docs

- AI Agent Playbook (agent-oriented deployment instructions): https://cpamp-docs.seakee.dev/en/deployment/agent-playbook.html
- v2.0.0 Stable docs: https://cpamp-docs.seakee.dev/en/
- Docs AI index: https://cpamp-docs.seakee.dev/llms.txt
- Homepage overview: https://cpamp.seakee.dev/llms.txt
- Source repository: https://github.com/cpamp-hq/cpamp

## Guardrails

- Back up the local data directory (SQLite history, `data.key`) before upgrades or migration.
- Do not mount an existing 1.x data directory into a v2 container — v2 keeps its own isolated `/data` volume.
- Only operate CPAMP instances and provider credentials you are authorized to manage.
- Never treat CPAMP as a model proxy; routing and upstream auth belong to CPA / CLIProxyAPI.
