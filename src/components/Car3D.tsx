import { useEffect, useRef, useState, type ReactNode } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

/**
 * A generic, illustrative 3D sports car on a simple turntable, painted in the
 * given colour. Drag to spin; it turns slowly on its own when left alone.
 * Not a model of any real make: pages using it say so.
 */
export default function Car3D({ paint, className = "", fallback = null }: { paint: string; className?: string; fallback?: ReactNode }) {
  const hostRef = useRef<HTMLDivElement>(null);
  const paintRef = useRef<THREE.MeshPhysicalMaterial | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.domElement.style.touchAction = "pan-y";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
    camera.position.set(6.2, 2.4, 6.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.55, 0);
    controls.enablePan = false;
    controls.enableZoom = false;
    controls.enableDamping = true;
    controls.minPolarAngle = 0.9;
    controls.maxPolarAngle = 1.42;
    controls.autoRotate = true;
    controls.autoRotateSpeed = 1.4;

    const key = new THREE.DirectionalLight(0xffffff, 1.6);
    key.position.set(4, 8, 5);
    scene.add(key, new THREE.AmbientLight(0xffffff, 0.15));

    const disposables: { dispose: () => void }[] = [envTex, pmrem];
    const track = <T extends { dispose: () => void }>(x: T) => { disposables.push(x); return x; };

    // ---------- Turntable + soft contact shadow ----------
    const table = new THREE.Mesh(
      track(new THREE.CylinderGeometry(3.1, 3.15, 0.08, 96)),
      track(new THREE.MeshStandardMaterial({ color: 0x141518, metalness: 0, roughness: 0.85 })),
    );
    table.position.y = -0.04;
    scene.add(table);

    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = shadowCanvas.height = 256;
    const g = shadowCanvas.getContext("2d")!;
    const grad = g.createRadialGradient(128, 128, 10, 128, 128, 128);
    grad.addColorStop(0, "rgba(0,0,0,0.85)");
    grad.addColorStop(0.55, "rgba(0,0,0,0.45)");
    grad.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grad;
    g.fillRect(0, 0, 256, 256);
    const shadow = new THREE.Mesh(
      track(new THREE.PlaneGeometry(5.6, 2.9)),
      track(new THREE.MeshBasicMaterial({ map: track(new THREE.CanvasTexture(shadowCanvas)), transparent: true, depthWrite: false })),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.002;
    scene.add(shadow);

    // ---------- The car ----------
    const car = new THREE.Group();
    scene.add(car);

    const paintMat = track(new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(paint), metalness: 0.55, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.06,
    }));
    paintRef.current = paintMat;
    const glassMat = track(new THREE.MeshPhysicalMaterial({ color: 0x0a0d12, metalness: 0.4, roughness: 0.06, clearcoat: 1 }));
    const trimMat = track(new THREE.MeshStandardMaterial({ color: 0x0c0d10, metalness: 0.2, roughness: 0.7 }));
    const tyreMat = track(new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.9 }));
    const rimMat = track(new THREE.MeshStandardMaterial({ color: 0xb9bec7, metalness: 1, roughness: 0.25 }));
    const headMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xeaf2ff, emissiveIntensity: 2 }));
    const tailMat = track(new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1a1a, emissiveIntensity: 2.2 }));

    const HALF_W = 0.82;   // half the body's width before bevel
    const BEVEL = 0.13;
    const WHEEL_R = 0.34;
    const FRONT_X = 1.38, REAR_X = -1.32;

    // Side profile of the lower body (x = length, y = height), with wheel arches.
    const body = new THREE.Shape();
    const archR = WHEEL_R + 0.07, archY = WHEEL_R - 0.02;
    body.moveTo(-2.2, 0.42);
    body.quadraticCurveTo(-2.2, 0.22, -2.0, 0.21);
    body.lineTo(REAR_X - archR, 0.21);
    body.lineTo(REAR_X - archR, archY);
    body.absarc(REAR_X, archY, archR, Math.PI, 0, true);
    body.lineTo(REAR_X + archR, 0.21);
    body.lineTo(FRONT_X - archR, 0.21);
    body.lineTo(FRONT_X - archR, archY);
    body.absarc(FRONT_X, archY, archR, Math.PI, 0, true);
    body.lineTo(FRONT_X + archR, 0.21);
    body.lineTo(2.05, 0.22);
    body.quadraticCurveTo(2.3, 0.26, 2.3, 0.44);
    body.quadraticCurveTo(2.26, 0.6, 1.95, 0.66);
    body.quadraticCurveTo(1.3, 0.78, 0.72, 0.84);
    body.lineTo(-1.5, 0.88);
    body.quadraticCurveTo(-2.12, 0.88, -2.22, 0.74);
    body.lineTo(-2.2, 0.42);
    const bodyGeo = track(new THREE.ExtrudeGeometry(body, {
      depth: HALF_W * 2, bevelEnabled: true, bevelThickness: BEVEL, bevelSize: 0.1, bevelSegments: 8, curveSegments: 32,
    }));
    bodyGeo.translate(0, 0, -HALF_W);
    car.add(new THREE.Mesh(bodyGeo, paintMat));

    // Glass canopy, narrower than the body so the sides tuck in.
    const cabin = new THREE.Shape();
    cabin.moveTo(0.9, 0.8);
    cabin.quadraticCurveTo(0.35, 1.16, -0.15, 1.24);
    cabin.quadraticCurveTo(-0.7, 1.3, -1.1, 1.18);
    cabin.quadraticCurveTo(-1.6, 1.02, -1.95, 0.84);
    cabin.lineTo(0.9, 0.8);
    const cabinW = 0.56;
    const cabinGeo = track(new THREE.ExtrudeGeometry(cabin, {
      depth: cabinW * 2, bevelEnabled: true, bevelThickness: 0.16, bevelSize: 0.08, bevelSegments: 8, curveSegments: 32,
    }));
    cabinGeo.translate(0, 0, -cabinW);
    car.add(new THREE.Mesh(cabinGeo, glassMat));

    // Painted roof strip over the canopy.
    const roof = new THREE.Shape();
    roof.moveTo(0.2, 1.17);
    roof.quadraticCurveTo(-0.15, 1.25, -0.6, 1.27);
    roof.quadraticCurveTo(-0.95, 1.25, -1.15, 1.18);
    roof.lineTo(-1.1, 1.14);
    roof.quadraticCurveTo(-0.6, 1.22, 0.15, 1.13);
    const roofW = 0.5;
    const roofGeo = track(new THREE.ExtrudeGeometry(roof, { depth: roofW * 2, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.04, bevelSegments: 6, curveSegments: 24 }));
    roofGeo.translate(0, 0.03, -roofW);
    car.add(new THREE.Mesh(roofGeo, paintMat));

    // Lights, grille and side sill.
    for (const z of [-0.58, 0.58]) {
      const head = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.05, 0.42)), headMat);
      head.position.set(2.27, 0.53, z);
      head.rotation.z = -0.5;
      car.add(head);
    }
    const tail = new THREE.Mesh(track(new THREE.BoxGeometry(0.05, 0.06, HALF_W * 2 + 0.1)), tailMat);
    tail.position.set(-2.33, 0.68, 0);
    car.add(tail);
    const grille = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.1, 1.0)), trimMat);
    grille.position.set(2.39, 0.33, 0);
    car.add(grille);
    for (const z of [-(HALF_W + BEVEL), HALF_W + BEVEL]) {
      const sill = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.06, 0.03)), trimMat);
      sill.position.set(0.03, 0.24, z);
      car.add(sill);
    }

    // Wheels: tyre + 5-spoke rim.
    const tyreGeo = track(new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.27, 48));
    tyreGeo.rotateX(Math.PI / 2);
    const rimGeo = track(new THREE.CylinderGeometry(WHEEL_R * 0.72, WHEEL_R * 0.72, 0.02, 40));
    rimGeo.rotateX(Math.PI / 2);
    const hubGeo = track(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 20));
    hubGeo.rotateX(Math.PI / 2);
    const spokeGeo = track(new THREE.BoxGeometry(0.05, WHEEL_R * 0.7, 0.03));
    const dishMat = track(new THREE.MeshStandardMaterial({ color: 0x1b1d22, metalness: 0.6, roughness: 0.4 }));
    for (const x of [FRONT_X, REAR_X]) {
      for (const side of [-1, 1]) {
        const w = new THREE.Group();
        w.position.set(x, WHEEL_R, side * (HALF_W + BEVEL - 0.135));
        w.add(new THREE.Mesh(tyreGeo, tyreMat));
        const face = new THREE.Group();
        face.position.z = side * 0.136;
        face.add(new THREE.Mesh(rimGeo, dishMat));
        face.add(new THREE.Mesh(hubGeo, rimMat));
        for (let i = 0; i < 5; i++) {
          const s = new THREE.Mesh(spokeGeo, rimMat);
          s.rotation.z = (i / 5) * Math.PI * 2;
          s.position.set(Math.sin(-s.rotation.z) * WHEEL_R * 0.36, Math.cos(s.rotation.z) * WHEEL_R * 0.36, side * 0.012);
          face.add(s);
        }
        w.add(face);
        car.add(w);
      }
    }

    // ---------- Sizing, visibility, render loop ----------
    const resize = () => {
      const { clientWidth: w, clientHeight: h } = host;
      if (!w || !h) return;
      renderer.setSize(w, h, false);
      renderer.domElement.style.width = "100%";
      renderer.domElement.style.height = "100%";
      camera.aspect = w / h;
      // Pull back on narrow screens so the whole car fits.
      const dist = w / h < 1.2 ? 11.5 : 9.2;
      camera.position.setLength(dist);
      camera.updateProjectionMatrix();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(host);
    resize();

    let visible = true;
    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; });
    io.observe(host);

    let resumeTimer: ReturnType<typeof setTimeout> | undefined;
    controls.addEventListener("start", () => { controls.autoRotate = false; clearTimeout(resumeTimer); });
    controls.addEventListener("end", () => { resumeTimer = setTimeout(() => { controls.autoRotate = true; }, 2500); });
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) controls.autoRotate = false;

    let frame = 0;
    const loop = () => {
      frame = requestAnimationFrame(loop);
      if (!visible) return;
      controls.update();
      renderer.render(scene, camera);
    };
    loop();

    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(resumeTimer);
      ro.disconnect();
      io.disconnect();
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      renderer.domElement.remove();
      paintRef.current = null;
    };
  }, []);

  // Repaint without rebuilding the scene.
  useEffect(() => { paintRef.current?.color.set(paint); }, [paint]);

  if (failed) return <>{fallback}</>;
  return <div ref={hostRef} className={`relative cursor-grab active:cursor-grabbing ${className}`} aria-label="3D car preview. Drag to rotate." role="img" />;
}
