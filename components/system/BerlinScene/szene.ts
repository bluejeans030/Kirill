import {
  AgXToneMapping,
  AnimationMixer,
  BatchedMesh,
  Box3,
  Color,
  DirectionalLight,
  InstancedMesh,
  type Material,
  MathUtils,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  NoToneMapping,
  type Object3D,
  PerspectiveCamera,
  PMREMGenerator,
  Raycaster,
  Scene,
  SphereGeometry,
  Texture,
  Vector2,
  Vector3,
  WebGLRenderer,
  type WebGLRenderTarget,
} from "three";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";
import {
  type GLTF,
  GLTFLoader,
} from "three/examples/jsm/loaders/GLTFLoader.js";
import { KTX2Loader } from "three/examples/jsm/loaders/KTX2Loader.js";
import {
  type Blick,
  blickAuf,
  type BlickName,
  drehgrenze,
  feste,
  HALS,
  oeffnung,
  SITZ,
} from "components/system/BerlinScene/blicke";
import { baueHimmel, wellen } from "components/system/BerlinScene/himmel";
import { baueLaptopBild } from "components/system/BerlinScene/laptopBild";
import {
  baueLoetplatz,
  type Loetplatz,
  type LoetStand,
} from "components/system/BerlinScene/loeten";
import { etc2Stimmt } from "components/system/BerlinScene/texturprobe";
import { withBasePath } from "utils/basePath";

export type Zeit = "Nacht" | "Tag";

export type Rueckruf = {
  onAusfall: () => void;
  onBereit: () => void;
  onFortschritt: (anteil: number) => void;
  onHitze: (hitze: number) => void;
  onLampe: () => void;
  onLaptop: () => void;
  onLoeten: () => void;
  onLoetstand: (stand: LoetStand) => void;
  onVerloren: () => void;
};

export type Griff = {
  entsorge: () => void;
  geheZu: (name: BlickName, fertig?: () => void) => void;
  neueRunde: () => void;
  pausiere: (an: boolean) => void;
  schalteTon: (an: boolean) => void;
  setzeZeit: (zeit: Zeit) => Promise<void>;
};

type Variante = { material: number; variants: number[] };

const DATEI = "/models/berlin_szene.v2.c0fa2480.glb";

// Größe der GLB als Rückfall, falls der Server gzip schickt und keine Länge nennt
const DATEIGROESSE = 7_816_524;

// Fahrplan der S-Bahn: Fahrt in Sekunden, dann kurz Ruhe auf dem Gleis
const FAHRT = 15;
const RUHE = 6;

const BELICHTUNG = { Nacht: 1, Tag: 1.35 };
const SPIEGELUNG = { Nacht: 0.25, Tag: 0.5 };
const WASSERSPIEGEL = { Nacht: 0.3, Tag: 0.42 };

const sanft = (t: number): number =>
  t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2;

const begrenzeZoom = (wert: number): number => MathUtils.clamp(wert, 0.5, 1);

