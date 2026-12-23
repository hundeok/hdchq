import type { FlagshipApp } from "./apps";

export interface OrbitalCardItem {
  id: string;
  index: string;
  titleKo: string;
  titleEn: string;
  categoryKo: string;
  categoryEn: string;
  image: string;
  icon?: string;
  accent: string;
  status: "live" | "beta" | "studio";
  appSlug?: FlagshipApp["slug"];
  href?: string;
}

export const ORBITAL_CARDS: OrbitalCardItem[] = [
  {
    id: "arxiv",
    index: "01",
    titleKo: "ArXiv Research Desk",
    titleEn: "ArXiv Research Desk",
    categoryKo: "AI 연구 아카이브 · iOS v1.1 LIVE",
    categoryEn: "AI Research Archive · iOS v1.1 LIVE",
    image: "/cards/01_arxiv.jpg",
    icon: "/apps/arxiv/icon-sm.png",
    accent: "#F5C428",
    status: "live",
    appSlug: "arxiv",
  },
  {
    id: "feedx",
    index: "02",
    titleKo: "FeedX",
    titleEn: "FeedX",
    categoryKo: "96개 소스 실시간 마켓 타임라인 · LIVE",
    categoryEn: "96-Source Real-Time Market Timeline · LIVE",
    image: "/cards/02_feedx.jpg",
    icon: "/apps/feedx/icon-sm.png",
    accent: "#1D9BF0",
    status: "live",
    appSlug: "feedx",
  },
  {
    id: "feedx-signals",
    index: "03",
    titleKo: "FeedX Signals",
    titleEn: "FeedX Signals",
    categoryKo: "30일 내러티브 메모리 · Decision Board",
    categoryEn: "30-Day Narrative Memory · Decision Board",
    image: "/cards/03_feedx_signals.jpg",
    icon: "/apps/feedx/icon-sm.png",
    accent: "#00E676",
    status: "live",
    appSlug: "feedx",
  },
  {
    id: "zoomair",
    index: "04",
    titleKo: "숨줌 (Zoom Air)",
    titleEn: "Zoom Air",
    categoryKo: "공기질 & 리퀴드 글라스 · iOS v1.1 LIVE",
    categoryEn: "Air Quality & Liquid Glass · iOS v1.1 LIVE",
    image: "/cards/04_zoomair.jpg",
    icon: "/apps/zoomair/icon-sm.png",
    accent: "#18C9A4",
    status: "live",
    appSlug: "zoomair",
  },
  {
    id: "zoomair-dex",
    index: "05",
    titleKo: "Air-Dex 180",
    titleEn: "Air-Dex 180",
    categoryKo: "180종 숨줌이 도감 & 자석 무드 오브",
    categoryEn: "180 Collectible Moods & Magnetic Orb",
    image: "/cards/05_zoomair_dex.jpg",
    icon: "/apps/zoomair/icon-sm.png",
    accent: "#5EEAD4",
    status: "live",
    appSlug: "zoomair",
  },
  {
    id: "heureka",
    index: "06",
    titleKo: "HEUREKA: Idea Sky",
    titleEn: "HEUREKA: Idea Sky",
    categoryKo: "120Hz 아이디어 구름 충돌 게임 · BETA",
    categoryEn: "120Hz Idea Cloud Game · TestFlight Beta",
    image: "/cards/06_heureka.jpg",
    icon: "/apps/heureka/icon-sm.png",
    accent: "#60C3E8",
    status: "beta",
    appSlug: "heureka",
  },
  {
    id: "heureka-map",
    index: "07",
    titleKo: "Constellation & Forge",
    titleEn: "Constellation & Forge",
    categoryKo: "별자리 맵 & 실행 스펙 생성기",
    categoryEn: "Star Map & Actionable Build Specs",
    image: "/cards/07_heureka_map.jpg",
    icon: "/apps/heureka/icon-sm.png",
    accent: "#A78BFA",
    status: "beta",
    appSlug: "heureka",
  },
  {
    id: "typeface",
    index: "08",
    titleKo: "HDC Typeface & Press",
    titleEn: "HDC Typeface & Press",
    categoryKo: "자체 수학 기하 서체 · 프레스킷",
    categoryEn: "Bespoke Geometric Typeface & Press Kit",
    image: "/cards/08_typeface.jpg",
    accent: "#F5F7FA",
    status: "studio",
    href: "/press",
  },
];
