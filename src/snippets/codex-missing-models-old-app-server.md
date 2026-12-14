---
title: Missing Codex Models After an Update
description: Check for an old Codex app server when a model is available on another machine but missing from the local picker.
date: 2026-09-29T00:00:00.000Z
updated: 2026-12-12T00:00:00.000Z
authored_by: ai-assisted
slug: codex-missing-models-old-app-server
tags:
  - Agents
---

GPT-6.1 Sol showed up on my Mac, but the same account couldn't see it on Linux. Clearing `~/.codex/models_cache.json` didn't help. Codex immediately fetched another list without it.

The running Codex app server was still on **0.155.1**, even though the installed CLI was **0.159.1**. That helper process had been running for four days and survived the desktop app update. Stopping it resolved the missing model.

The app server is a local Codex helper that handles sessions, tools, and the model list used by the interface. Updating the installed executable doesn't necessarily replace a process that's already running.

## Check the running version

```bash
codex --version
codex app-server daemon version
```

Compare `cliVersion` with `appServerVersion` in the JSON output. In my case:

```json
{
  "cliVersion": "0.159.1",
  "appServerVersion": "0.155.1"
}
```

The daemon version command describes the **managed daemon**. A desktop app can also launch its own separate helper, so a daemon version mismatch does not by itself identify which process supplies a particular picker.

## Update a managed daemon

This happened again in December: my CLI was **0.177.3**, but the managed daemon and cached catalog were still on **0.175.0**. Moving the cache aside didn't help; the old daemon recreated a catalog without GPT-6.3 Astra. A fresh app server started from the newer CLI returned it in `model/list`.

Restarting the daemon only restarts its selected package. If that package is old too, update it from the installed CLI:

```bash
codex app-server daemon update --from-cli
codex app-server daemon version
```

On my installation, `--from-cli` copied **and pinned** the CLI package as the daemon package. The command reported `codex app-server daemon update` as the way to return to production updates; check the command's output and help for your version. Updating restarts the daemon and can interrupt attached or queued work. Run it from a separate terminal after finishing active sessions: an update launched from a session on the daemon can wait for its own server to shut down.

Afterward, my CLI and managed daemon both reported **0.177.3**. The fresh catalog listed GPT-6.3 Astra, though I didn't verify the picker or complete an inference with it. A listing alone doesn't establish account access.

The ChatGPT desktop picker still didn't show it. On this CachyOS machine, the desktop package (`chatgpt-desktop-bin`) shipped its own **0.177.0-alpha.2.1** helper. When tested separately, that helper's `model/list` omitted the model. Updating the managed daemon didn't update the desktop bundle, so the desktop issue remained unresolved.

## Restart an unmanaged helper

If the managed package is already current, you can restart its running process with:

```bash
codex app-server daemon restart
```

In the earlier case, the daemon command returned `app server is running but is not managed by codex app-server daemon`. The desktop app was using an unmanaged helper, so I had to stop that process directly.

Quit the desktop app, then find the helper:

```bash
pgrep -af 'codex.*app-server'
```

Inspect its PID before stopping it. Replace `12345` below with the PID from your machine:

```bash
ps -p 12345 -o pid,ppid,etime,args
kill -TERM 12345
```

Stopping the helper disconnects sessions attached to it. If it stays alive after a few seconds, verify it's still the same helper before forcing it to exit:

```bash
ps -p 12345 -o pid,etime,args
kill -KILL 12345
```

Reopen the desktop app and check the model picker. For a managed daemon, check `codex app-server daemon version` again; that command does not report the separate desktop helper's version.

## About the model cache

The catalog cache on my machine was `~/.codex/models_cache.json`. You can move it aside to force a fresh fetch:

```bash
mv -n ~/.codex/models_cache.json ~/.codex/models_cache.json.bak
```

If the backup already exists, `mv -n` leaves the cache in place; use a different backup filename. In this case the old helper rebuilt it with the same model list, which was the clue to check the running version.

To inspect the cached client version and visible model names without dumping the whole file:

```bash
jq -r '.client_version, (.models[] | select(.visibility == "list") | .slug)' ~/.codex/models_cache.json
```

The cache is only a clue: a fresh app server can fetch a different list, and different helpers may use different versions.

[OpenAI's model catalog documentation](https://developers.openai.com/siwc/token-sharing-open-source/models-and-inference) notes that Codex app-server's `model/list` can use a bundled or cached catalog. This fix worked for my stale Linux helper; it doesn't establish model access for an account that hasn't received it.
