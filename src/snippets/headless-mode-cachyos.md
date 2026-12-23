---
title: Headless Mode on CachyOS
description: Free up RAM and VRAM by stopping the display manager cleanly with user lingering enabled, keeping SSH, model servers, and coding agents alive on a TTY.
date: 2026-02-25T00:00:00.000Z
authored_by: ai-assisted
updated: 2026-12-23T00:00:00.000Z
slug: headless-mode-cachyos
---

{% update "2026-12-23", "What changed" %}
- Switched from `systemctl isolate multi-user.target` to `systemctl stop/start display-manager` — it tears down Plasma Login Manager / SDDM / GDM cleanly without stopping on-demand system services or `systemd-run` auto-restore timers.
- Added the `loginctl enable-linger` prerequisite and an optional timed auto-restore (`systemd-run --on-active=2h`).
- Removed `echo 3 > /proc/sys/vm/drop_caches` (Linux page cache already counts toward `MemAvailable`; dropping it only causes cold disk re-reads) and removed `openclaw-gateway`.
- Added both **Fish** (CachyOS default) and **Zsh** functions, a standalone [`headless-mode.sh`](https://github.com/carteakey/skillrex/blob/main/skills/gpu-inference-mode/scripts/headless-mode.sh) script, and a published [`gpu-inference-mode`](/ai/skills/gpu-inference-mode/) agent skill + RAM audit CLI ([`inference_mode.py`](https://github.com/carteakey/skillrex/blob/main/skills/gpu-inference-mode/scripts/inference_mode.py)).
- Split TTY session workflows: **Zellij** for general non-agent tabs and panes, **Herdr** (`hc` / `herdr-core`) for keeping coding agents alive across GUI shutdowns.
{% endupdate %}

Free up RAM and VRAM before loading large local LLMs or any other intensive tasks by stopping `display-manager`, which shuts down the login manager, Wayland compositor (`kwin_wayland`), and desktop apps without touching SSH, TTY sessions, or lingering user services.

## Prerequisite: enable user lingering

Enable lingering once so stopping the display manager does not tear down `user@<uid>.service` (which would kill background model servers and coding agents):

```bash
loginctl enable-linger "$USER"
loginctl show-user "$USER" -p Linger --value   # expect: yes
```

## Enter headless mode

Stop the display manager directly:

```bash
sudo systemctl stop display-manager
```

Or schedule an automatic restore first (handy when working over SSH or testing):

```bash
sudo systemd-run --on-active=2h --unit=desktop-back systemctl start display-manager && \
  sudo systemctl stop display-manager
```

> **Why `stop display-manager` instead of `isolate multi-user.target`?** On modern CachyOS/KDE (`plasmalogin.service`), `display-manager.service` is the only extra unit `graphical.target` pulls in over `multi-user.target`. Using `isolate` also stops active on-demand system services (`power-profiles-daemon`, `polkit`, `udisks2`, `upower`) and transient `systemd-run` timers whose `IgnoreOnIsolate` is `no`.

> **Don't drop page cache or `swapoff` zram:** Linux page cache is already reclaimable and counted in `MemAvailable` — running `echo 3 > /proc/sys/vm/drop_caches` frees no usable RAM and forces cold disk reads when loading models. Likewise, running `swapoff` on zram unpacks compressed swap into RAM and can freeze the box. To free real RAM beyond stopping the desktop, clean `/tmp` (tmpfs in RAM) and close idle apps or agents.

## Restore the GUI

```bash
sudo systemctl start display-manager
```

## Standalone script & agent skill

If you want a shell-agnostic wrapper, grab [`headless-mode.sh`](https://github.com/carteakey/skillrex/blob/main/skills/gpu-inference-mode/scripts/headless-mode.sh) (`headless-mode.sh on [2h] | off | status`).

For a full pre-inference RAM ledger (loaded model footprint, zram, `/tmp` tmpfs cleanup, polite `SIGTERM` app closing, and headless toggle), see the published [**GPU Inference Mode** skill](/ai/skills/gpu-inference-mode/) and its zero-dependency Python CLI [`inference_mode.py`](https://github.com/carteakey/skillrex/blob/main/skills/gpu-inference-mode/scripts/inference_mode.py):

```bash
npx skills add carteakey/skillrex --skill gpu-inference-mode
```

## Shell functions (Fish & Zsh)

CachyOS defaults to Fish; if you opt in to Zsh, use the Zsh block below. Both support an optional auto-restore timer (e.g. `headless-mode 2h`).

### Fish (CachyOS default)

Add to `~/.config/fish/functions/`:

**`~/.config/fish/functions/headless-mode.fish`**

```fish
function headless-mode
    set -l duration $argv[1]
    set -l linger (loginctl show-user $USER -p Linger --value 2>/dev/null)
    if test "$linger" != "yes"
        echo "Enable lingering first: loginctl enable-linger $USER" >&2
        return 1
    end

    if test -n "$duration"
        sudo systemd-run --on-active=$duration --unit=desktop-back systemctl start display-manager
        or return 1
    end

    sudo systemctl stop display-manager
    and free -h
end
```

**`~/.config/fish/functions/headless-mode-off.fish`**

```fish
function headless-mode-off
    sudo systemctl start display-manager
end
```

### Zsh

Add to `~/.zshrc`:

```zsh
headless-mode() {
  local duration="${1:-}"
  if [[ "$(loginctl show-user "$USER" -p Linger --value 2>/dev/null)" != "yes" ]]; then
    echo "Enable lingering first: loginctl enable-linger $USER" >&2
    return 1
  fi
  if [[ -n "$duration" ]]; then
    sudo systemd-run --on-active="$duration" --unit=desktop-back systemctl start display-manager || return 1
  fi
  sudo systemctl stop display-manager && free -h
}

headless-mode-off() {
  sudo systemctl start display-manager
}
```

## TTY sessions: Herdr for agents, Zellij for general splits

Switch to a text console with `Ctrl+Alt+F2` or `Ctrl+Alt+F3` (or connect over SSH):

- **Coding agents & persistent terminals — [Herdr](https://herdr.dev) (`hc` / `herdr-core`):** Because `herdr-core` runs as a lingering user service, closing the GUI (`herdr-app`) leaves all live shells and coding agents (Claude Code, Codex, Pi, Orcherd, etc.) running untouched. From any TTY or SSH session:
  ```bash
  hc              # interactive picker to attach (Ctrl+\ detaches)
  hc ls           # list live local and remote terminals
  hc attach <id>  # jump straight into a running session
  ```
  Note: the original `herdr` TUI (`brew install herdr`) runs its own separate server and does **not** connect to `herdr-core`. For a multi-pane TUI backed by `herdr-core`, either open `hc attach <id>` inside `zellij` panes or use a community `herdr-core` TUI client like [`followcat/hc-tui`](https://github.com/followcat/hc-tui).
- **General non-agent TTY tabs & panes — Zellij:** Lightweight split panes and tabs for monitoring (`nvtop`, `btop`, `llama-server` logs) without a display server:
  ```bash
  sudo pacman -S zellij
  zellij
  ```

## Fix sudo lockout after failed attempts

If `sudo` rejects your password even after changing it:

```bash
faillock --reset
```

PAM locks accounts after repeated failures and does not clear the lock on password change.
