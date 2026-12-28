# Kirill Gagay — Berlin

Meine persönliche Webseite als interaktive 3D-Szene aus Berlin: ein massiver Holzschreibtisch im Freien, links das Hauptgebäude der Humboldt-Universität zu Berlin, rechts die vorbeifahrende S-Bahn mit Berliner Skyline und dem Fernsehturm dahinter, und in der Mitte die Krumme Lanke mit ruhigem, bewegtem Wasser.

Auf dem Schreibtisch steht mein dunkelblauer Laptop. Ein Klick darauf holt den Laptop näher heran (die Berliner Umgebung bleibt dabei sichtbar) und öffnet meinen Desktop mit den Projektordnern **Dreamer3000**, **Humboldt-Universität zu Berlin**, **HU am I**, den Fotogalerien **Seoul** und **Berlin** sowie einem kleinen deutschen **Tippspiel**.

## Live ansehen

[https://bluejeans030.github.io/Kirill/](https://bluejeans030.github.io/Kirill/)

## Hinweis zu den Grundlagen

Der Desktop im Laptop basiert auf dem großartigen Open-Source-Projekt [daedalOS](https://github.com/DustinBrett/daedalOS) von Dustin Brett (MIT-Lizenz). Die Berliner 3D-Welt, die Blender-Dateien, das Tipp-Spiel, das Layout, Impressum/Datenschutz und die Anpassungen für GitHub Pages sind von mir umgesetzt.

## Aufbau

- `blender/` – Blender-Szene (`berlin_scene.blend`), exportiert nach `public/models/berlin_szene.v2.*.glb`
- `components/system/BerlinScene/` – 3D-Ansicht in Three.js (Himmel, bewegtes Wasser, S-Bahn, Spaziergänger, Laptop-Fokus, Impressum & Datenschutz)
- `public/Users/Public/Desktop/` – meine Projektordner und Verknüpfungen auf dem Desktop
- `public/Program Files/TippBoy/` – das deutsche Tippspiel in 8-Bit-Optik

## Lokal starten

```bash
yarn install
yarn dev
```

Für den Export für GitHub Pages:

```bash
NEXT_PUBLIC_BASE_PATH=/Kirill yarn build
NEXT_PUBLIC_BASE_PATH=/Kirill node scripts/patchBasePath.js
```

## Kontakt

Kirill Gagay · Berlin · kirillberlin1991@gmail.com
