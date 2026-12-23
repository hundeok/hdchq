"use client";

import { useEffect, useRef } from "react";
import * as THREE from "three";
import { ORBITAL_CARDS, type OrbitalCardItem } from "@/data/cards";

interface OrbitalCanvasProps {
  paused: boolean;
  onActiveChange: (card: OrbitalCardItem) => void;
  onSelectCard: (card: OrbitalCardItem) => void;
}

const VERTEX_SHADER = `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D uMap;
  uniform float uHover;
  uniform float uOpacity;
  uniform vec2 uSize;
  uniform float uRadius;
  varying vec2 vUv;

  float roundedBoxSDF(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  }

  void main() {
    vec2 centered = (vUv - 0.5) * uSize;
    float d = roundedBoxSDF(centered, uSize * 0.5, uRadius);
    float mask = 1.0 - smoothstep(-0.015, 0.015, d);
    if (mask < 0.01) discard;

    vec4 tex = texture2D(uMap, vUv);
    // Subtle hover luminosity & hairline edge sheen
    float edge = smoothstep(-0.06, 0.0, d) * 0.22;
    vec3 col = tex.rgb * (0.94 + uHover * 0.12) + vec3(edge * (0.45 + uHover * 0.55));
    gl_FragColor = vec4(col, mask * uOpacity);
  }
`;

function createCurvedCardGeometry(width: number, height: number, curveRadius: number) {
  const geo = new THREE.PlaneGeometry(width, height, 24, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const angle = x / curveRadius;
    const nx = Math.sin(angle) * curveRadius;
    const nz = (Math.cos(angle) - 1.0) * curveRadius;
    pos.setX(i, nx);
    pos.setZ(i, nz);
  }
  geo.computeVertexNormals();
  return geo;
}

