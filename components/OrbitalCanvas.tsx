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
    float mask = 1.0 - smoothstep(-0.014, 0.014, d);
    if (mask < 0.01) discard;

    vec4 tex = texture2D(uMap, vUv);
    float edge = smoothstep(-0.055, 0.0, d) * 0.2;
    vec3 col = tex.rgb * (0.95 + uHover * 0.1) + vec3(edge * (0.4 + uHover * 0.55));
    gl_FragColor = vec4(col, mask * uOpacity);
  }
`;

// 14x1 segments: identical smooth horizontal curvature with 14x fewer triangles!
function createCurvedCardGeometry(width: number, height: number, curveRadius: number) {
  const geo = new THREE.PlaneGeometry(width, height, 14, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const angle = x / curveRadius;
    pos.setX(i, Math.sin(angle) * curveRadius);
    pos.setZ(i, (Math.cos(angle) - 1.0) * curveRadius);
  }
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

    let width = container.clientWidth || window.innerWidth;
    let height = container.clientHeight || window.innerHeight;
    let isMobile = width < 768;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(isMobile ? 46 : 40, width / height, 0.1, 60);
    camera.position.set(0, 0, isMobile ? 7.6 : 10.6);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isMobile,
      alpha: true,
      powerPreference: "high-performance",
      stencil: false,
      depth: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(renderer.domElement);

    const group = new THREE.Group();
    group.rotation.z = isMobile ? -0.05 : -0.1;
    group.rotation.x = isMobile ? 0.04 : 0.08;
    scene.add(group);

    const cardW = isMobile ? 2.18 : 2.68;
    const cardH = cardW * (800 / 1280);
    const orbitRadius = isMobile ? 2.15 : 4.6;
    const sharedGeo = createCurvedCardGeometry(cardW, cardH, orbitRadius * 1.2);

    const loader = new THREE.TextureLoader();
    const meshes: THREE.Mesh[] = [];
    const materials: THREE.ShaderMaterial[] = [];
    const textures: THREE.Texture[] = [];
    const hoverValues = ORBITAL_CARDS.map(() => 0);

    ORBITAL_CARDS.forEach((card, i) => {
      const tex = loader.load(card.image);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.minFilter = THREE.LinearFilter;
      tex.magFilter = THREE.LinearFilter;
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
          uRadius: { value: 0.14 },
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
    let pointerDirty = false;
    let lastRaycastAt = 0;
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
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      pointerDirty = true;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      mouseNdcX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      mouseNdcY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointer.set(mouseNdcX, mouseNdcY);
      pointerDirty = true;

      if (isDragging && !pausedRef.current) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragMoved += Math.abs(dx) + Math.abs(dy);
        // Mobile vertical spiral responds primarily to natural thumb vertical swipe
        scrollTarget += isMobile ? -dy * 0.0075 - dx * 0.003 : -(dx * 0.006 + dy * 0.0038);
        dragStartX = e.clientX;
        dragStartY = e.clientY;
      }
    };

    const onPointerUp = () => {
      if (!isDragging) return;
      isDragging = false;
      if (dragMoved < 10 && !pausedRef.current) {
        // Immediate raycast on tap/click so mobile taps always select accurately
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(meshes, false);
        if (hits.length > 0) {
          const idx = hits[0].object.userData.index as number;
          onSelectRef.current(ORBITAL_CARDS[idx]);
        }
      }
    };

    const onResize = () => {
      if (!container) return;
      width = container.clientWidth || window.innerWidth;
      height = container.clientHeight || window.innerHeight;
      isMobile = width < 768;
      camera.fov = isMobile ? 46 : 40;
      camera.aspect = width / height;
      camera.position.z = isMobile ? 7.6 : 10.6;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.25 : 1.5));
      renderer.setSize(width, height);
    };

    const dom = renderer.domElement;
    dom.addEventListener("wheel", onWheel, { passive: false });
    dom.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });

    let rafId = 0;
    let lastTime = performance.now();
    const total = ORBITAL_CARDS.length;
    const angleStep = (Math.PI * 2) / total;
    const spiralLoopHeight = 9.2;

    const animate = (now: number) => {
      rafId = requestAnimationFrame(animate);
      if (pausedRef.current || document.hidden) {
        lastTime = now;
        return;
      }

      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      // Gentle ambient motion when idle
      if (!isDragging && hoveredIndex === -1) {
        scrollTarget += dt * (isMobile ? 0.16 : 0.13);
      }

      scrollCurrent += (scrollTarget - scrollCurrent) * Math.min(1, dt * 7.5);

      // Subtle camera parallax (desktop only for extra smoothness on mobile)
      if (!isMobile) {
        camera.position.x += (mouseNdcX * 0.36 - camera.position.x) * Math.min(1, dt * 4.5);
        camera.position.y += (mouseNdcY * 0.24 - camera.position.y) * Math.min(1, dt * 4.5);
        camera.lookAt(0, 0, 0);
      }

      // Throttled raycasting: only run when pointer actually moved (<= ~16Hz) and not dragging
      if (!isMobile && !isDragging && pointerDirty && now - lastRaycastAt > 60) {
        lastRaycastAt = now;
        pointerDirty = false;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(meshes, false);
        hoveredIndex = hits.length > 0 ? (hits[0].object.userData.index as number) : -1;
        dom.style.cursor = hoveredIndex >= 0 ? "pointer" : "grab";
      } else if (isDragging) {
        hoveredIndex = -1;
        dom.style.cursor = "grabbing";
      }

      let frontIndex = 0;
      let bestScore = -Infinity;

      for (let i = 0; i < total; i++) {
        const mesh = meshes[i];
        const mat = materials[i];
        const targetHover = i === hoveredIndex ? 1 : 0;
        hoverValues[i] += (targetHover - hoverValues[i]) * Math.min(1, dt * 10);

        if (isMobile) {
          // Dedicated Mobile Vertical 3D Helix Spiral!
          const t = ((i / total + scrollCurrent * 0.12) % 1 + 1) % 1; // 0..1 continuous wrap
          const y = (0.5 - t) * spiralLoopHeight;
          const theta = (t - 0.5) * Math.PI * 2.4;
          const x = Math.sin(theta) * orbitRadius * 0.72;
          const z = Math.cos(theta) * orbitRadius * 0.85;

          mesh.position.set(x, y, z);
          mesh.rotation.y = theta * 0.72;
          mesh.rotation.x = (y / spiralLoopHeight) * 0.18;

          const centerFocus = 1 - Math.min(1, Math.abs(y) / (spiralLoopHeight * 0.5));
          const scale = 0.76 + centerFocus * 0.28;
          mesh.scale.setScalar(scale);

          mat.uniforms.uHover.value = centerFocus * 0.5;
          mat.uniforms.uOpacity.value = Math.max(0.12, Math.pow(centerFocus, 0.9));

          if (centerFocus > bestScore) {
            bestScore = centerFocus;
            frontIndex = i;
          }
        } else {
          // Desktop 3D Tilted Orbital Ribbon
          const theta = i * angleStep + scrollCurrent;
          const x = Math.sin(theta) * orbitRadius;
          const z = Math.cos(theta) * orbitRadius;
          const y = Math.sin(theta + 0.4) * 1.15;

          const pushOut = hoverValues[i] * 0.32;
          mesh.position.set(
            x + Math.sin(theta) * pushOut,
            y,
            z + Math.cos(theta) * pushOut
          );
          mesh.rotation.y = theta;
          mesh.rotation.x = 0;

          const depthNorm = (z + orbitRadius) / (2 * orbitRadius);
          const scale = 0.88 + depthNorm * 0.16 + hoverValues[i] * 0.06;
          mesh.scale.setScalar(scale);

          mat.uniforms.uHover.value = hoverValues[i];
          mat.uniforms.uOpacity.value = 0.28 + Math.pow(depthNorm, 1.35) * 0.72;

          if (z > bestScore) {
            bestScore = z;
            frontIndex = i;
          }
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