export const starteSzene = (halter: HTMLElement, ruf: Rueckruf): Griff => {
  const ende = new AbortController();
  const { signal } = ende;
  const klein =
    window.matchMedia("(pointer: coarse)").matches ||
    Math.min(window.innerWidth, window.innerHeight) < 600;
  const ruhig = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Wirft, wenn der Browser kein WebGL 2 kann. Fängt der Aufrufer ab.
  const renderer = new WebGLRenderer({
    antialias: true,
    powerPreference: klein ? "default" : "high-performance",
  });
  const leinwand = renderer.domElement;
  const szene = new Scene();
  const kamera = new PerspectiveCamera(50, 1, 0.03, 300);
  const himmel = baueHimmel();
  const { uNacht, uZeit } = himmel.material.uniforms;
  const sonne = new DirectionalLight("#ffd9b0", 2.3);
  const laptopBild = baueLaptopBild();
  const ktx2 = new KTX2Loader()
    .setTranscoderPath(withBasePath("/basis/"))
    .detectSupport(renderer);
  const spiegel = new Map<Zeit, WebGLRenderTarget>();
  const materialien = new Set<Material>();

  // Verhaut sich die GPU bei ETC2, packt der Decoder diese Texturen eben ganz
  // aus. Kostet Speicher, sieht dafür richtig aus.
  if (ktx2.workerConfig.etc2Supported && !etc2Stimmt(renderer)) {
    ktx2.workerConfig.etc1Supported = false;
    ktx2.workerConfig.etc2Supported = false;
  }

  let pixel = Math.min(window.devicePixelRatio || 1, klein ? 1.5 : 2);

  renderer.setPixelRatio(pixel);
  renderer.toneMapping = AgXToneMapping;
  renderer.toneMappingExposure = BELICHTUNG.Tag;
  kamera.rotation.order = "YXZ";
  sonne.position.set(5.5, 4.6, 6);
  szene.add(himmel, sonne);
  Object.assign(leinwand.style, {
    display: "block",
    opacity: "0",
    touchAction: "none",
    transition: "opacity 260ms ease",
  });
  halter.append(leinwand);

  let entsorgt = false;
  let verloren = false;
  let pause = false;
  let bereit = false;
  let bild = 0;
  let letztes = 0;
  let zeit = 0;

  let gltf: GLTF | undefined;
  let mixer: AnimationMixer | undefined;
  let bahn: Object3D | undefined;
  let wasser: MeshStandardMaterial | undefined;
  let loetplatz: Loetplatz | undefined;
  let figuren: BatchedMesh | undefined;
  let schatten: InstancedMesh | undefined;
  let quellen: { figur: Mesh; schatten?: Mesh; steht: boolean }[] = [];
  const tauschbar: { mesh: Mesh; nach: Variante[] }[] = [];
  let ziele: { box: Box3; tu: () => void }[] = [];
  let laptopBlick: Blick = blickAuf(
    new Vector3(0, 1.17, 0.5),
    new Vector3(0, 0.98, -0.2),
    44,
    30
  );

  // Kamera: jetzt = was man sieht, soll = wo die Hand hinzieht
  let name: BlickName = "platz";
  const jetzt: Blick = { ...feste.platz, ort: SITZ.clone() };
  const soll = { gier: jetzt.gier, neig: jetzt.neig, zoom: 1 };
  let zoom = 1;
  let flug:
    | { dauer: number; fertig?: () => void; t: number; von: Blick; zu: Blick }
    | undefined;

  const loetBlick = (): Blick => {
    if (!loetplatz) return feste.platz;

    // Auf kleinen Displays näher ran, damit jeder Punkt fingerbreit bleibt
    const breite = MathUtils.clamp(halter.clientWidth / 5200, 0.066, 0.21);
    const hoehe = MathUtils.clamp(halter.clientHeight / 5200, 0.066, 0.14);
    const ueberblick = MathUtils.smoothstep(
      Math.min(breite / 0.21, hoehe / 0.14),
      0.55,
      1
    );
    const ziel = loetplatz.mitte.clone().lerp(loetplatz.platine, ueberblick);
    const abstand = 0.32;
    const winkel = (strecke: number): number =>
      2 * MathUtils.radToDeg(Math.atan(strecke / 2 / abstand));

    return blickAuf(
      ziel.clone().add(new Vector3(0, 0.84, 0.54).setLength(abstand)),
      ziel,
      winkel(breite),
      winkel(hoehe)
    );
  };

  const holeBlick = (wohin: BlickName): Blick => {
    if (wohin === "laptop") return laptopBlick;
    if (wohin === "loeten") return loetBlick();

    return feste[wohin];
  };

  const stelleKamera = (): void => {
    const grund = oeffnung(jetzt.breit, jetzt.hoch, kamera.aspect);

    kamera.position.copy(jetzt.ort);
    kamera.rotation.set(
      MathUtils.degToRad(jetzt.neig),
      MathUtils.degToRad(jetzt.gier),
      0
    );
    kamera.fov =
      2 *
      MathUtils.radToDeg(
        Math.atan(Math.tan(MathUtils.degToRad(grund / 2)) * zoom)
      );
    kamera.updateProjectionMatrix();
  };

  const male = (): void => {
    if (entsorgt || verloren) return;
    stelleKamera();
    renderer.render(szene, kamera);
  };

  const m = new Matrix4();
  const versatz = new Matrix4();

  // Zwanzig Leute, zwei Draw-Calls. Die Wege kommen aus der GLB, der Schritt von hier.
  // Der Wanderer auf dem Steg steht einfach nur da und guckt.
  const bewegeFiguren = (): void => {
    if (!figuren || !schatten) return;
    for (const [i, { figur, schatten: fleck, steht }] of quellen.entries()) {
      const takt = zeit * (3.4 + (i % 5) * 0.3) + i * 2.1;

      m.copy(figur.matrixWorld);
      if (!steht) {
        versatz.makeRotationZ(Math.sin(takt) * 0.022);
        versatz.setPosition(0, Math.abs(Math.cos(takt)) * 0.026, 0);
        m.multiply(versatz);
      }
      figuren.setMatrixAt(i, m);
      if (fleck) schatten.setMatrixAt(i, fleck.matrixWorld);
    }
    schatten.instanceMatrix.needsUpdate = true;
  };

  const fahreBahn = (): void => {
    if (!bahn) return;

    // Startet mitten in der Fahrt, damit gleich was los ist
    const t = (zeit + FAHRT * 0.3) % (FAHRT + RUHE);
    const weg = (1 - Math.cos(Math.PI * Math.min(t / FAHRT, 1))) / 2;

    bahn.visible = t < FAHRT;
    bahn.position.z = MathUtils.lerp(21, -50, weg);
  };

  const bewege = (dt: number): void => {
    zeit += dt;
    uZeit.value = zeit;
    mixer?.update(dt);
    fahreBahn();
    laptopBild.tick();
    loetplatz?.tick(dt, zeit);

    if (flug) {
      flug.t = Math.min(1, flug.t + dt / flug.dauer);

      const { fertig, t, von, zu } = flug;
      const s = sanft(t);

      jetzt.ort.lerpVectors(von.ort, zu.ort, s);
      jetzt.gier = MathUtils.lerp(von.gier, zu.gier, s);
      jetzt.neig = MathUtils.lerp(von.neig, zu.neig, s);
      jetzt.breit = MathUtils.lerp(von.breit, zu.breit, s);
      jetzt.hoch = MathUtils.lerp(von.hoch, zu.hoch, s);
      zoom = MathUtils.lerp(zoom, 1, s);
      if (t >= 1) {
        flug = undefined;
        Object.assign(soll, { gier: jetzt.gier, neig: jetzt.neig, zoom: 1 });
        fertig?.();
      }
    } else {
      const nach = 1 - Math.exp(-dt * 14);

      jetzt.gier += (soll.gier - jetzt.gier) * nach;
      jetzt.neig += (soll.neig - jetzt.neig) * nach;
      zoom += (soll.zoom - zoom) * nach;
    }
    szene.updateMatrixWorld();
    bewegeFiguren();
  };

  // Ruckelt es dauerhaft, geht die Auflösung eine Stufe runter
  let gemessen = 0;
  let summe = 0;
  const messe = (dauer: number): void => {
    if (dauer > 0.25) return;
    gemessen += 1;
    summe += dauer;
    if (gemessen < 90) return;
    if (summe / gemessen > 0.03 && pixel > 1) {
      pixel = Math.max(1, pixel - 0.5);
      renderer.setPixelRatio(pixel);
    }
    gemessen = 0;
    summe = 0;
  };

  const schleife = (stempel: number): void => {
    bild = requestAnimationFrame(schleife);

    const dauer = (stempel - letztes) / 1000;

    letztes = stempel;
    messe(dauer);
    bewege(MathUtils.clamp(dauer, 0, 0.05));
    male();
  };

  // Einzige Stelle, die den Loop an- oder ausmacht
  const taktgeber = (): void => {
    const an = bereit && !pause && !verloren && !entsorgt && !document.hidden;

    if (an && bild === 0) {
      letztes = performance.now();
      bild = requestAnimationFrame(schleife);
    } else if (!an && bild !== 0) {
      cancelAnimationFrame(bild);
      bild = 0;
    }
  };

  const passeAn = (): void => {
    const breite = halter.clientWidth;
    const hoehe = halter.clientHeight;

    if (!breite || !hoehe) return;
    renderer.setSize(breite, hoehe);
    kamera.aspect = breite / hoehe;
    if (name === "loeten" && !flug) Object.assign(jetzt, loetBlick());
    if (bereit) male();
  };
  const waechter = new ResizeObserver(passeAn);

  waechter.observe(halter);
  passeAn();

  // Spiegelungen: einmal vom Platz aus rundum fotografieren, Tisch vorher wegräumen
  const baueSpiegel = (tageszeit: Zeit): void => {
    if (!gltf) return;
    if (!spiegel.has(tageszeit)) {
      const pmrem = new PMREMGenerator(renderer);
      const weg = [
        "Schreibtisch",
        "Schreibtischlampe",
        "Laptop_Gehaeuse",
        "LaptopScreen",
        "Loetstation",
        "Loetkolben",
        "PCB",
      ]
        .map((teil) => gltf?.scene.getObjectByName(teil))
        .filter((teil) => teil?.visible);
      const ball = new Mesh(
        new SphereGeometry(4, 12, 8),
        new MeshBasicMaterial({ color: new Color(60, 46, 32) })
      );

      ball.position.set(28, 24, 31);
      ball.visible = tageszeit === "Tag";
      szene.add(ball);
      // eslint-disable-next-line unicorn/no-null
      szene.environment = null;
      weg.forEach((teil) => teil && Object.assign(teil, { visible: false }));
      renderer.toneMapping = NoToneMapping;
      spiegel.set(
        tageszeit,
        pmrem.fromScene(szene, 0, 0.1, 400, {
          position: new Vector3(0, 1, 0.1),
          size: 256,
        })
      );
      renderer.toneMapping = AgXToneMapping;
      weg.forEach((teil) => teil && Object.assign(teil, { visible: true }));
      szene.remove(ball);
      ball.geometry.dispose();
      ball.material.dispose();
      pmrem.dispose();
    }
    // eslint-disable-next-line unicorn/no-null
    szene.environment = spiegel.get(tageszeit)?.texture ?? null;
    szene.environmentIntensity = SPIEGELUNG[tageszeit];
    // Der See kriegt einen eigenen Regler, sonst ist er nur ein heller Fleck
    if (wasser) {
      wasser.envMap = szene.environment;
      wasser.envMapIntensity = WASSERSPIEGEL[tageszeit];
      wasser.needsUpdate = true;
    }
  };

  const richteMaterial = (material: Material): void => {
    if (materialien.has(material)) return;
    materialien.add(material);

    const schaerfe = Math.min(
      klein ? 4 : 8,
      renderer.capabilities.getMaxAnisotropy()
    );

    if (
      material instanceof MeshBasicMaterial ||
      material instanceof MeshStandardMaterial
    ) {
      const { map, normalMap } = material as Partial<MeshStandardMaterial>;

      [map, normalMap].forEach((textur) => {
        if (textur) Object.assign(textur, { anisotropy: schaerfe });
      });
      // Welt ist fertig belichtet, da fasst der Tonwert nichts mehr an
      if (material instanceof MeshBasicMaterial) {
        Object.assign(material, { toneMapped: false });
      } else if (material.name === "Wasser") {
        wasser = material;
        wellen(material, uZeit as { value: number });
      }
    }
  };

  let zeitWunsch = 0;
  const setzeZeit = async (tageszeit: Zeit): Promise<void> => {
    if (!gltf) return;

    zeitWunsch += 1;

    const meiner = zeitWunsch;
    const { parser } = gltf;
    const { variants } = (
      parser.json as {
        extensions: {
          KHR_materials_variants: { variants: { name: string }[] };
        };
      }
    ).extensions.KHR_materials_variants;
    const nummer = variants.findIndex((v) => v.name === tageszeit);
    const neue = await Promise.all(
      tauschbar.map(async ({ mesh, nach }) => {
        const wahl = nach.find((v) => v.variants.includes(nummer));

        return {
          material: wahl
            ? ((await parser.getDependency(
                "material",
                wahl.material
              )) as Material)
            : undefined,
          mesh,
        };
      })
    );

    if (entsorgt || verloren || meiner !== zeitWunsch) return;

    // Texturen vorher hochladen, sonst hakt es genau beim Umschalten
    neue.forEach(({ material }) => {
      if (!material) return;
      richteMaterial(material);
      Object.values(material).forEach((wert) => {
        if (wert instanceof Texture) renderer.initTexture(wert as Texture);
      });
    });

    if (bereit) {
      leinwand.style.opacity = "0";
      await new Promise((resolve) => {
        setTimeout(resolve, 270);
      });
      if (entsorgt || verloren) return;
      leinwand.style.opacity = "1";
      if (meiner !== zeitWunsch) return;
    }

    neue.forEach(({ material, mesh }) => {
      if (!material) return;
      Object.assign(mesh, { material });
      parser.assignFinalMaterial(mesh);
      richteMaterial(mesh.material as Material);
    });
    if (figuren) figuren.material = quellen[0].figur.material as Material;
    uNacht.value = tageszeit === "Nacht" ? 1 : 0;
    sonne.visible = tageszeit === "Tag";
    loetplatz?.nachts(tageszeit === "Nacht");
    renderer.toneMappingExposure = BELICHTUNG[tageszeit];
    baueSpiegel(tageszeit);
    if (bereit) male();
  };

  const buendele = (welt: Object3D): void => {
    const passanten: Object3D[] = [];

    welt.traverse((teil) => {
      if (teil.name.startsWith("Passant_")) passanten.push(teil);
    });
    quellen = passanten.flatMap((passant) => {
      const meshes: Mesh[] = [];

      passant.traverse((teil) => {
        if (teil instanceof Mesh) meshes.push(teil as Mesh);
      });

      const fleck = meshes.find(
        ({ name: n, parent }) =>
          n.startsWith("Schatten_") || parent?.name.startsWith("Schatten_")
      );
      const figur = meshes.find((mesh) => mesh !== fleck);

      return figur
        ? [{ figur, schatten: fleck, steht: passant.name.includes("Wanderer") }]
        : [];
    });

    const flecken = quellen.find(({ schatten: fleck }) => fleck)?.schatten;

    if (!flecken) return;

    const [ecken, indizes] = quellen.reduce(
      ([e, i], { figur: { geometry } }) => [
        e + geometry.attributes.position.count,
        i + (geometry.index?.count ?? 0),
      ],
      [0, 0]
    );

    figuren = new BatchedMesh(
      quellen.length,
      ecken,
      indizes,
      quellen[0].figur.material as Material
    );
    schatten = new InstancedMesh(
      flecken.geometry,
      flecken.material,
      quellen.length
    );
    figuren.frustumCulled = false;
    schatten.frustumCulled = false;
    for (const { figur, schatten: fleck } of quellen) {
      figuren.addInstance(figuren.addGeometry(figur.geometry));
      figur.visible = false;
      if (fleck) fleck.visible = false;
    }
    szene.add(figuren, schatten);
  };

  // Großzügige Kisten statt Dreiecke treffen: schneller und daumenfreundlich
  const merkeZiele = (welt: Object3D): void => {
    const kiste = (namen: string[], rand: number): Box3 => {
      const box = new Box3();

      namen.forEach((teil) => {
        const objekt = welt.getObjectByName(teil);

        if (objekt) box.expandByObject(objekt);
      });

      return box.expandByScalar(rand);
    };

    ziele = [
      {
        box: kiste(["Laptop_Gehaeuse", "LaptopScreen"], 0.01),
        tu: ruf.onLaptop,
      },
      { box: kiste(["PCB"], 0.04), tu: ruf.onLoeten },
      { box: kiste(["Loetstation", "Loetkolben"], 0.01), tu: ruf.onLoeten },
      { box: kiste(["Schreibtischlampe"], 0.01), tu: ruf.onLampe },
    ];
  };

  const geheZu = (wohin: BlickName, fertig?: () => void): void => {
    if (!bereit || verloren) {
      fertig?.();

      return;
    }
    if (name === "loeten" && wohin !== "loeten") loetplatz?.zeige(false);
    if (wohin === "loeten" && name !== "loeten") loetplatz?.zeige(true);
    name = wohin;
    flug = {
      dauer: ruhig ? 0.01 : 1.1,
      fertig,
      t: 0,
      von: { ...jetzt, ort: jetzt.ort.clone() },
      zu: holeBlick(wohin),
    };
    leinwand.style.cursor = wohin === "loeten" ? "crosshair" : "grab";
  };

  // Eingabe: Ziehen = umschauen, Tippen = anfassen, zwei Finger oder Rad = ranzoomen
  const finger = new Map<number, { x: number; y: number }>();
  const strahl = new Raycaster();
  const zeiger = new Vector2();
  let strecke = 0;
  let spanne = 0;

  const ziele3d = (ev: PointerEvent): Raycaster => {
    const rahmen = leinwand.getBoundingClientRect();

    zeiger.set(
      ((ev.clientX - rahmen.left) / rahmen.width) * 2 - 1,
      1 - ((ev.clientY - rahmen.top) / rahmen.height) * 2
    );
    strahl.setFromCamera(zeiger, kamera);

    return strahl;
  };

  const triff = (ev: PointerEvent): (() => void) | undefined => {
    const { ray } = ziele3d(ev);
    const punkt = new Vector3();

    return ziele
      .map(({ box, tu }) => ({
        tu,
        weit: ray.intersectBox(box, punkt)
          ? punkt.distanceTo(ray.origin)
          : Infinity,
      }))
      .filter(({ weit }) => weit < Infinity)
      .sort((a, b) => a.weit - b.weit)[0]?.tu;
  };

  const abstandFinger = (): number => {
    const [a, b] = [...finger.values()];

    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0;
  };

  // Wirft, wenn der Finger in genau dem Moment schon wieder weg ist
  const halteFest = ({ pointerId }: PointerEvent): void => {
    try {
      leinwand.setPointerCapture(pointerId);
    } catch {
      // Dann halt ohne
    }
  };

  const runter = (ev: PointerEvent): void => {
    if (!bereit || flug || name === "laptop") return;
    if (ev.pointerType === "mouse" && ev.button !== 0) return;
    if (name === "loeten") {
      if (finger.size > 0) return;
      finger.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
      halteFest(ev);
      loetplatz?.druecke(ziele3d(ev));

      return;
    }
    finger.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    halteFest(ev);
    // Mit zwei Fingern ist es nie ein Tippen
    strecke = finger.size === 1 ? 0 : Infinity;
    spanne = abstandFinger();
    leinwand.style.cursor = "grabbing";
  };

  const zieh = (ev: PointerEvent): void => {
    if (!bereit || flug) return;
    if (name === "loeten") {
      loetplatz?.schwebe(ziele3d(ev));

      return;
    }

    const alt = finger.get(ev.pointerId);

    if (!alt) {
      if (ev.pointerType === "mouse") {
        leinwand.style.cursor = triff(ev) ? "pointer" : "grab";
      }

      return;
    }

    const dx = ev.clientX - alt.x;
    const dy = ev.clientY - alt.y;

    finger.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    if (finger.size > 1) {
      const neu = abstandFinger();

      if (spanne > 0 && neu > 0) {
        soll.zoom = begrenzeZoom((soll.zoom * spanne) / neu);
      }
      spanne = neu;

      return;
    }

    // Bild klebt am Finger: ein Pixel Weg ist ein Pixel Drehung
    const grad = kamera.fov / halter.clientHeight;

    strecke += Math.hypot(dx, dy);
    const rand = drehgrenze(kamera.fov, kamera.aspect);

    soll.gier = MathUtils.clamp(soll.gier + dx * grad, -rand, rand);
    soll.neig = MathUtils.clamp(
      soll.neig + dy * grad,
      HALS.neigMin,
      HALS.neigMax
    );
  };

  const hoch = (ev: PointerEvent): void => {
    if (!finger.delete(ev.pointerId)) return;
    if (name === "loeten") {
      loetplatz?.lasseLos(ev.type === "pointercancel");

      return;
    }
    spanne = abstandFinger();
    leinwand.style.cursor = "grab";
    if (ev.type === "pointerup" && finger.size === 0 && strecke < 10 && !flug) {
      triff(ev)?.();
    }
  };

  const taste = (ev: KeyboardEvent): void => {
    if (name !== "loeten" || pause || ev.repeat) return;

    const nummer = ["1", "2", "3", "4"].indexOf(ev.key);

    if (nummer === -1) return;
    if (ev.type === "keydown") loetplatz?.halte(nummer);
    else loetplatz?.lasseLos();
  };

  leinwand.addEventListener("pointerdown", runter, { signal });
  leinwand.addEventListener("pointermove", zieh, { signal });
  leinwand.addEventListener("pointerup", hoch, { signal });
  leinwand.addEventListener("pointercancel", hoch, { signal });
  leinwand.addEventListener("contextmenu", (ev) => ev.preventDefault(), {
    signal,
  });
  leinwand.addEventListener(
    "wheel",
    (ev) => {
      ev.preventDefault();
      if (name === "loeten" || flug) return;
      soll.zoom = begrenzeZoom(soll.zoom * Math.exp(ev.deltaY * 0.001));
    },
    { passive: false, signal }
  );
  window.addEventListener("keydown", taste, { signal });
  window.addEventListener("keyup", taste, { signal });
  window.addEventListener("blur", () => loetplatz?.lasseLos(true), { signal });
  document.addEventListener(
    "visibilitychange",
    () => {
      if (document.hidden) loetplatz?.lasseLos(true);
      taktgeber();
    },
    { signal }
  );

  // GPU hat den Kontext geklaut (passiert auf Handys): anhalten, dann sauber neu aufbauen
  let frist = 0;
  const melde = (): void => {
    window.clearTimeout(frist);
    if (entsorgt) return;
    if (document.hidden) {
      document.addEventListener("visibilitychange", melde, {
        once: true,
        signal,
      });
    } else ruf.onVerloren();
  };

  leinwand.addEventListener(
    "webglcontextlost",
    (ev) => {
      ev.preventDefault();
      verloren = true;
      taktgeber();
      leinwand.style.opacity = "0";
      frist = window.setTimeout(melde, 2500);
    },
    { signal }
  );
  leinwand.addEventListener("webglcontextrestored", melde, { signal });

  const raeumeAuf = (welt: Object3D): void => {
    const texturen = new Set<Texture>();

    welt.traverse((teil) => {
      if (!(teil instanceof Mesh)) return;
      (teil.geometry as Mesh["geometry"]).dispose();
      [teil.material as Material | Material[]]
        .flat()
        .forEach((material) => materialien.add(material));
    });
    materialien.forEach((material) => {
      Object.values(material).forEach((wert) => {
        if (wert instanceof Texture) texturen.add(wert as Texture);
      });
      material.dispose();
    });
    texturen.forEach((textur) => textur.dispose());
  };

  const entsorge = (): void => {
    if (entsorgt) return;
    entsorgt = true;
    taktgeber();
    window.clearTimeout(frist);
    ende.abort();
    waechter.disconnect();
    mixer?.stopAllAction();
    loetplatz?.entsorge();
    figuren?.dispose();
    schatten?.dispose();
    raeumeAuf(szene);
    laptopBild.textur.dispose();
    spiegel.forEach((ziel) => ziel.dispose());
    ktx2.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    leinwand.remove();
  };

  const lade = async (): Promise<void> => {
    const geladen = await new GLTFLoader()
      .setKTX2Loader(ktx2)
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(withBasePath(DATEI), ({ loaded, total }) =>
        ruf.onFortschritt(Math.min(1, loaded / (total || DATEIGROESSE)))
      );

    if (entsorgt) {
      raeumeAuf(geladen.scene);

      return;
    }

    const welt = geladen.scene;

    gltf = geladen;
    welt.traverse((teil) => {
      if (!(teil instanceof Mesh)) return;

      const mesh = teil as Mesh;
      const { gltfExtensions } = mesh.userData as {
        gltfExtensions?: {
          KHR_materials_variants?: { mappings: Variante[] };
        };
      };
      const nach = gltfExtensions?.KHR_materials_variants?.mappings;

      if (nach) tauschbar.push({ mesh, nach });
      richteMaterial(mesh.material as Material);
      if (mesh.name === "LaptopScreen") {
        mesh.material = new MeshBasicMaterial({
          map: laptopBild.textur,
          toneMapped: false,
        });
      }
    });
    szene.add(welt);
    szene.updateMatrixWorld(true);
    buendele(welt);
    merkeZiele(welt);
    bahn = welt.getObjectByName("SBahn_Train");
    loetplatz = baueLoetplatz(welt, ruf.onLoetstand, ruf.onHitze);

    const schirm = welt.getObjectByName("LaptopScreen");

    if (schirm) {
      const mitte = new Box3().setFromObject(schirm).getCenter(new Vector3());

      laptopBlick = blickAuf(
        mitte.clone().add(new Vector3(0, 0.24, 0.97).multiplyScalar(0.56)),
        mitte,
        52,
        34
      );
    }

    mixer = new AnimationMixer(welt);
    geladen.animations.forEach((clip) => mixer?.clipAction(clip).play());
    mixer.update(4);
    bewege(0);
    await setzeZeit("Tag");
    if (entsorgt || verloren) return;
    await renderer.compileAsync(szene, kamera);
    if (entsorgt || verloren) return;
    bereit = true;
    male();
    leinwand.style.opacity = "1";
    ruf.onBereit();
    taktgeber();
  };

  lade().catch(() => {
    if (!entsorgt && !verloren) ruf.onAusfall();
  });

  return {
    entsorge,
    geheZu,
    neueRunde: () => loetplatz?.neu(),
    pausiere: (an) => {
      pause = an;
      taktgeber();
    },
    schalteTon: (an) => loetplatz?.ton.schalte(an),
    setzeZeit,
  };
};
