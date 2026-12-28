/* eslint-disable no-param-reassign -- Three-Objekte ändert man direkt */
import {
  AdditiveBlending,
  CanvasTexture,
  Color,
  DoubleSide,
  Group,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  type Object3D,
  Plane,
  PointLight,
  Quaternion,
  type Raycaster,
  RingGeometry,
  Sprite,
  SpriteMaterial,
  Vector2,
  Vector3,
} from "three";
import {
  baueLoetton,
  type Loetton,
} from "components/system/BerlinScene/loetton";

export type LoetStand = {
  fertig: number;
  gesamt: number;
  text: string;
};

export type Loetplatz = {
  // Finger/Maus: Strahl durch den Punkt, gedrückt oder nicht
  druecke: (strahl: Raycaster) => void;
  entsorge: () => void;
  halte: (nummer: number) => void;
  lasseLos: (abgebrochen?: boolean) => void;
  mitte: Vector3;
  nachts: (an: boolean) => void;
  neu: () => void;
  platine: Vector3;
  schwebe: (strahl: Raycaster) => void;
  tick: (dt: number, zeit: number) => void;
  ton: Loetton;
  zeige: (an: boolean) => void;
};

type Punkt = {
  fertig: boolean;
  hitze: number;
  ort: Vector3;
  ring: Mesh<RingGeometry, MeshBasicMaterial>;
  zinn: Mesh<LatheGeometry, MeshStandardMaterial>;
  zone: Mesh<RingGeometry, MeshBasicMaterial>;
};

// Hitze läuft von 0 bis 1. Zwischen GUT und ZU_HEISS loslassen, dann sitzt der Punkt.
const GUT = 0.5;
const ZU_HEISS = 0.95;
const HEIZDAUER = 1.8;
const RINGTEILE = 60;
const FANGRADIUS = 0.0075;
const RAUCHWOLKEN = 10;

const START = "Halt den Kolben auf einen Punkt. Bei Grün loslassen.";

const weich = (groesse: number): CanvasTexture => {
  const leinwand = document.createElement("canvas");
  const ctx = leinwand.getContext("2d");

  leinwand.width = groesse;
  leinwand.height = groesse;
  if (ctx) {
    const r = groesse / 2;
    const verlauf = ctx.createRadialGradient(r, r, 0, r, r, r);

    verlauf.addColorStop(0, "rgba(255,255,255,1)");
    verlauf.addColorStop(0.4, "rgba(255,255,255,0.45)");
    verlauf.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = verlauf;
    ctx.fillRect(0, 0, groesse, groesse);
  }

  return new CanvasTexture(leinwand);
};

// Die Spitze ist der tiefste Punkt vom Kolben, der Griff das andere Ende
const findeSpitze = (kolben: Mesh): { achse: Vector3; spitze: Vector3 } => {
  const lage = kolben.geometry.attributes.position;
  const p = new Vector3();
  const spitze = new Vector3();
  const ende = new Vector3();
  let tief = Infinity;
  let weit = 0;

  kolben.updateWorldMatrix(true, false);
  for (let i = 0; i < lage.count; i += 1) {
    const { y } = p
      .fromBufferAttribute(lage, i)
      .applyMatrix4(kolben.matrixWorld);

    if (y < tief) {
      tief = y;
      spitze.fromBufferAttribute(lage, i);
    }
  }
  for (let i = 0; i < lage.count; i += 1) {
    const d = p.fromBufferAttribute(lage, i).distanceToSquared(spitze);

    if (d > weit) {
      weit = d;
      ende.copy(p);
    }
  }

  return { achse: ende.sub(spitze).normalize(), spitze };
};

