"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { getAppBySlug } from "@/data/apps";
import { ORBITAL_CARDS, type OrbitalCardItem } from "@/data/cards";
import { PlatformBadges } from "./PlatformIcon";
import { useSite } from "./SiteProvider";

interface IndexListViewProps {
  onSelectCard: (card: OrbitalCardItem) => void;
}

export function IndexListView({ onSelectCard }: IndexListViewProps) {
  const { lang } = useSite();
  const [hovered, setHovered] = useState<OrbitalCardItem | null>(null);
  const previewRef = useRef<HTMLDivElement | null>(null);
  const targetRef = useRef({ x: 0, y: 0 });
  const currentRef = useRef({ x: 0, y: 0, rot: 0 });

  // 60fps spring-damped cursor follower with velocity-driven tilt (zero React state thrashing)
  useEffect(() => {
    let rafId = 0;
    const tick = () => {
      rafId = requestAnimationFrame(tick);
      const t = targetRef.current;
      const c = currentRef.current;
      const dx = t.x - c.x;
      const dy = t.y - c.y;
      c.x += dx * 0.16;
      c.y += dy * 0.16;
      const targetRot = Math.max(-7, Math.min(7, dx * 0.14));
      c.rot += (targetRot - c.rot) * 0.14;
      if (previewRef.current) {
        previewRef.current.style.transform = `translate3d(${c.x + 28}px, ${c.y - 108}px, 0) rotate(${c.rot.toFixed(2)}deg)`;
      }
    };
    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    targetRef.current.x = e.clientX;
    targetRef.current.y = e.clientY;
    if (currentRef.current.x === 0 && currentRef.current.y === 0) {
      currentRef.current.x = e.clientX;
      currentRef.current.y = e.clientY;
    }
  };

  return (
    <div className="index-view" onMouseMove={handleMouseMove}>
      <div className="index-list-inner">
        {ORBITAL_CARDS.map((card, idx) => {
          const isDimmed = hovered !== null && hovered.id !== card.id;
          const isActive = hovered?.id === card.id;
          const app = card.appSlug ? getAppBySlug(card.appSlug) : undefined;
          return (
            <button
              key={card.id}
              type="button"
              className={`index-row ${isDimmed ? "dimmed" : ""} ${isActive ? "is-hovered" : ""}`}
              style={{ animationDelay: `${idx * 26}ms` }}
              onMouseEnter={() => setHovered(card)}
              onMouseLeave={() => setHovered(null)}
              onClick={() => onSelectCard(card)}
            >
              <span className="index-row-num hdc-font">{card.index}</span>
              <span className="index-row-title">
                {lang === "ko" ? card.titleKo : card.titleEn}
              </span>
              <span className="index-row-meta mono">
                {app && <PlatformBadges platforms={app.platforms} size={14} variant="dark" />}
                <ArrowUpRight size={15} className="index-row-arrow" />
              </span>
            </button>
          );
        })}
      </div>

      <div
        ref={previewRef}
        className={`cursor-preview ${hovered ? "is-visible" : ""}`}
        aria-hidden="true"
      >
        {hovered && <img src={hovered.image} alt={hovered.titleEn} />}
      </div>
    </div>
  );
}
