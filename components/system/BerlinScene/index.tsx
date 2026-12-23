import { useCallback, useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { withBasePath } from "utils/basePath";

type CameraPreset = "overview" | "hu" | "museumsinsel" | "lake" | "laptop";

type BerlinSceneProps = {
  isInsideLaptop: boolean;
  onEnterLaptop: () => void;
  onExitLaptop: () => void;
};

const PRESET_VIEWS: Record<
  CameraPreset,
  { label: string; pos: THREE.Vector3; target: THREE.Vector3 }
> = {
  overview: {
    label: "Überblick",
    pos: new THREE.Vector3(0.0, 3.35, 10.8),
    target: new THREE.Vector3(0.0, 2.15, -3.8),
  },
  hu: {
    label: "HU Berlin",
    pos: new THREE.Vector3(-4.2, 2.6, 5.8),
    target: new THREE.Vector3(-10.5, 3.0, -4.8),
  },
  museumsinsel: {
    label: "Museumsinsel",
    pos: new THREE.Vector3(4.2, 2.8, 5.8),
    target: new THREE.Vector3(10.5, 3.5, -4.8),
  },
  lake: {
    label: "Krumme Lanke",
    pos: new THREE.Vector3(0.0, 4.2, -3.5),
    target: new THREE.Vector3(0.0, 0.3, -21.0),
  },
  laptop: {
    label: "Laptop",
    pos: new THREE.Vector3(0.0, 1.07, 0.56),
    target: new THREE.Vector3(0.0, 0.99, -0.16),
  },
};

function createLaptopDesktopTexture(): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;

  // Deep Berlin twilight wallpaper gradient
  const grad = ctx.createLinearGradient(0, 0, 512, 320);
  grad.addColorStop(0, "#0b1938");
  grad.addColorStop(0.55, "#193a6e");
  grad.addColorStop(1, "#2a5d7c");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 320);

  // Subtle decorative glow
  const glow = ctx.createRadialGradient(380, 90, 10, 380, 90, 180);
  glow.addColorStop(0, "rgba(110, 195, 255, 0.35)");
  glow.addColorStop(1, "rgba(110, 195, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 320);

  // Desktop folders & TippBoy icon
  const icons = [
    { label: "Dreamer3000", color: "#f6c453", x: 34, y: 34 },
    { label: "HU Berlin", color: "#f6c453", x: 34, y: 98 },
    { label: "Seoul", color: "#f6c453", x: 34, y: 162 },
    { label: "Hu am I", color: "#f6c453", x: 34, y: 226 },
    { label: "TippBoy Color", color: "#88c070", x: 118, y: 34 },
  ];

  icons.forEach(({ label, color, x, y }) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 36, 26);
    ctx.fillStyle = "rgba(255,255,255,0.28)";
    ctx.fillRect(x, y - 5, 16, 6);
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText(label, x + 18, y + 40);
  });

  // Mini daedalOS hero prompt card
  ctx.fillStyle = "rgba(10, 20, 42, 0.72)";
  ctx.fillRect(218, 86, 248, 128);
  ctx.strokeStyle = "rgba(130, 195, 255, 0.55)";
  ctx.lineWidth = 2;
  ctx.strokeRect(218, 86, 248, 128);
  ctx.fillStyle = "#e8f3ff";
  ctx.font = "bold 18px sans-serif";
  ctx.textAlign = "center";
  ctx.fillText("Kirill · daedalOS", 342, 134);
  ctx.fillStyle = "#9ad1ff";
  ctx.font = "13px sans-serif";
  ctx.fillText("Klicken zum Öffnen", 342, 162);
  ctx.fillStyle = "#6ce5a3";
  ctx.font = "11px monospace";
  ctx.fillText("Berliner Platz -> Desktop", 342, 188);

  // Taskbar
  ctx.fillStyle = "rgba(12, 16, 26, 0.88)";
  ctx.fillRect(0, 290, 512, 30);
  ctx.fillStyle = "#4fa3ff";
  ctx.fillRect(10, 297, 20, 16);
  ctx.fillStyle = "#dbeafe";
  ctx.font = "11px monospace";
  ctx.textAlign = "right";
  ctx.fillText("BERLIN", 498, 309);

  return canvas;
}

