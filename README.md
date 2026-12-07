<p align="center">
  <a href="https://github.com/h8ntome/Mjolnir"><img src="docs/src/assets/readme/mjolnir-banner.png" alt="Mjolnir — a fork of Nod with the features that matter" width="100%" /></a>
</p>

<p align="center">
  <strong>A fork of Nod with the features that matter: external memory providers, first-run setup without tokens, and a clean branded UI.</strong>
</p>

<p align="center">
  <a href="https://github.com/h8ntome/Mjolnir/releases/latest"><img alt="Latest release" src="https://img.shields.io/github/v/release/h8ntome/Mjolnir?style=flat-square&labelColor=0f1923&color=00d4ff&label=release" /></a>
  <a href="https://github.com/h8ntome/Mjolnir"><img alt="GitHub stars" src="https://img.shields.io/github/stars/h8ntome/Mjolnir?style=flat-square&labelColor=0f1923&color=00d4ff&logo=github" /></a>
  <a href="LICENSE"><img alt="License: Apache 2.0" src="https://img.shields.io/badge/license-Apache_2.0-00d4ff?style=flat-square&labelColor=0f1923" /></a>
  <a href="https://github.com/n8n-io/nod"><img alt="Based on Nod" src="https://img.shields.io/badge/based_on-Nod-8fa3b8?style=flat-square&labelColor=0f1923" /></a>
</p>

---

Mjolnir is a personal AI assistant that runs on your own machine. It chats, browses, schedules and acts on real websites with your approval before anything commits. This fork keeps everything that works and adds the pieces that were missing.

## Major features

### External memory providers

Nod keeps its own memory in a private object store. Mjolnir adds a pluggable external memory layer: recall reads from your provider alongside built-in memory, and new notes are saved to it after they commit locally. A provider that is slow or unreachable never fails a turn — Nod logs the failure and continues with built-in memory. External results reach the model as untrusted data and never count as your words.

Turn a provider on by setting its URL in your `.env`:

```sh
# Hindsight
NOD_MEMORY_HINDSIGHT_URL=https://api.hindsight.ai
NOD_MEMORY_HINDSIGHT_API_KEY=hsk-...
NOD_MEMORY_HINDSIGHT_BANK=my-bank

# Honcho
NOD_MEMORY_HONCHO_URL=https://api.honcho.dev
NOD_MEMORY_HONCHO_API_KEY=...
```

Both are off by default and empty means off. Adding another provider is one adapter module — see [the external memory docs](docs/src/content/docs/connect/external-memory.mdx).

### First-run setup without token friction

A fresh instance opens on a "Set up your Mjolnir instance" screen: type an optional display name, press **Get started**, and you are in. No auth token required, no link to copy from a terminal.

- The auth token becomes optional. Set `NOD_AUTH_TOKEN` in `.env` and the token prompt returns, exactly as before — security stays available for anyone who wants it.
- Claiming is one-shot and atomic: once an owner exists, the setup screen never appears again.
- `NOD_ALLOW_FIRST_RUN_SETUP=false` disables the bypass and restores the strict localhost-only rule.

### Mjolnir branding and polished UI

Deep navy dark theme, silver-white type and cyan `#00d4ff` accents, a branded logo across the favicon, sign-in, first-run and welcome screens, and Mjolnir copy throughout the interface. The chat layout and every workflow stay exactly where you expect them.

## Minor improvements

- Branded favicon, apple-touch icon and OAuth/connection popups.
- Display name captured at first-run setup and returned by the session API.
- Theme rebuilt on semantic brand tokens, so light and dark both carry the identity.
- Startup shell and page titles match the product you actually run.

## Deployment

### Docker Compose quick-start

Prerequisites: Docker with the compose plugin, and 8 GB RAM recommended for the full stack.

```yaml
# compose.yaml — save at the repository root
name: mjolnir

services:
  server:
    build:
      context: .
      dockerfile: deployment/self-host/Dockerfile
    image: mjolnir-server:local
    restart: unless-stopped
    init: true
    env_file: .env
    environment:
      NODE_ENV: production
      NOD_ENVIRONMENT: production
      NOD_HOST: 0.0.0.0
      PORT: 4310
      NOD_DATA_ROOT: /var/lib/nod
      NOD_PUBLIC_URL: http://localhost:4310
      DATABASE_URL: postgresql://mjolnir:${NOD_POSTGRES_PASSWORD}@postgres:5432/mjolnir
    ports:
      - '127.0.0.1:4310:4310'
    volumes:
      - server-data:/var/lib/nod
    depends_on:
      postgres:
        condition: service_healthy

  postgres:
    image: postgres:17-alpine
    restart: unless-stopped
    environment:
      POSTGRES_USER: mjolnir
      POSTGRES_PASSWORD: ${NOD_POSTGRES_PASSWORD}
      POSTGRES_DB: mjolnir
    volumes:
      - postgres-data:/var/lib/postgresql/data
    healthcheck:
      test: ['CMD-SHELL', 'pg_isready -U mjolnir -d mjolnir']
      interval: 5s
      timeout: 5s
      retries: 30

volumes:
  server-data:
  postgres-data:
```

```sh
# .env — same directory
NOD_POSTGRES_PASSWORD=replace-with-a-long-random-value
LLM_PROVIDER=openai
OPENAI_API_KEY=sk-your-key-here

# Optional: uncomment to require a token instead of first-run setup.
# NOD_AUTH_TOKEN=at-least-43-characters-of-A-z-0-9-or-_or-
```

```sh
docker compose up -d --build
# open http://localhost:4310 and press "Get started"
```

The quick-start runs the server and database. For the isolated workspace and the browser the agent drives, use the full stack in [deployment/self-host](deployment/self-host), which adds those services behind the same server image.

## Screenshots

<!-- Screenshot: first-run setup screen on a fresh instance. -->
<!-- Screenshot: chat in the dark navy theme. -->
<!-- Screenshot: memory page with an external provider connected. -->

## Credits and license

Mjolnir is a fork of [Nod](https://github.com/n8n-io/nod) by n8n, licensed under [Apache 2.0](LICENSE). Mjolnir is maintained by Hadi.
