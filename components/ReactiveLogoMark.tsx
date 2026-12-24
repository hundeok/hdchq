"use client";

import { useEffect, useRef, useState } from "react";

interface ReactiveLogoMarkProps {
  accent?: string | null;
}

/**
 * 3D Reactive HDC Company `h` emblem.
 * Tracks cursor in 3D perspective with specular sheen, inner glyph depth parallax,
 * accent rim glow on card hover, and a 360° coin spin on click.
 * Zero React re-renders during pointer movement (pure rAF DOM transform).
 */
export function ReactiveLogoMark({ accent }: ReactiveLogoMarkProps) {
  const wrapRef = useRef<HTMLButtonElement | null>(null);
  const bodyRef = useRef<HTMLSpanElement | null>(null);
  const glyphRef = useRef<SVGSVGElement | null>(null);
  const glareRef = useRef<HTMLSpanElement | null>(null);
  const [spinning, setSpinning] = useState(false);

  useEffect(() => {
    let targetRx = 0;
    let targetRy = 0;
    let curRx = 0;
    let curRy = 0;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      const el = wrapRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const cx = rect.left + rect.width * 0.5;
      const cy = rect.top + rect.height * 0.5;
      // Normalized vector from emblem to cursor (softly clamped across full viewport)
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.45)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.45)));
      targetRy = nx * 24;
      targetRx = -ny * 24;
    };

    const onLeave = () => {
      targetRx = 0;
      targetRy = 0;
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      curRx += (targetRx - curRx) * 0.14;
      curRy += (targetRy - curRy) * 0.14;

      if (bodyRef.current) {
        bodyRef.current.style.transform = `perspective(360px) rotateX(${curRx.toFixed(2)}deg) rotateY(${curRy.toFixed(2)}deg)`;
      }
      if (glyphRef.current) {
        const gx = (curRy / 24) * 3.2;
        const gy = (-curRx / 24) * 3.2;
        glyphRef.current.style.transform = `translate3d(${gx.toFixed(2)}px, ${gy.toFixed(2)}px, 6px)`;
      }
      if (glareRef.current) {
        const px = 50 + (curRy / 24) * 38;
        const py = 50 - (curRx / 24) * 38;
        glareRef.current.style.background = `radial-gradient(circle at ${px.toFixed(1)}% ${py.toFixed(1)}%, rgba(255,255,255,0.42), rgba(255,255,255,0) 64%)`;
      }
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerleave", onLeave, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  const handleClick = () => {
    setSpinning(false);
    requestAnimationFrame(() => setSpinning(true));
  };

  return (
    <button
      ref={wrapRef}
      type="button"
      className={`reactive-h-btn ${spinning ? "is-spinning" : ""} ${accent ? "is-accent" : ""}`}
      onClick={handleClick}
      onAnimationEnd={() => setSpinning(false)}
      aria-label="HDC Company Emblem"
      style={
        accent
          ? ({ ["--h-accent" as string]: accent } as React.CSSProperties)
          : undefined
      }
    >
      <span ref={bodyRef} className="reactive-h-body">
        <span ref={glareRef} className="reactive-h-glare" aria-hidden="true" />
        <svg
          ref={glyphRef}
          viewBox="106 257 180 180"
          className="reactive-h-glyph"
          aria-hidden="true"
        >
          <path
            d="M 195.90,361.87 L 220.54,408.60 L 234.34,408.60 L 195.94,335.77 L 170.30,384.09 L 170.30,286.60 L 158.10,286.60 L 158.10,408.60 L 164.20,408.60 L 171.11,408.60 Z"
            fill="currentColor"
            fillRule="evenodd"
          />
        </svg>
      </span>
    </button>
  );
}