export function OrbitalCanvas({
  paused,
  onActiveChange,
  onSelectCard,
}: OrbitalCanvasProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const pausedRef = useRef(paused);
  const onActiveRef = useRef(onActiveChange);
  const onSelectRef = useRef(onSelectCard);

  pausedRef.current = paused;
  onActiveRef.current = onActiveChange;
  onSelectRef.current = onSelectCard;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isMobile = width < 768;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 0, isMobile ? 12.6 : 10.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const group = new THREE.Group();
    // Signature diagonal architectural tilt (distinct from vertical corkscrew)
    group.rotation.z = isMobile ? -0.06 : -0.11;
    group.rotation.x = 0.08;
    scene.add(group);

    const cardW = isMobile ? 2.3 : 2.68;
    const cardH = cardW * (800 / 1280);
    const orbitRadius = isMobile ? 3.6 : 4.6;
    const verticalSpread = isMobile ? 1.05 : 1.15;
    const sharedGeo = createCurvedCardGeometry(cardW, cardH, orbitRadius * 1.15);

    const loader = new THREE.TextureLoader();
    const meshes: THREE.Mesh[] = [];
    const materials: THREE.ShaderMaterial[] = [];
    const textures: THREE.Texture[] = [];
    const hoverValues = ORBITAL_CARDS.map(() => 0);

    ORBITAL_CARDS.forEach((card, i) => {
      const tex = loader.load(card.image);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.generateMipmaps = false;
      textures.push(tex);

      const mat = new THREE.ShaderMaterial({
        vertexShader: VERTEX_SHADER,
        fragmentShader: FRAGMENT_SHADER,
        transparent: true,
        side: THREE.DoubleSide,
        depthWrite: true,
        uniforms: {
          uMap: { value: tex },
          uHover: { value: 0 },
          uOpacity: { value: 1 },
          uSize: { value: new THREE.Vector2(cardW, cardH) },
          uRadius: { value: 0.15 },
        },
      });
      materials.push(mat);

      const mesh = new THREE.Mesh(sharedGeo, mat);
      mesh.userData = { index: i, card };
      group.add(mesh);
      meshes.push(mesh);
    });

    // Interaction state
    let scrollTarget = 0;
    let scrollCurrent = 0;
    let isDragging = false;
    let dragStartX = 0;
    let dragStartY = 0;
    let dragMoved = 0;
    let mouseNdcX = 0;
    let mouseNdcY = 0;
    let hoveredIndex = -1;
    let lastActiveIndex = -1;

    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2(-99, -99);

    const onWheel = (e: WheelEvent) => {
      if (pausedRef.current) return;
      e.preventDefault();
      const delta = Math.abs(e.deltaY) >= Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      scrollTarget += delta * 0.0022;
    };

    const onPointerDown = (e: PointerEvent) => {
      if (pausedRef.current) return;
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
      dragMoved = 0;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouseNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseNdcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointer.set(mouseNdcX, mouseNdcY);

      if (isDragging && !pausedRef.current) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragMoved += Math.abs(dx) + Math.abs(dy);
        scrollTarget -= (dx * 0.0065 + dy * 0.004);
        dragStartX = e.clientX;
        dragStartY = e.clientY;
      }
    };

    const onPointerUp = () => {
      if (!isDragging) return;
      isDragging = false;
      if (dragMoved < 10 && hoveredIndex >= 0 && !pausedRef.current) {
        onSelectRef.current(ORBITAL_CARDS[hoveredIndex]);
      }
    };

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.position.z = w < 768 ? 12.6 : 10.6;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };

    const dom = renderer.domElement;
    dom.addEventListener("wheel", onWheel, { passive: false });
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove);
    window.addEventListener("pointerup", onPointerUp);
    window.addEventListener("resize", onResize);

    let rafId = 0;
    let lastTime = performance.now();
    const total = ORBITAL_CARDS.length;
    const angleStep = (Math.PI * 2) / total;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (pausedRef.current || document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Gentle ambient orbit when idle
      if (!isDragging && hoveredIndex === -1) {
        scrollTarget += dt * 0.14;
      }

      scrollCurrent += (scrollTarget - scrollCurrent) * Math.min(1, dt * 6.5);

      // Smooth camera parallax
      camera.position.x += (mouseNdcX * 0.42 - camera.position.x) * Math.min(1, dt * 4.0);
      camera.position.y += (mouseNdcY * 0.28 - camera.position.y) * Math.min(1, dt * 4.0);
      camera.lookAt(0, 0, 0);

      // Raycast hover
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(meshes, false);
      hoveredIndex = hits.length > 0 ? (hits[0].object.userData.index as number) : -1;
      dom.style.cursor = hoveredIndex >= 0 ? "pointer" : isDragging ? "grabbing" : "grab";

      let frontIndex = 0;
      let maxZ = -Infinity;

      for (let i = 0; i < total; i++) {
        const theta = i * angleStep + scrollCurrent;
        const x = Math.sin(theta) * orbitRadius;
        const z = Math.cos(theta) * orbitRadius;
        // Smooth wave-helix vertical offset (keeps cards balanced without clipping offscreen)
        const y = Math.sin(theta * 1.0 + 0.4) * verticalSpread;

        const targetHover = i === hoveredIndex ? 1 : 0;
        hoverValues[i] += (targetHover - hoverValues[i]) * Math.min(1, dt * 10);

        const pushOut = hoverValues[i] * 0.35;
        const mesh = meshes[i];
        mesh.position.set(
          x + Math.sin(theta) * pushOut,
          y,
          z + Math.cos(theta) * pushOut
        );
        mesh.rotation.y = theta;

        const depthNorm = (z + orbitRadius) / (2 * orbitRadius); // 0 back -> 1 front
        const scale = 0.88 + depthNorm * 0.16 + hoverValues[i] * 0.06;
        mesh.scale.setScalar(scale);

        const mat = materials[i];
        mat.uniforms.uHover.value = hoverValues[i];
        mat.uniforms.uOpacity.value = 0.28 + Math.pow(depthNorm, 1.35) * 0.72;

        if (z > maxZ) {
          maxZ = z;
          frontIndex = i;
        }
      }

      const activeIdx = hoveredIndex >= 0 ? hoveredIndex : frontIndex;
      if (activeIdx !== lastActiveIndex) {
        lastActiveIndex = activeIdx;
        onActiveRef.current(ORBITAL_CARDS[activeIdx]);
      }

      renderer.render(scene, camera);
    };

    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      dom.removeEventListener("wheel", onWheel);
      dom.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("resize", onResize);
      sharedGeo.dispose();
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  return <div ref={mountRef} className="orbital-canvas-wrap" />;
}
