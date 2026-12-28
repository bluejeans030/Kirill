/* eslint-disable no-param-reassign -- Shader patcht man direkt */
import {
  BackSide,
  Mesh,
  type MeshStandardMaterial,
  ShaderMaterial,
  SphereGeometry,
} from "three";

// Himmel: Abendlicht oder Nacht, dazu ein paar Wolken und Sterne aus Rauschen
const HIMMEL_FRAGMENT = /* glsl */ `
  varying vec3 vRichtung;
  uniform float uNacht;
  uniform float uZeit;

  float wuerfel(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
  }

  float rauschen(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(wuerfel(i), wuerfel(i + vec2(1.0, 0.0)), f.x),
      mix(wuerfel(i + vec2(0.0, 1.0)), wuerfel(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  void main() {
    vec3 r = normalize(vRichtung);
    float h = max(r.y, 0.0);

    vec3 tag = mix(vec3(1.0, 0.69, 0.47), vec3(0.97, 0.64, 0.60), smoothstep(0.0, 0.16, h));
    tag = mix(tag, vec3(0.74, 0.59, 0.73), smoothstep(0.1, 0.36, h));
    tag = mix(tag, vec3(0.42, 0.51, 0.77), smoothstep(0.28, 0.85, h));
    vec3 nacht = mix(vec3(0.13, 0.11, 0.19), vec3(0.02, 0.03, 0.09), smoothstep(0.0, 0.35, h));

    vec2 p = r.xz / (h + 0.22);
    float dichte = rauschen(p * 1.3 + uZeit * 0.012) * 0.6
      + rauschen(p * 2.9 - uZeit * 0.008) * 0.28
      + rauschen(p * 6.1 + 3.7) * 0.12;
    float wolke = smoothstep(0.5, 0.82, dichte) * smoothstep(0.02, 0.2, h);
    vec3 glut = mix(vec3(1.0, 0.75, 0.57), vec3(0.82, 0.54, 0.61), smoothstep(0.6, 0.9, dichte));
    tag = mix(tag, glut, wolke * 0.75);
    nacht = mix(nacht, vec3(0.11, 0.10, 0.16), wolke * 0.5);

    vec2 feld = r.xz / (h + 0.3) * 60.0;
    vec2 mitte = fract(feld) - 0.5;
    float stern = step(0.985, wuerfel(floor(feld))) * smoothstep(0.16, 0.0, length(mitte));
    nacht += stern * (1.0 - wolke) * smoothstep(0.08, 0.3, h) * 0.7;

    gl_FragColor = vec4(mix(tag, nacht, uNacht), 1.0);
  }
`;

const HIMMEL_VERTEX = /* glsl */ `
  varying vec3 vRichtung;
  void main() {
    vRichtung = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

export const baueHimmel = (): Mesh<SphereGeometry, ShaderMaterial> => {
  const himmel = new Mesh(
    new SphereGeometry(200, 24, 16),
    new ShaderMaterial({
      depthWrite: false,
      fragmentShader: HIMMEL_FRAGMENT,
      side: BackSide,
      uniforms: { uNacht: { value: 0 }, uZeit: { value: 0 } },
      vertexShader: HIMMEL_VERTEX,
    })
  );

  himmel.renderOrder = -1;

  return himmel;
};

// Krumme Lanke: normales PBR-Wasser, nur die Normalen kriegen kleine Wellen
export const wellen = (
  wasser: MeshStandardMaterial,
  uZeit: { value: number }
): void => {
  wasser.onBeforeCompile = (shader) => {
    shader.uniforms.uZeit = uZeit;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vWelle;")
      .replace(
        "#include <begin_vertex>",
        "#include <begin_vertex>\nvWelle = (modelMatrix * vec4(position, 1.0)).xyz;"
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        "#include <common>\nvarying vec3 vWelle;\nuniform float uZeit;"
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `#include <normal_fragment_maps>
        vec2 w = vWelle.xz;
        vec2 neigung = vec2(
          sin(w.x * 2.3 + w.y * 0.9 + uZeit * 0.9) + 0.6 * sin(w.x * 5.1 - w.y * 3.3 - uZeit * 1.4),
          cos(w.y * 2.9 - w.x * 0.7 + uZeit * 0.7) + 0.6 * cos(w.y * 6.3 + w.x * 2.1 + uZeit * 1.2)
        ) * 0.007;
        normal = normalize(normal + (viewMatrix * vec4(neigung.x, 0.0, neigung.y, 0.0)).xyz);`
      );
  };
};
