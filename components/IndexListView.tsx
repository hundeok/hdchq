"use client";

import { useState } from "react";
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
  const [pos, setPos] = useState({ x: 0, y: 0 });

  return (
    <div
      className="index-view"
      onMouseMove={(e) => setPos({ x: e.clientX, y: e.clientY })}
    >
      <div className="index-list-inner">
        {ORBITAL_CARDS.map((card) => {
          const isDimmed = hovered !== null && hovered.id !== card.id;
          const app = card.appSlug ? getAppBySlug(card.appSlug) : undefined;
          return (
            <button
              key={card.id}
              type="button"
              className={`index-row ${isDimmed ? "dimmed" : ""}`}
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
                <ArrowUpRight size={16} />
              </span>
            </button>
          );
        })}
      </div>

      {hovered && (
        <div
          className="cursor-preview"
          style={{
            transform: `translate3d(${pos.x + 28}px, ${pos.y - 110}px, 0)`,
          }}
        >
          <img src={hovered.image} alt={hovered.titleEn} />
        </div>
      )}
    </div>
  );
}
