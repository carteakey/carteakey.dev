#!/usr/bin/env bash
# Render a chart spec to a hand-drawn Excalidraw PNG plus a committable source.
# Follows the sketches skill, Part C (pinned mcp-excalidraw-server, throwaway
# headless Firefox profile, never `share`).
#
#   utils/render-excalidraw-chart.sh diagrams/now-shipping.spec.json src/static/img/diagrams/now-shipping-trend.png
#
# Writes the transparent PNG (via prepare-diagram.mjs) and diagrams/<name>.excalidraw.
set -euo pipefail

spec=$(realpath "$1")
out=$(realpath -m "$2")
repo=$(cd "$(dirname "$0")/.." && pwd)
name=$(basename "$out" .png)
work=$(mktemp -d)
port=3000

# Any Firefox build works; Yeti only has Zen.
browser=${VC_BROWSER:-$(command -v firefox || command -v zen-browser || command -v librewolf || true)}
[ -n "$browser" ] || { echo "render-excalidraw-chart: no Firefox-based browser found" >&2; exit 3; }

xc() { npx -y mcp-excalidraw-server@2.0.0 "$@"; }

if ss -ltn | grep -q ":$port "; then
  echo "render-excalidraw-chart: port $port is busy" >&2
  exit 1
fi

cleanup() {
  (cd "$work" && xc stop >/dev/null 2>&1) || true
  pkill -9 -f -- "--profile $work/ffprof" || true
  sleep 0.5
  rm -rf "$work" 2>/dev/null || true
}
trap cleanup EXIT

node "$repo/utils/chart-to-excalidraw.mjs" "$spec" >"$work/elements.json"

cd "$work"
xc start >xc.log 2>&1
mkdir -p ffprof
(nohup "$browser" --headless --no-remote --profile "$work/ffprof" "http://127.0.0.1:$port" >ff.log 2>&1 &)
xc clear --yes >/dev/null
xc add elements.json >/dev/null
# The canvas exports only once the browser tab has connected.
for try in $(seq 20); do
  xc screenshot --format png --out "$work/out.png" 2>/dev/null | grep -q success && break
  [ "$try" -lt 20 ] || { echo "render-excalidraw-chart: screenshot failed (tab not connected?)" >&2; exit 1; }
  sleep 1
done
xc export --out "$repo/diagrams/$name.excalidraw" >/dev/null

node "$repo/utils/prepare-diagram.mjs" "$work/out.png" "$out"
echo "render-excalidraw-chart: $out + diagrams/$name.excalidraw"
