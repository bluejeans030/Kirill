#!/usr/bin/env bash
set -euo pipefail

# Sets up Blender MCP (mcp-for-blender) for Antigravity on macOS (Apple Silicon)
UVX_BIN="$(command -v uvx || echo /opt/homebrew/bin/uvx)"
CONFIG_DIR="$HOME/.gemini/config"
CONFIG_FILE="$CONFIG_DIR/mcp_config.json"

if [ ! -x "$UVX_BIN" ]; then
  echo "uvx not found. Install with: brew install uv" >&2
  exit 1
fi

echo "==> Installing/updating mcp-for-blender addon for Blender..."
"$UVX_BIN" mcp-for-blender setup || true

echo "==> Updating Antigravity MCP config: $CONFIG_FILE"
mkdir -p "$CONFIG_DIR"

python3 - <<PY
import json, os

config_path = os.path.expanduser("$CONFIG_FILE")
data = {}
if os.path.exists(config_path):
    try:
        with open(config_path, "r", encoding="utf-8") as f:
            data = json.load(f)
    except Exception:
        data = {}

servers = data.setdefault("mcpServers", {})
servers["blender"] = {
    "command": "$UVX_BIN",
    "args": ["mcp-for-blender"],
}

with open(config_path, "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2)
print(f"[OK] Configured 'blender' MCP server in {config_path}")
PY

echo ""
echo "Next manual steps in Blender (1 minute):"
echo "  1. Open Blender -> Edit -> Preferences -> Add-ons"
echo "  2. Enable 'MCP for Blender'"
echo "  3. Press N in the 3D Viewport -> MCP for Blender tab -> Start MCP Server"
echo "  4. Restart Antigravity MCP servers to connect live!"
