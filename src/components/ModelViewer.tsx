import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { DRACOLoader } from "three/examples/jsm/loaders/DRACOLoader.js";
import { MeshoptDecoder } from "three/examples/jsm/libs/meshopt_decoder.module.js";

/**
 * Shows a car's own 3D model (.glb / .gltf) on a plain turntable.
 * Any size or orientation of model is centred, scaled to fit and set on the floor.
 * Drag to turn it; it turns slowly on its own when left alone. If the file has its own
 * animation (for example a built-in spin), that plays instead of the turntable.
 */
export default function ModelViewer({ url, className = "", zoom = false, onTap, fallback = null }: {
  url: string;
  className?: string;
  /** Allow scroll / pinch zoom. Off where the viewer sits in a scrolling list. */
  zoom?: boolean;
  /** Called on a click or tap that wasn't a drag. */
  onTap?: () => void;
  fallback?: ReactNode;
}) {
  const hostRef = useRef<HTMLDivElement>(null);
  const tapRef = useRef(onTap);
  useEffect(() => { tapRef.current = onTap; }, [onTap]);
  const [status, setStatus] = useState<"loading" | "ready" | "failed">("loading");
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let alive = true;
    setStatus("loading");
    setProgress(0);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setStatus("failed");
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.touchAction = zoom ? "none" : "pan-y";
    renderer.domElement.style.display = "block";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    const key = new THREE.DirectionalLight(0xffffff, 1.4);
    key.position.set(4, 8, 5);
    scene.add(key, new THREE.AmbientLight(0xffffff, 0.2));

    const camera = new THREE.PerspectiveCamera(30, 1, 0.01, 1000);
    camera.position.set(3, 1.5, 3);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enablePan = false;
    controls.enableZoom = zoom;
    controls.enableDamping = true;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = Math.PI / 2 - 0.04; // never look from under the floor
    controls.autoRotateSpeed = 1.2;

    // Plain dark disc and a soft shadow; sized once the model is in.
    const disposables: { dispose: () => void }[] = [envTex, pmrem];
    const table = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1.01, 0.025, 96),
      new THREE.MeshStandardMaterial({ color: 0x141518, roughness: 0.85 }),
    );
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = shadowCanvas.height = 256;
    const g = shadowCanvas.getContext("2d")!;
    const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, "rgba(0,0,0,0.6)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const shadowTex = new THREE.CanvasTexture(shadowCanvas);
    const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false }));
    shadow.rotation.x = -Math.PI / 2;
    disposables.push(table.geometry, table.material, shadow.geometry, shadow.material, shadowTex);

    let mixer: THREE.AnimationMixer | null = null;
    let radius = 3; // the model's size, for fitting the camera

    const fit = () => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      // Far enough back that the whole model fits across the narrower side.
      const vFov = THREE.MathUtils.degToRad(camera.fov);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * camera.aspect);
      const dist = (radius * 1.15) / Math.sin(Math.min(vFov, hFov) / 2);
      camera.position.copy(camera.position.clone().sub(controls.target).setLength(dist).add(controls.target));
      camera.near = dist / 100;
      camera.far = dist * 10;
      controls.minDistance = dist * 0.45;
      controls.maxDistance = dist * 1.6;
      camera.updateProjectionMatrix();
    };

    const draco = new DRACOLoader().setDecoderPath("/draco/");
    const loader = new GLTFLoader().setDRACOLoader(draco).setMeshoptDecoder(MeshoptDecoder);
    disposables.push(draco);
    loader.load(
      url,
      (gltf) => {
        if (!alive) return;
        const model = gltf.scene;
        // Centre it, stand it on the floor, and size the turntable to it.
        const box = new THREE.Box3().setFromObject(model);
        const size = box.getSize(new THREE.Vector3());
        const centre = box.getCenter(new THREE.Vector3());
        model.position.set(-centre.x, -box.min.y, -centre.z);
        const pivot = new THREE.Group();
        pivot.add(model);
        scene.add(pivot);

        const footprint = Math.hypot(size.x, size.z) / 2;
        radius = Math.max(footprint, size.y) || 1;
        table.scale.set(footprint * 1.1, footprint, footprint * 1.1);
        table.position.y = -0.0125 * footprint;
        shadow.scale.set(size.x * 1.5 || 1, size.z * 1.5 || 1, 1);
        shadow.position.y = footprint * 0.001;
        scene.add(table, shadow);

        controls.target.set(0, size.y * 0.4, 0);
        camera.position.set(radius * 1.2, radius * 0.55, radius * 1.3).add(controls.target);
        fit();

        if (gltf.animations.length) {
          mixer = new THREE.AnimationMixer(model);
          gltf.animations.forEach((clip) => mixer!.clipAction(clip).play());
        } else if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
          controls.autoRotate = true;
        }
        model.traverse((o) => {
          const m = o as THREE.Mesh;
          if (m.isMesh) {
            disposables.push(m.geometry);
            (Array.isArray(m.material) ? m.material : [m.material]).forEach((mat) => disposables.push(mat));
          }
        });
        setStatus("ready");
      },
      (e) => { if (alive && e.total) setProgress(Math.round((e.loaded / e.total) * 100)); },
      () => { if (alive) setStatus("failed"); },
    );

    const ro = new ResizeObserver(fit);
    ro.observe(host);
    fit();

    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(host);

    // Pause the turntable while someone is turning it; a click without a drag is a "tap".
    let resume: ReturnType<typeof setTimeout> | undefined;
    let wasAuto = false;
    let down: { x: number; y: number } | null = null;
    controls.addEventListener("start", () => { wasAuto ||= controls.autoRotate; controls.autoRotate = false; clearTimeout(resume); });
    controls.addEventListener("end", () => { resume = setTimeout(() => { if (wasAuto) controls.autoRotate = true; }, 3000); });
    const onDown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY }; };
    const onUp = (e: PointerEvent) => {
      if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) tapRef.current?.();
      down = null;
    };
    renderer.domElement.addEventListener("pointerdown", onDown);
    renderer.domElement.addEventListener("pointerup", onUp);

    const clock = new THREE.Clock();
    let frame = 0;
    const loop = () => {
      frame = requestAnimationFrame(loop);
      const dt = clock.getDelta();
      if (!visible) return;
      mixer?.update(dt);
      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      clearTimeout(resume);
      ro.disconnect();
      io.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onDown);
      renderer.domElement.removeEventListener("pointerup", onUp);
      controls.dispose();
      mixer?.stopAllAction();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [url, zoom]);

  if (status === "failed" && fallback) return <>{fallback}</>;
  return (
    <div ref={hostRef} role="img" aria-label="3D model of the car. Drag to turn it."
      className={`relative cursor-grab active:cursor-grabbing ${className}`}>
      {status === "loading" && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-sm font-semibold text-muted">
          <span className="rounded-full bg-black/60 px-3 py-1.5 backdrop-blur">Loading 3D model… {progress ? `${progress}%` : ""}</span>
        </div>
      )}
      {status === "failed" && (
        <div className="absolute inset-0 grid place-items-center p-6 text-center text-sm text-muted">
          Couldn't load the 3D model. Check it's a .glb file.
        </div>
      )}
    </div>
  );
}