export const baueLoetplatz = (
  welt: Object3D,
  melde: (stand: LoetStand) => void,
  zeigeHitze: (hitze: number) => void
): Loetplatz | undefined => {
  const pcb = welt.getObjectByName("PCB");
  const kolben = welt.getObjectByName("Loetkolben");
  const marken = [1, 2, 3, 4]
    .map((nr) => welt.getObjectByName(`Loetpunkt_${nr}`))
    .filter((marke) => marke !== undefined);

  if (!pcb || !(kolben instanceof Mesh) || marken.length === 0) {
    return undefined;
  }

  const gruppe = new Group();
  const werkzeug = new Group();
  const ton = baueLoetton();
  const textur = weich(64);

  // Kleiner Zinnkegel mit Hohlkehle, wie im Lehrbuch
  const zinnForm = new LatheGeometry(
    [
      [0.0036, 0],
      [0.003, 0.0004],
      [0.0021, 0.0011],
      [0.0014, 0.0021],
      [0.0009, 0.003],
      [0.0005, 0.0034],
      [0, 0.0035],
    ].map(([x, y]) => new Vector2(x, y)),
    28
  );
  const ringForm = new RingGeometry(
    0.0042,
    0.0054,
    RINGTEILE,
    1,
    Math.PI / 2,
    -Math.PI * 2
  );
  const zonenForm = new RingGeometry(
    0.0042,
    0.0054,
    RINGTEILE,
    1,
    Math.PI / 2 - GUT * Math.PI * 2,
    -(ZU_HEISS - GUT) * Math.PI * 2
  );

  const punkte: Punkt[] = marken.map((marke) => {
    const ort = marke.getWorldPosition(new Vector3());
    const zinn = new Mesh(
      zinnForm,
      new MeshStandardMaterial({
        color: "#d9dde2",
        emissive: "#ff5a14",
        emissiveIntensity: 0,
        metalness: 0.95,
        roughness: 0.22,
      })
    );
    const ring = new Mesh(
      ringForm.clone(),
      new MeshBasicMaterial({ side: DoubleSide, toneMapped: false })
    );
    const zone = new Mesh(
      zonenForm,
      new MeshBasicMaterial({
        color: "#4ade80",
        opacity: 0.8,
        side: DoubleSide,
        toneMapped: false,
        transparent: true,
      })
    );

    zinn.position.copy(ort);
    zinn.visible = false;
    [zone, ring].forEach((kreis, i) => {
      kreis.position.copy(ort);
      kreis.position.y += 0.0006 + i * 0.0002;
      kreis.rotation.x = -Math.PI / 2;
    });
    ring.visible = false;
    gruppe.add(zinn);
    werkzeug.add(zone, ring);

    return { fertig: false, hitze: 0, ort, ring, zinn, zone };
  });

  const mitte = punkte
    .reduce((summe, { ort }) => summe.add(ort), new Vector3())
    .divideScalar(punkte.length);
  const platine = pcb.getWorldPosition(new Vector3());

  // Kolben zum Anfassen: das Original aus der Halterung, nur mit der Spitze am Finger
  const { achse, spitze } = findeSpitze(kolben as Mesh);
  const hand = new Group();
  const griff = new Mesh(kolben.geometry, kolben.material);
  const ruhe = mitte.clone().add(new Vector3(0.027, 0.01, -0.02));
  const handZiel = ruhe.clone();

  griff.scale.copy(kolben.scale);
  griff.quaternion.copy(
    new Quaternion().setFromUnitVectors(
      achse,
      new Vector3(0.74, 0.6, -0.3).normalize()
    )
  );
  griff.position.copy(
    spitze.clone().multiply(griff.scale).applyQuaternion(griff.quaternion)
  );
  griff.position.negate();
  hand.position.copy(ruhe);
  hand.add(griff);
  werkzeug.add(hand);

  const rauch = Array.from({ length: RAUCHWOLKEN }, () => {
    const wolke = new Sprite(
      new SpriteMaterial({
        color: "#dfe3ea",
        depthWrite: false,
        map: textur,
        opacity: 0,
        transparent: true,
      })
    );

    wolke.userData.alter = 1;
    gruppe.add(wolke);

    return wolke;
  });

  // Die zwei LEDs auf der Platine gehen an, wenn alles sitzt
  const leds = [
    [0.0365, 0.0265],
    [0.0475, 0.0265],
  ].map(([x, z]) => {
    const led = new Sprite(
      new SpriteMaterial({
        blending: AdditiveBlending,
        color: "#ff3b2f",
        depthWrite: false,
        map: textur,
        toneMapped: false,
        transparent: true,
      })
    );

    led.position.copy(pcb.localToWorld(new Vector3(x, 0.009, z)));
    led.scale.setScalar(0.026);
    led.visible = false;
    gruppe.add(led);

    return led;
  });

  werkzeug.visible = false;
  gruppe.add(werkzeug);
  welt.add(gruppe);

  // Arbeitsleuchte, nur nachts und nur am Lötplatz. Bleibt mit Stärke 0 in der Szene,
  // sonst müssten beim Reinzoomen alle Shader neu gebaut werden.
  const leuchte = new PointLight("#ffe6c4", 0, 0.9, 2);
  let istNacht = false;

  leuchte.position.copy(platine).add(new Vector3(-0.07, 0.24, 0.12));
  gruppe.add(leuchte);

  const ebene = new Plane(new Vector3(0, 1, 0), -mitte.y);
  const treffer = new Vector3();
  const rot = new Color("#ff4d3d");
  const gelb = new Color("#ffc24b");
  const gruen = new Color("#4ade80");
  let aktiv: Punkt | undefined;
  let rauchTakt = 0;
  let naechsteWolke = 0;

  const erledigt = (): number => punkte.filter(({ fertig }) => fertig).length;
  const sage = (text: string): void =>
    melde({ fertig: erledigt(), gesamt: punkte.length, text });

  const kuehle = (punkt: Punkt): void => {
    punkt.hitze = 0;
    punkt.ring.visible = false;
    if (!punkt.fertig) punkt.zinn.visible = false;
    zeigeHitze(0);
  };

  const lasseLos = (abgebrochen = false): void => {
    ton.zisch(false);
    handZiel.copy(ruhe);
    if (!aktiv) return;

    const punkt = aktiv;
    const { hitze } = punkt;

    aktiv = undefined;
    if (!abgebrochen && hitze >= GUT && hitze < ZU_HEISS) {
      punkt.fertig = true;
      punkt.zone.visible = false;
      punkt.zinn.scale.setScalar(1);
      kuehle(punkt);
      ton.pling();
      navigator.vibrate?.(20);

      const offen = punkte.length - erledigt();

      sage(offen > 0 ? `Sitzt. Noch ${offen}.` : "Läuft. Alle Punkte sitzen.");

      return;
    }
    kuehle(punkt);
    if (!abgebrochen) {
      sage(
        hitze >= ZU_HEISS
          ? "Zu heiß, Zinn ist weg. Noch mal."
          : "Kalte Lötstelle. Bisschen länger draufbleiben."
      );
    }
  };

  const fasse = (punkt?: Punkt): void => {
    if (!punkt || punkt.fertig) return;
    aktiv = punkt;
    punkt.hitze = 0;
    punkt.zinn.visible = true;
    punkt.ring.visible = true;
    handZiel.copy(punkt.ort);
    handZiel.y += 0.0012;
    ton.zisch(true);
  };

  const qualme = (ort: Vector3): void => {
    const wolke = rauch[naechsteWolke];

    naechsteWolke = (naechsteWolke + 1) % rauch.length;
    wolke.userData.alter = 0;
    wolke.userData.drift = (Math.random() - 0.5) * 0.012;
    wolke.position.copy(ort);
    wolke.position.y += 0.004;
  };

  return {
    druecke: (strahl) => {
      if (!strahl.ray.intersectPlane(ebene, treffer)) return;

      const [naechster] = punkte
        .filter(({ fertig }) => !fertig)
        .sort(
          (a, b) =>
            a.ort.distanceToSquared(treffer) - b.ort.distanceToSquared(treffer)
        );

      if (naechster && naechster.ort.distanceTo(treffer) < FANGRADIUS) {
        fasse(naechster);
      }
    },
    entsorge: () => {
      ton.entsorge();
      textur.dispose();
      punkte.forEach(({ ring, zinn, zone }) =>
        [ring, zinn, zone].forEach(({ geometry, material }) => {
          geometry.dispose();
          material.dispose();
        })
      );
      [...rauch, ...leds].forEach(({ material }) => material.dispose());
    },
    halte: (nummer) => {
      if (!aktiv) fasse(punkte[nummer]);
    },
    lasseLos,
    mitte,
    nachts: (an) => {
      istNacht = an;
    },
    neu: () => {
      aktiv = undefined;
      punkte.forEach((punkt) => {
        punkt.fertig = false;
        punkt.zone.visible = true;
        kuehle(punkt);
      });
      sage(START);
    },
    platine,
    schwebe: (strahl) => {
      if (aktiv || !strahl.ray.intersectPlane(ebene, treffer)) return;
      if (treffer.distanceTo(platine) > 0.16) return;
      handZiel.copy(treffer);
      handZiel.y += 0.006;
    },
    tick: (dt, zeit) => {
      const hell = istNacht && werkzeug.visible ? 0.6 : 0;

      leuchte.intensity += (hell - leuchte.intensity) * (1 - Math.exp(-dt * 4));
      hand.position.lerp(handZiel, 1 - Math.exp(-dt * 18));

      if (aktiv) {
        aktiv.hitze = Math.min(1, aktiv.hitze + dt / HEIZDAUER);

        const { hitze, ort, ring, zinn } = aktiv;
        const farbe = hitze < GUT ? gelb : hitze < ZU_HEISS ? gruen : rot;
        // Erst wird's warm, dann fließt das Zinn
        const fluss = Math.min(1, Math.max(0, (hitze - 0.18) / 0.4));

        ring.geometry.setDrawRange(0, Math.ceil(hitze * RINGTEILE) * 6);
        ring.material.color.copy(farbe);
        zinn.scale.set(
          0.35 + fluss * 0.65,
          0.2 + fluss * 0.8,
          0.35 + fluss * 0.65
        );
        zeigeHitze(hitze);

        rauchTakt += dt;
        if (hitze > 0.15 && rauchTakt > 0.14) {
          rauchTakt = 0;
          qualme(ort);
        }
        if (hitze >= 1) lasseLos();
      }

      punkte.forEach((punkt) => {
        const { fertig, hitze, zinn, zone } = punkt;
        const glut = punkt === aktiv ? hitze * 1.4 : 0;

        // Glühen klingt nach, auch wenn der Kolben schon weg ist
        zinn.material.emissiveIntensity +=
          (glut - zinn.material.emissiveIntensity) * (1 - Math.exp(-dt * 3));
        if (!fertig) {
          zone.material.opacity =
            punkt === aktiv ? 0.4 : 0.75 + 0.25 * Math.sin(zeit * 3);
        }
      });

      rauch.forEach((wolke) => {
        const { alter, drift } = wolke.userData as {
          alter: number;
          drift: number;
        };

        if (alter >= 1) return;

        const neu = Math.min(1, alter + dt / 1.6);

        wolke.userData.alter = neu;
        wolke.position.y += dt * 0.022;
        wolke.position.x += dt * drift;
        wolke.scale.setScalar(0.004 + neu * 0.016);
        wolke.material.opacity = 0.34 * Math.sin(Math.PI * neu);
      });

      const lebt = erledigt() === punkte.length;

      leds.forEach((led, i) => {
        led.visible = lebt;
        led.material.opacity = 0.55 + 0.45 * Math.sin(zeit * 4 + i * Math.PI);
      });
    },
    ton,
    zeige: (an) => {
      werkzeug.visible = an;
      kolben.visible = !an;
      if (an) {
        sage(
          erledigt() === punkte.length ? "Läuft. Alle Punkte sitzen." : START
        );
      } else lasseLos(true);
    },
  };
};
