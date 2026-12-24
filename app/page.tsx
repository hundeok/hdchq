"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getAppBySlug, type FlagshipApp } from "@/data/apps";
import { ORBITAL_CARDS, type OrbitalCardItem } from "@/data/cards";
import { OrbitalCanvas } from "@/components/OrbitalCanvas";
import { IndexListView } from "@/components/IndexListView";
import { StudioHud } from "@/components/StudioHud";
import { WhiteCaseSheet } from "@/components/WhiteCaseSheet";

export default function HomePage() {
  const router = useRouter();
  const [mode, setMode] = useState<"orbit" | "index">("orbit");
  const [activeCard, setActiveCard] = useState<OrbitalCardItem>(ORBITAL_CARDS[0]);
  const [hoveredCard, setHoveredCard] = useState<OrbitalCardItem | null>(null);
  const [selectedApp, setSelectedApp] = useState<FlagshipApp | null>(null);

  const handleSelectCard = (card: OrbitalCardItem) => {
    if (card.href) {
      router.push(card.href);
      return;
    }
    if (card.appSlug) {
      const app = getAppBySlug(card.appSlug);
      if (app) setSelectedApp(app);
    }
  };

  return (
    <div className="hq-stage">
      {/* Architectural 50px Grid + Soft Radial Vignette */}
      <div className="hq-grid-bg" aria-hidden="true" />
      <div className="hq-vignette" aria-hidden="true" />

      {/* 3D WebGL Orbital Gallery (auto-pauses when in index mode or sheet open) */}
      <div className={`hq-orbit-layer ${mode === "orbit" ? "visible" : "hidden"}`}>
        <OrbitalCanvas
          paused={mode !== "orbit" || selectedApp !== null}
          onActiveChange={setActiveCard}
          onHoverChange={setHoveredCard}
          onSelectCard={handleSelectCard}
        />
      </div>

      {/* Oversized Typographic Index List Mode */}
      {mode === "index" && <IndexListView onSelectCard={handleSelectCard} />}

      {/* Persistent Minimal Studio HUD + Spring White Drawer */}
      <StudioHud
        mode={mode}
        onModeChange={setMode}
        activeCard={activeCard}
        hoveredCard={hoveredCard}
        onSelectCard={handleSelectCard}
        onSelectApp={(app) => setSelectedApp(app)}
      />

      {/* Polar-Flip Pure White Case Study Sheet */}
      <WhiteCaseSheet
        app={selectedApp}
        onClose={() => setSelectedApp(null)}
        onSelectApp={(app) => setSelectedApp(app)}
      />
    </div>
  );
}
