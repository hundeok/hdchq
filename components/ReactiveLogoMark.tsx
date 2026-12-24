"use client";

import { useEffect, useRef, useState } from "react";

interface ReactiveLogoMarkProps {
  accent?: string | null;
}

/**
 * Applies subtle 3D cursor-tracking perspective tilt & card-hover accent glow
 * directly to the `hdc company` wordmark itself (zero extra box, exact original position).
 */
export function ReactiveLogoMark({ accent }: ReactiveLogoMarkProps) {
  const wrapRef = useRef<HTMLButtonElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [popping, setPopping] = useState(false);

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
      const nx = Math.max(-1, Math.min(1, (e.clientX - cx) / (window.innerWidth * 0.5)));
      const ny = Math.max(-1, Math.min(1, (e.clientY - cy) / (window.innerHeight * 0.5)));
      targetRy = nx * 16;
      targetRx = -ny * 14;
    };

    const onLeave = () => {
      targetRx = 0;
      targetRy = 0;
    };

    const tick = () => {
      rafId = requestAnimationFrame(tick);
      curRx += (targetRx - curRx) * 0.14;
      curRy += (targetRy - curRy) * 0.14;
      if (imgRef.current) {
        imgRef.current.style.transform = `perspective(480px) rotateX(${curRx.toFixed(2)}deg) rotateY(${curRy.toFixed(2)}deg)`;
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
    setPopping(false);
    requestAnimationFrame(() => setPopping(true));
  };

  return (
    <button
      ref={wrapRef}
      type="button"
      className={`reactive-wordmark-btn ${popping ? "is-popping" : ""} ${accent ? "is-accent" : ""}`}
      onClick={handleClick}
      onAnimationEnd={() => setPopping(false)}
      aria-label="HDC Company"
      style={
        accent
          ? ({ ["--wm-accent" as string]: accent } as React.CSSProperties)
          : undefined
      }
    >
      <img
        ref={imgRef}
        src="/brand/wordmark-white.svg"
        alt="HDC Company"
        className="hud-wordmark reactive-wordmark-img"
      />
    </button>
  );
}
