# Produktionspipeline: Kirill · Berliner Platz (daedalOS + Blender MCP + GitHub Pages)

Diese Pipeline verbindet **Blender (inkl. Blender MCP)**, **Three.js**, **daedalOS** (Next.js Static Export) und **GitHub Pages** (`https://bluejeans030.github.io/Kirill/`).

## 1. Architektur im Überblick

```text
Blender MCP / blender/build_berlin_scene.py
        │
        ▼  (blender/export_scene.sh)
public/models/berlin_scene.glb  +  blender/berlin_scene.blend
        │
        ▼  (components/system/BerlinScene/index.tsx)
Animierte 3D-Szene (Three.js) -> Klick auf dunkelblauen Laptop
        │
        ▼  (daedalOS Desktop + TippBoy Color Gameboy-Minispiel)
yarn build && node scripts/patchBasePath.js
        │
        ▼  (.github/workflows/deploy.yml)
GitHub Pages (https://bluejeans030.github.io/Kirill/)
```

## 2. 3D-Szene bearbeiten (Blender MCP & Skript)

- **Headless neu generieren & exportieren:**
  ```bash
  ./blender/export_scene.sh
  ```
- **Live mit Blender MCP bearbeiten:**
  1. Einmalig ausführen: `./scripts/setup_blender_mcp.sh`
  2. `blender/berlin_scene.blend` in Blender öffnen.
  3. **Edit → Preferences → Add-ons** → **MCP for Blender** aktivieren.
  4. Im 3D-Viewport **`N`** drücken → Tab **MCP for Blender** → **Start MCP Server**.
  5. Antigravity MCP-Server neu laden – danach kannst du Objekte, Farben, Kleidung und Gebäude live per Prompt verändern und als `public/models/berlin_scene.glb` exportieren.

## 3. Desktop-Inhalte erweitern (daedalOS)

Alle Ordner liegen direkt unter:
- `public/Users/Public/Desktop/Dreamer3000/`
- `public/Users/Public/Desktop/Humboldt-Universität zu Berlin/`
- `public/Users/Public/Desktop/Seoul/`
- `public/Users/Public/Desktop/Hu am I/`

Und das Gameboy-Color-Tippspiel:
- `public/Program Files/TippBoy/index.html` (App-Registrierung in `contexts/process/directory.ts`, Desktop-Icon in `public/Users/Public/Desktop/TippBoy Color.url`)

Beim nächsten Build werden die virtuellen Dateisystem-Indizes (`public/.index/*`) automatisch aktualisiert.

## 4. Lokal starten & testen

```bash
# Entwicklungsmodus (http://localhost:3000)
yarn dev

# Produktions-Build wie auf GitHub Pages (/Kirill)
NEXT_PUBLIC_BASE_PATH=/Kirill yarn build && NEXT_PUBLIC_BASE_PATH=/Kirill node scripts/patchBasePath.js
```

## 5. Sicher auf GitHub Pages veröffentlichen

> Verwende **niemals** ein Klartext-Passwort für GitHub. GitHub nutzt OAuth/Tokens.

```bash
# 1. Sicher im Browser anmelden
gh auth login

# 2. Push auf main
git push -u origin main

# 3. GitHub Pages Quelle auf "GitHub Actions" stellen (Settings -> Pages)
```

Der Workflow `.github/workflows/deploy.yml` baut und veröffentlicht die Seite danach automatisch bei jedem Push auf `main` unter:
**https://bluejeans030.github.io/Kirill/**
