#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BLENDER_BIN="${BLENDER_BIN:-/Applications/Blender.app/Contents/MacOS/Blender}"

if ! command -v "$BLENDER_BIN" >/dev/null 2>&1; then
  if command -v blender >/dev/null 2>&1; then
    BLENDER_BIN="$(command -v blender)"
  else
    echo "Blender binary not found. Install via: brew install --cask blender" >&2
    exit 1
  fi
fi

"$BLENDER_BIN" --background --python "$ROOT_DIR/blender/build_berlin_scene.py" -- \
  --blend "$ROOT_DIR/blender/berlin_scene.blend" \
  --glb "$ROOT_DIR/public/models/berlin_scene.glb"
