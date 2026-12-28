import { MathUtils, Vector3 } from "three";

export type BlickName = "hu" | "laptop" | "loeten" | "platz" | "see" | "turm";

// Ein Blick: wo der Kopf ist, wohin er schaut und was mindestens aufs Bild muss (Grad)
export type Blick = {
  breit: number;
  gier: number;
  hoch: number;
  neig: number;
  ort: Vector3;
};

// Hier sitzt man. Das Licht ist genau für diesen Punkt gebacken, also bleibt der Kopf hier.
export const SITZ = new Vector3(0, 1.34, 1.15);

// So weit nickt der Kopf
export const HALS = { neigMax: 24, neigMin: -40 };

// Ab hier (Grad links und rechts) ist Berlin zu Ende, da soll kein Bildrand hinkommen
const STADTRAND = 88;

// Breites Bild zeigt mehr zur Seite, also darf sich der Kopf weniger drehen
export const drehgrenze = (
  oeffnungHoch: number,
  seitenverhaeltnis: number
): number => {
  const halbeBreite = MathUtils.radToDeg(
    Math.atan(
      Math.tan(MathUtils.degToRad(oeffnungHoch / 2)) * seitenverhaeltnis
    )
  );

  return MathUtils.clamp(STADTRAND - halbeBreite, 32, 60);
};

const MAX_OEFFNUNG = 76;

export const blickAuf = (
  ort: Vector3,
  ziel: Vector3,
  breit: number,
  hoch: number
): Blick => {
  const weg = ziel.clone().sub(ort);

  return {
    breit,
    gier: MathUtils.radToDeg(Math.atan2(-weg.x, -weg.z)),
    hoch,
    neig: MathUtils.radToDeg(Math.atan2(weg.y, Math.hypot(weg.x, weg.z))),
    ort: ort.clone(),
  };
};

// Hochformat ist schmal: dann geht der Winkel hoch, bis die gewünschte Breite reinpasst
export const oeffnung = (
  breit: number,
  hoch: number,
  seitenverhaeltnis: number
): number => {
  const ausBreite =
    2 *
    MathUtils.radToDeg(
      Math.atan(
        Math.tan(MathUtils.degToRad(breit / 2)) /
          Math.max(seitenverhaeltnis, 0.1)
      )
    );

  return Math.min(Math.max(hoch, ausBreite), MAX_OEFFNUNG);
};

export const feste = {
  hu: blickAuf(SITZ, new Vector3(-13.3, 4.6, -22), 36, 32),
  platz: blickAuf(SITZ, new Vector3(0, 0.49, -6), 36, 50),
  see: blickAuf(SITZ, new Vector3(1.7, 0.2, -20), 34, 27),
  turm: blickAuf(SITZ, new Vector3(27, 8.6, -48), 34, 34),
};
