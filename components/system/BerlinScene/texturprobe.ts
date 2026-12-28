import {
  CompressedTexture,
  LinearSRGBColorSpace,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PlaneGeometry,
  RGB_ETC2_Format,
  Scene,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";

const KANTE = 32;
const BLOECKE = KANTE / 4;

// Rot, Grün, Blau, Gelb: je Viertel eine Farbe
const FARBEN = [
  [1, 0, 0],
  [0, 1, 0],
  [0, 0, 1],
  [1, 1, 0],
];

// Manche GPU-Treiber behaupten, ETC2 zu können, und lesen dann nur die halbe
// Textur (gesehen in Safari im iOS-Simulator). Also vorher kurz nachmessen:
// vier Farbflächen hochladen, zeichnen, zurücklesen.
export const etc2Stimmt = (renderer: WebGLRenderer): boolean => {
  const daten = new Uint8Array(BLOECKE * BLOECKE * 8);

  for (let i = 0; i < BLOECKE * BLOECKE; i += 1) {
    const rechts = i % BLOECKE >= BLOECKE / 2 ? 1 : 0;
    const oben = i >= (BLOECKE * BLOECKE) / 2 ? 2 : 0;

    // Ein ETC-Block in Vollton: drei Farbbytes, Differenzmodus, Rest null
    daten.set([...FARBEN[rechts + oben].map((wert) => wert * 0xf8), 2], i * 8);
  }

  const textur = new CompressedTexture(
    [{ data: daten, height: KANTE, width: KANTE }],
    KANTE,
    KANTE,
    RGB_ETC2_Format
  );
  const material = new MeshBasicMaterial({ map: textur, toneMapped: false });
  const flaeche = new PlaneGeometry(2, 2);
  const ziel = new WebGLRenderTarget(KANTE, KANTE, { depthBuffer: false });
  const szene = new Scene();
  const punkt = new Uint8Array(4);

  textur.needsUpdate = true;
  ziel.texture.colorSpace = LinearSRGBColorSpace;
  szene.add(new Mesh(flaeche, material));
  renderer.setRenderTarget(ziel);
  renderer.render(szene, new OrthographicCamera(-1, 1, 1, -1, -1, 1));

  const stimmt = FARBEN.every((farbe, i) => {
    renderer.readRenderTargetPixels(
      ziel,
      KANTE * (i % 2 ? 0.75 : 0.25),
      KANTE * (i > 1 ? 0.75 : 0.25),
      1,
      1,
      punkt
    );

    return farbe.every((wert, k) => Math.abs(punkt[k] - wert * 255) < 16);
  });

  // eslint-disable-next-line unicorn/no-null
  renderer.setRenderTarget(null);
  [textur, material, flaeche, ziel].forEach((ding) => ding.dispose());

  return stimmt;
};
