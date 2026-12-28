import { CanvasTexture, SRGBColorSpace } from "three";
import { withBasePath } from "utils/basePath";

const BREITE = 1024;
const HOEHE = 640;
const LEISTE = 44;

// Dieselben Icons, die gleich im echten Desktop liegen
const ICONS: [name: string, bild: string][] = [
  ["Dreamer3000", "folder"],
  ["HU am I", "huami"],
  ["HU Berlin", "folder"],
  ["Fachschaft", "fachschaft"],
  ["Tippspiel", "tippspiel"],
];

export type LaptopBild = {
  textur: CanvasTexture;
  tick: () => void;
};

export const baueLaptopBild = (): LaptopBild => {
  const leinwand = document.createElement("canvas");
  const ctx = leinwand.getContext("2d");
  const textur = new CanvasTexture(leinwand);
  const bilder = new Map<string, HTMLImageElement>();
  let letzteUhr = "";

  leinwand.width = BREITE;
  leinwand.height = HOEHE;
  textur.colorSpace = SRGBColorSpace;
  textur.flipY = false;
  textur.anisotropy = 4;

  const male = (uhr: string): void => {
    if (!ctx) return;

    const grund = ctx.createRadialGradient(620, 300, 20, 560, 320, 700);

    grund.addColorStop(0, "#5b4a8c");
    grund.addColorStop(0.25, "#2a2f66");
    grund.addColorStop(1, "#070b1c");
    ctx.fillStyle = grund;
    ctx.fillRect(0, 0, BREITE, HOEHE);

    // Sterne: fest verteilt, damit beim Uhr-Tick nichts springt
    for (let i = 0; i < 160; i += 1) {
      ctx.fillStyle = `rgba(255,255,255,${0.25 + (i % 5) * 0.13})`;
      ctx.fillRect((i * 397) % BREITE, (i * 211) % HOEHE, 2, 2);
    }

    ctx.textAlign = "center";
    ctx.font = "500 19px system-ui, sans-serif";
    ICONS.forEach(([name, bild], i) => {
      const x = 84;
      const y = 22 + i * 95;
      const icon = bilder.get(bild);

      if (icon?.complete && icon.naturalWidth > 0) {
        ctx.drawImage(icon, x - 28, y, 56, 56);
      }
      ctx.fillStyle = "#fff";
      ctx.fillText(name, x, y + 76);
    });

    ctx.fillStyle = "rgba(12,14,22,0.86)";
    ctx.fillRect(0, HOEHE - LEISTE, BREITE, LEISTE);
    ctx.fillStyle = "#6cb2ff";
    [0, 1, 2, 3].forEach((i) =>
      ctx.fillRect(
        18 + (i % 2) * 12,
        HOEHE - 34 + Math.floor(i / 2) * 12,
        10,
        10
      )
    );
    ctx.fillStyle = "#e8ecf4";
    ctx.textAlign = "right";
    ctx.fillText(uhr, BREITE - 20, HOEHE - 15);
    textur.needsUpdate = true;
  };

  const tick = (): void => {
    const uhr = new Date().toLocaleTimeString("de-DE", {
      hour: "2-digit",
      minute: "2-digit",
    });

    if (uhr === letzteUhr) return;
    letzteUhr = uhr;
    male(uhr);
  };

  new Set(ICONS.map(([, bild]) => bild)).forEach((bild) => {
    const icon = new Image();

    icon.addEventListener("load", () => male(letzteUhr), { once: true });
    icon.src = withBasePath(`/System/Icons/48x48/${bild}.webp`);
    bilder.set(bild, icon);
  });
  tick();

  return { textur, tick };
};