const BerlinScene: FC<BerlinSceneProps> = ({
  isInsideLaptop,
  onEnterLaptop,
  onExitLaptop,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [loaded, setLoaded] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [hoveringLaptop, setHoveringLaptop] = useState(false);
  const [activePreset, setActivePreset] = useState<CameraPreset>("overview");
  const [goldenHour, setGoldenHour] = useState(true);

  const transitionRef = useRef<{
    active: boolean;
    start: number;
    duration: number;
    fromPos: THREE.Vector3;
    fromTarget: THREE.Vector3;
    toPos: THREE.Vector3;
    toTarget: THREE.Vector3;
    onDone?: () => void;
  }>({
    active: false,
    start: 0,
    duration: 1100,
    fromPos: new THREE.Vector3(),
    fromTarget: new THREE.Vector3(),
    toPos: new THREE.Vector3(),
    toTarget: new THREE.Vector3(),
  });

  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const sunLightRef = useRef<THREE.DirectionalLight | null>(null);
  const hemiLightRef = useRef<THREE.HemisphereLight | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const laptopPresetsRef = useRef({
    pos: PRESET_VIEWS.laptop.pos.clone(),
    target: PRESET_VIEWS.laptop.target.clone(),
  });

  const animateCameraTo = useCallback(
    (
      toPos: THREE.Vector3,
      toTarget: THREE.Vector3,
      duration = 950,
      onDone?: () => void
    ) => {
      if (!cameraRef.current || !controlsRef.current) {
        onDone?.();
        return;
      }
      transitionRef.current = {
        active: true,
        start: performance.now(),
        duration,
        fromPos: cameraRef.current.position.clone(),
        fromTarget: controlsRef.current.target.clone(),
        toPos: toPos.clone(),
        toTarget: toTarget.clone(),
        onDone,
      };
    },
    []
  );

  const handlePreset = useCallback(
    (preset: CameraPreset) => {
      setActivePreset(preset);
      if (preset === "laptop") {
        animateCameraTo(
          laptopPresetsRef.current.pos,
          laptopPresetsRef.current.target,
          1050,
          () => onEnterLaptop()
        );
        return;
      }
      const view = PRESET_VIEWS[preset];
      animateCameraTo(view.pos, view.target, 900);
    },
    [animateCameraTo, onEnterLaptop]
  );

  const handleBackToSquare = useCallback(() => {
    onExitLaptop();
    setActivePreset("overview");
    animateCameraTo(PRESET_VIEWS.overview.pos, PRESET_VIEWS.overview.target, 950);
  }, [animateCameraTo, onExitLaptop]);

  useEffect(() => {
    if (!sceneRef.current || !sunLightRef.current || !hemiLightRef.current) return;
    if (goldenHour) {
      sceneRef.current.background = new THREE.Color("#79a9d8");
      sceneRef.current.fog = new THREE.Fog("#9ec2e6", 24, 64);
      sunLightRef.current.color.set("#ffecd1");
      sunLightRef.current.intensity = 2.6;
      hemiLightRef.current.intensity = 0.95;
    } else {
      sceneRef.current.background = new THREE.Color("#14223d");
      sceneRef.current.fog = new THREE.Fog("#1b2c4c", 22, 60);
      sunLightRef.current.color.set("#8bb6ff");
      sunLightRef.current.intensity = 1.1;
      hemiLightRef.current.intensity = 0.52;
    }
  }, [goldenHour]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#79a9d8");
    scene.fog = new THREE.Fog("#9ec2e6", 24, 64);
    sceneRef.current = scene;

    const camera = new THREE.PerspectiveCamera(
      52,
      container.clientWidth / container.clientHeight,
      0.08,
      140
    );
    camera.position.copy(PRESET_VIEWS.overview.pos);
    cameraRef.current = camera;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    } catch {
      setErrorMsg("WebGL ist in diesem Browser nicht verfügbar.");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.copy(PRESET_VIEWS.overview.target);
    controls.minDistance = 0.45;
    controls.maxDistance = 18;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.minPolarAngle = 0.18;
    controlsRef.current = controls;

    // Lighting
    const hemi = new THREE.HemisphereLight("#cfe4ff", "#4f463b", 0.95);
    scene.add(hemi);
    hemiLightRef.current = hemi;

    const sun = new THREE.DirectionalLight("#ffecd1", 2.6);
    sun.position.set(-10, 14, 10);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 48;
    sun.shadow.camera.left = -22;
    sun.shadow.camera.right = 22;
    sun.shadow.camera.top = 18;
    sun.shadow.camera.bottom = -18;
    sun.shadow.bias = -0.0005;
    scene.add(sun);
    sunLightRef.current = sun;

    const deskGlow = new THREE.PointLight("#ffd699", 1.8, 5.5);
    deskGlow.position.set(-0.55, 1.15, -0.05);
    scene.add(deskGlow);

    const rim = new THREE.DirectionalLight("#95c8ff", 0.55);
    rim.position.set(8, 6, -10);
    scene.add(rim);

    // Load Blender-exported GLB scene
    const loader = new GLTFLoader();
    const glbUrl = withBasePath("/models/berlin_scene.glb");
    let mixer: THREE.AnimationMixer | null = null;
    const interactiveMeshes: THREE.Object3D[] = [];
    let laptopScreenMesh: THREE.Mesh | null = null;

    loader.load(
      glbUrl,
      (gltf) => {
        if (disposed) return;
        const root = gltf.scene;
        root.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = obj.name !== "Plaza_Base" && obj.name !== "Grunewald_Ground";
            obj.receiveShadow = true;
            if (obj.name.startsWith("Laptop") || obj.name.startsWith("Key_")) {
              interactiveMeshes.push(obj);
            }
            if (obj.name === "LaptopScreen") {
              laptopScreenMesh = obj;
              const tex = new THREE.CanvasTexture(createLaptopDesktopTexture());
              tex.colorSpace = THREE.SRGBColorSpace;
              obj.material = new THREE.MeshStandardMaterial({
                emissive: new THREE.Color("#ffffff"),
                emissiveIntensity: 0.72,
                emissiveMap: tex,
                map: tex,
                metalness: 0.1,
                roughness: 0.18,
              });
            }
          }
          if (obj.name === "CameraPos_Laptop") {
            obj.getWorldPosition(laptopPresetsRef.current.pos);
          }
          if (obj.name === "CameraTarget_Laptop") {
            obj.getWorldPosition(laptopPresetsRef.current.target);
          }
          if (obj.name === "CameraPos_Overview") {
            obj.getWorldPosition(PRESET_VIEWS.overview.pos);
          }
          if (obj.name === "CameraTarget_Overview") {
            obj.getWorldPosition(PRESET_VIEWS.overview.target);
          }
        });

        scene.add(root);
        camera.position.copy(PRESET_VIEWS.overview.pos);
        controls.target.copy(PRESET_VIEWS.overview.target);
        controls.update();

        if (gltf.animations && gltf.animations.length > 0) {
          mixer = new THREE.AnimationMixer(root);
          gltf.animations.forEach((clip) => {
            const action = mixer!.clipAction(clip);
            action.play();
          });
        }

        if (laptopScreenMesh) {
          interactiveMeshes.push(laptopScreenMesh);
        }

        setLoaded(true);
      },
      undefined,
      (err) => {
        if (disposed) return;
        console.error("Failed to load berlin_scene.glb", err);
        setErrorMsg("Die 3D-Szene konnte nicht geladen werden.");
      }
    );

    // Raycaster for clicking/hovering the dark-blue metallic laptop
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let pointerDownPos = { x: 0, y: 0 };

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (interactiveMeshes.length === 0) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      const hitLaptop = hits.length > 0;
      setHoveringLaptop(hitLaptop);
      renderer.domElement.style.cursor = hitLaptop ? "pointer" : "grab";
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerUp = (ev: PointerEvent) => {
      const dx = ev.clientX - pointerDownPos.x;
      const dy = ev.clientY - pointerDownPos.y;
      if (Math.hypot(dx, dy) > 8 || interactiveMeshes.length === 0) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(interactiveMeshes, false);
      if (hits.length > 0) {
        setActivePreset("laptop");
        animateCameraTo(
          laptopPresetsRef.current.pos,
          laptopPresetsRef.current.target,
          1050,
          () => onEnterLaptop()
        );
      }
    };

    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const onResize = () => {
      if (!container || disposed) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener("resize", onResize);

    const clock = new THREE.Clock();
    const animate = () => {
      if (disposed) return;
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      if (mixer) mixer.update(dt);

      const tr = transitionRef.current;
      if (tr.active) {
        const rawT = Math.min(1, (performance.now() - tr.start) / tr.duration);
        const eased = rawT < 0.5 ? 4 * rawT * rawT * rawT : 1 - Math.pow(-2 * rawT + 2, 3) / 2;
        camera.position.lerpVectors(tr.fromPos, tr.toPos, eased);
        controls.target.lerpVectors(tr.fromTarget, tr.toTarget, eased);
        if (rawT >= 1) {
          tr.active = false;
          const cb = tr.onDone;
          tr.onDone = undefined;
          cb?.();
        }
      }

      controls.update();
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      controls.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, [animateCameraTo, onEnterLaptop]);

  return (
    <>
      <div
        ref={mountRef}
        style={{
          inset: 0,
          opacity: isInsideLaptop ? 0 : 1,
          pointerEvents: isInsideLaptop ? "none" : "auto",
          position: "fixed",
          transition: "opacity 550ms ease",
          zIndex: 9000,
        }}
      />

      {!isInsideLaptop && (
        <div
          style={{
            bottom: 22,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            gap: 10,
            left: "50%",
            pointerEvents: "none",
            position: "fixed",
            transform: "translateX(-50%)",
            zIndex: 9010,
          }}
        >
          {hoveringLaptop && (
            <div
              style={{
                background: "rgba(9, 26, 56, 0.88)",
                border: "1px solid rgba(125, 195, 255, 0.65)",
                borderRadius: 999,
                color: "#eaf4ff",
                fontFamily: "system-ui, -apple-system, sans-serif",
                fontSize: 13,
                fontWeight: 600,
                padding: "7px 16px",
                boxShadow: "0 8px 28px rgba(0,0,0,0.35)",
              }}
            >
              Laptop öffnen · daedalOS starten
            </div>
          )}

          <div
            style={{
              backdropFilter: "blur(14px)",
              background: "rgba(12, 22, 42, 0.72)",
              border: "1px solid rgba(255, 255, 255, 0.2)",
              borderRadius: 999,
              display: "flex",
              flexWrap: "wrap",
              gap: 6,
              justifyContent: "center",
              padding: "6px 8px",
              pointerEvents: "auto",
              boxShadow: "0 12px 32px rgba(0,0,0,0.32)",
            }}
          >
            {(Object.keys(PRESET_VIEWS) as CameraPreset[]).map((key) => {
              const active = activePreset === key;
              return (
                <button
                  key={key}
                  onClick={() => handlePreset(key)}
                  style={{
                    background:
                      key === "laptop"
                        ? "linear-gradient(135deg, #1b56b8, #0f2f66)"
                        : active
                          ? "rgba(255, 255, 255, 0.24)"
                          : "transparent",
                    border:
                      key === "laptop"
                        ? "1px solid rgba(130, 196, 255, 0.75)"
                        : "1px solid transparent",
                    borderRadius: 999,
                    color: "#f4f8ff",
                    cursor: "pointer",
                    fontFamily: "system-ui, -apple-system, sans-serif",
                    fontSize: 12,
                    fontWeight: key === "laptop" ? 700 : 500,
                    padding: "7px 13px",
                  }}
                  type="button"
                >
                  {key === "laptop" ? "Laptop öffnen" : PRESET_VIEWS[key].label}
                </button>
              );
            })}
            <button
              onClick={() => setGoldenHour((v) => !v)}
              style={{
                background: "rgba(255,255,255,0.1)",
                border: "1px solid rgba(255,255,255,0.18)",
                borderRadius: 999,
                color: "#f4f8ff",
                cursor: "pointer",
                fontFamily: "system-ui, -apple-system, sans-serif",
                fontSize: 12,
                padding: "7px 11px",
              }}
              type="button"
            >
              {goldenHour ? "Nacht" : "Tag"}
            </button>
          </div>
        </div>
      )}

      {!isInsideLaptop && (
        <div
          style={{
            backdropFilter: "blur(12px)",
            background: "rgba(10, 18, 36, 0.62)",
            border: "1px solid rgba(255,255,255,0.18)",
            borderRadius: 14,
            color: "#f5f8ff",
            fontFamily: "system-ui, -apple-system, sans-serif",
            left: 18,
            padding: "10px 14px",
            pointerEvents: "none",
            position: "fixed",
            top: 16,
            zIndex: 9010,
          }}
        >
          <div style={{ fontSize: 14, fontWeight: 700, letterSpacing: 0.2 }}>
            Berliner Platz · Kirill 3D
          </div>
          <div style={{ fontSize: 11, opacity: 0.82, marginTop: 2 }}>
            {loaded
              ? "HU Berlin · Museumsinsel · Krumme Lanke · 90s Nachwende"
              : errorMsg || "Lade Blender-Szene..."}
          </div>
        </div>
      )}

      {!isInsideLaptop && errorMsg && (
        <button
          onClick={onEnterLaptop}
          style={{
            background: "#1b56b8",
            border: "1px solid rgba(255,255,255,0.35)",
            borderRadius: 10,
            color: "#fff",
            cursor: "pointer",
            fontFamily: "system-ui, sans-serif",
            fontSize: 14,
            fontWeight: 600,
            left: "50%",
            padding: "12px 22px",
            position: "fixed",
            top: "50%",
            transform: "translate(-50%, -50%)",
            zIndex: 9020,
          }}
          type="button"
        >
          Direkt zu daedalOS wechseln
        </button>
      )}

      {isInsideLaptop && (
        <button
          onClick={handleBackToSquare}
          style={{
            backdropFilter: "blur(10px)",
            background: "rgba(13, 37, 76, 0.82)",
            border: "1px solid rgba(135, 198, 255, 0.55)",
            borderRadius: 999,
            color: "#f0f7ff",
            cursor: "pointer",
            fontFamily: "system-ui, -apple-system, sans-serif",
            fontSize: 12,
            fontWeight: 600,
            padding: "7px 14px",
            position: "fixed",
            right: 14,
            top: 12,
            zIndex: 9500,
            boxShadow: "0 8px 24px rgba(0,0,0,0.3)",
          }}
          type="button"
        >
          ← Zurück zum Berliner Platz
        </button>
      )}
    </>
  );
};

export default BerlinScene;
