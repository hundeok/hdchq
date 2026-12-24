import storeStatus from "./store-status.json";

export type PlatformKey = "web" | "ios" | "macos" | "android";
export type PlatformStatus = "live" | "in_review" | "beta" | "coming_soon";

type SyncedPlatform = {
  status?: string;
  version?: string | null;
  build?: string | null;
  url?: string | null;
  noteKo?: string | null;
  noteEn?: string | null;
};

type SyncedAppEntry = {
  platforms?: Partial<Record<"ios" | "macos" | "android", SyncedPlatform>>;
};

const SYNCED_APPS = (storeStatus as { apps: Record<string, SyncedAppEntry> }).apps;

function hydratePlatforms(slug: string, base: PlatformLink[]): PlatformLink[] {
  const synced = SYNCED_APPS[slug]?.platforms;
  if (!synced) return base;

  return base.map((p) => {
    if (p.key === "web") return p;
    const live = synced[p.key];
    if (!live) return p;

    const status: PlatformStatus =
      live.status === "live" ||
      live.status === "in_review" ||
      live.status === "beta"
        ? live.status
        : "coming_soon";

    let label = p.label;
    if (p.key === "ios" && status === "live" && live.version) {
      label = `iOS / iPadOS v${live.version}`;
    } else if (p.key === "macos" && status === "live" && live.version) {
      label = `macOS v${live.version}`;
    } else if (p.key === "ios" && status === "beta" && live.build) {
      label = `TestFlight Beta #${live.build}`;
    }

    const noteKo =
      status === "live"
        ? undefined
        : status === "in_review"
          ? p.key === "macos"
            ? "Mac App Store 심사 중"
            : p.key === "ios"
              ? "App Store 심사 중"
              : "Google Play 심사 중"
          : live.noteKo || p.noteKo;

    const noteEn =
      status === "live"
        ? undefined
        : status === "in_review"
          ? p.key === "macos"
            ? "In Mac App Store Review"
            : p.key === "ios"
              ? "In App Store Review"
              : "In Google Play Review"
          : live.noteEn || p.noteEn;

    return {
      ...p,
      label,
      status,
      url: status === "live" && live.url ? live.url : p.key === "ios" && status === "beta" ? p.url : undefined,
      noteKo,
      noteEn,
    };
  });
}

export interface PlatformLink {
  key: PlatformKey;
  label: string;
  status: PlatformStatus;
  url?: string;
  noteKo?: string;
  noteEn?: string;
}

export interface FlagshipApp {
  slug: "arxiv" | "feedx" | "zoomair" | "heureka";
  index: string;
  nameKo: string;
  nameEn: string;
  displayKey: string;
  categoryKo: string;
  categoryEn: string;
  taglineKo: string;
  taglineEn: string;
  summaryKo: string;
  summaryEn: string;
  accent: string;
  accentSoft: string;
  icon: string;
  shots: string[];
  shotAspect: "landscape" | "portrait";
  primaryUrl: string;
  primaryCtaKo: string;
  primaryCtaEn: string;
  statValue: string;
  statLabelKo: string;
  statLabelEn: string;
  highlightsKo: string[];
  highlightsEn: string[];
  platforms: PlatformLink[];
  pressBlurbKo: string;
  pressBlurbEn: string;
}

export interface ArchiveProject {
  name: string;
  year: string;
  categoryKo: string;
  categoryEn: string;
  descriptionKo: string;
  descriptionEn: string;
  url: string;
  badge: string;
}

export const STUDIO = {
  legalName: "HDC Company",
  hqDomain: "hdchq.com",
  hqUrl: "https://hdchq.com",
  emailHello: "hello@hdchq.com",
  emailSupport: "support@hdchq.com",
  emailPress: "press@hdchq.com",
  emailMaster: "hdcho@hdchq.com",
  githubUrl: "https://github.com/hundeok",
  sloganEn: "Crafted for the curious.",
  sloganKo: "호기심 있는 사람들을 위한 독립 소프트웨어.",
} as const;

export const STORE_SYNCED_AT = storeStatus.syncedAt;

const BASE_FLAGSHIP_APPS: FlagshipApp[] = [
  {
    slug: "arxiv",
    index: "01",
    nameKo: "ArXiv Research Desk",
    nameEn: "ArXiv Research Desk",
    displayKey: "arxiv desk",
    categoryKo: "AI 연구 아카이브 · 리서치 랩",
    categoryEn: "AI Research Archive & Lab",
    taglineKo: "매일 쏟아지는 최신 AI 논문을 3분 브리핑과 리서치 랩으로.",
    taglineEn: "Latest AI papers decoded into 3-minute briefings and a living research lab.",
    summaryKo:
      "6시간마다 최신 AI 논문을 자동 수집·해설하는 한국어 리서치 허브입니다. 3분 모닝 브리핑, 엔지니어·PM·연구자 직군별 렌즈, 라디오급 음성 브리핑, 그리고 4-in-1 리서치 랩(GitHub 코드 · 연구소 트래커 · 개념 도감 · 논문 대조 분석)을 웹과 iOS/Android에서 제공합니다.",
    summaryEn:
      "An automated AI research archive decoding new papers every 6 hours into structured briefings, role-based lenses (Engineer / PM / Researcher), audio briefings, and a 4-in-1 Research Lab across Web, iOS, and Android.",
    accent: "#F5C428",
    accentSoft: "rgba(245, 196, 40, 0.14)",
    icon: "/apps/arxiv/icon.png",
    shots: ["/apps/arxiv/shot-1.png"],
    shotAspect: "portrait",
    primaryUrl: "https://apps.apple.com/kr/app/arxiv-desk/id6843999290",
    primaryCtaKo: "App Store v1.1 열기",
    primaryCtaEn: "Open App Store v1.1",
    statValue: "1878",
    statLabelKo: "자동 해설 AI 논문 아카이브",
    statLabelEn: "Auto-decoded AI papers",
    highlightsKo: [
      "3분 AI 모닝 브리핑 & 라디오급 음성 낭독 브리핑",
      "엔지니어 · PM · 연구자 직군별 관점 렌즈 전환",
      "GitHub 코드 253편 · AI 개념 도감 · 주간/대조 분석 특집호",
    ],
    highlightsEn: [
      "3-minute Morning Briefing & clean radio-style audio narration",
      "Role-specific perspective lenses for Engineers, PMs & Researchers",
      "253 GitHub code links, AI concept glossary & weekly cross-checks",
    ],
    platforms: [
      {
        key: "ios",
        label: "iOS / iPadOS v1.1",
        status: "live",
        url: "https://apps.apple.com/kr/app/arxiv-desk/id6843999290",
      },
      {
        key: "web",
        label: "Web v1.1",
        status: "live",
        url: "https://arxiv-ai-blog.vercel.app",
      },
      {
        key: "android",
        label: "Android",
        status: "beta",
        noteKo: "비공개 테스트 활성",
        noteEn: "Closed Beta Active",
      },
    ],
    pressBlurbKo:
      "ArXiv Research Desk는 HDC Company가 제작한 한국어 AI 연구 해설 아카이브입니다. 1,878편 이상의 최신 논문을 6시간 주기로 자동 분석하며, 3분 모닝 브리핑·음성 브리핑·직군별 렌즈·4-in-1 리서치 랩을 웹과 모바일 앱으로 제공합니다.",
    pressBlurbEn:
      "ArXiv Research Desk by HDC Company is an automated AI research archive covering 1,878+ papers with 3-minute morning briefings, role-based lenses, audio narration, and a 4-in-1 Research Lab on Web and iOS.",
  },
  {
    slug: "feedx",
    index: "02",
    nameKo: "FeedX",
    nameEn: "FeedX",
    displayKey: "feedx",
    categoryKo: "실시간 마켓 · AI 시그널 터미널",
    categoryEn: "Real-Time Market & AI Signal Terminal",
    taglineKo: "96개 주식·AI·크립토 소스를 하나의 타임라인과 30일 내러티브로.",
    taglineEn: "96 market, AI, and crypto sources distilled into one fast timeline and 30-day narrative memory.",
    summaryKo:
      "주식, AI, 크립토 및 주요 테크·투자 블로그와 공개 텔레그램 채널 96곳의 흐름을 X 스타일의 초고속 타임라인으로 모아봅니다. 다중 소스 교차 검증 기반 Decision Board와 30일 내러티브 메모리(새로 부상 · 가속 중 · 재점화)로 시장의 진짜 흐름을 포착합니다.",
    summaryEn:
      "Follow 96 curated equities, AI, crypto, and tech sources in an ultra-fast timeline. Powered by cross-source Decision Intelligence and 30-day longitudinal Narrative Memory tracking emerging, accelerating, and reigniting market themes.",
    accent: "#1D9BF0",
    accentSoft: "rgba(29, 155, 240, 0.16)",
    icon: "/apps/feedx/icon.png",
    shots: ["/apps/feedx/shot-1.png", "/apps/feedx/shot-2.png"],
    shotAspect: "landscape",
    primaryUrl: "https://apps.apple.com/kr/app/feedx/id6843986331",
    primaryCtaKo: "App Store에서 받기",
    primaryCtaEn: "Download on App Store",
    statValue: "96",
    statLabelKo: "실시간 교차검증 마켓·AI 소스",
    statLabelEn: "Real-time verified market sources",
    highlightsKo: [
      "96개 주식·AI·크립토 소스 4단계 다양성 랭킹 피드",
      "30일 내러티브 메모리 & 주목 종목 Decision Board",
      "웹 · iOS · iPadOS 및 네이티브 macOS 단축키(⌘1~4) 지원",
    ],
    highlightsEn: [
      "96 equities, AI & crypto sources with diversity-ranked timeline",
      "30-day longitudinal Narrative Memory & Decision Board",
      "Native experience across Web, iPhone, iPad, and macOS (⌘1–4)",
    ],
    platforms: [
      {
        key: "ios",
        label: "iOS / iPadOS",
        status: "live",
        url: "https://apps.apple.com/kr/app/feedx/id6843986331",
      },
      {
        key: "web",
        label: "Web",
        status: "live",
        url: "https://feedx-ten.vercel.app",
      },
      {
        key: "macos",
        label: "macOS",
        status: "in_review",
        noteKo: "Mac App Store 심사 중",
        noteEn: "In Mac App Store Review",
      },
      {
        key: "android",
        label: "Android",
        status: "in_review",
        noteKo: "Google Play 심사 중",
        noteEn: "In Google Play Review",
      },
    ],
    pressBlurbKo:
      "FeedX는 HDC Company가 개발한 실시간 마켓·AI 인텔리전스 피드 앱입니다. 96개 주식·AI·크립토 소스를 초고속 타임라인으로 통합하고, 30일 내러티브 메모리와 주목 종목 Decision Board를 웹·iOS·macOS에서 제공합니다.",
    pressBlurbEn:
      "FeedX by HDC Company aggregates 96 market, AI, and crypto sources into an instant timeline with 30-day Narrative Memory and a cross-verified Decision Board across Web, iOS, and macOS.",
  },
  {
    slug: "zoomair",
    index: "03",
    nameKo: "숨줌 (Zoom Air)",
    nameEn: "Zoom Air",
    displayKey: "zoom air",
    categoryKo: "공기질 · 180종 숨줌이 캐릭터 도감",
    categoryEn: "Air Quality & 180-Character Mood Dex",
    taglineKo: "매일 마시는 공기와 날씨를 키네틱 감각과 180종 도감으로.",
    taglineEn: "Turn daily air quality and weather into a tactile kinetic ritual with 180 collectible characters.",
    summaryKo:
      "실시간 미세먼지·초미세먼지·날씨와 글로벌 대기질 랭킹을 심플↔토탈 듀얼 뷰로 직관적으로 보여줍니다. 딥프레스 자석 스냅 키네틱 무드 오브, 홈 위젯, 그리고 공기질·기상 조건에 따라 실시간으로 변신하는 180종 숨줌이 캐릭터 도감(Air-Dex)과 환기 습관 캘린더를 담았습니다.",
    summaryEn:
      "Real-time AQI, pollutants, forecasts, and global air rankings wrapped in a Liquid Glass dual dashboard. Features a deep-press magnetic Mood Orb, home widgets, ventilation streaks, and an expandable 180-variant Air-Dex character collection.",
    accent: "#18C9A4",
    accentSoft: "rgba(24, 201, 164, 0.15)",
    icon: "/apps/zoomair/icon.png",
    shots: ["/apps/zoomair/shot-1.png", "/apps/zoomair/shot-2.png"],
    shotAspect: "portrait",
    primaryUrl: "https://apps.apple.com/kr/app/%EC%88%A8%EC%A4%8C-zoom-air/id6844007448",
    primaryCtaKo: "App Store v1.1 열기",
    primaryCtaEn: "Open App Store v1.1",
    statValue: "180",
    statLabelKo: "실시간 기상·공기질 숨줌이 도감",
    statLabelEn: "Collectible Air-Dex characters",
    highlightsKo: [
      "심플 ↔ 토탈 듀얼 대시보드 & iOS 홈 위젯 지원",
      "딥프레스 자석 스냅 키네틱 무드 오브 & 리퀴드 글라스 도크",
      "공기질 8단계 × 28종 파츠 기반 숨줌이 도감 & 환기 체크인",
    ],
    highlightsEn: [
      "Simple ↔ Total dual air dashboard with native iOS Home Widgets",
      "Deep-press magnetic Mood Orb & Liquid Glass navigation dock",
      "Expandable Air-Dex character collection & daily ventilation calendar",
    ],
    platforms: [
      {
        key: "ios",
        label: "iOS v1.1",
        status: "live",
        url: "https://apps.apple.com/kr/app/%EC%88%A8%EC%A4%8C-zoom-air/id6844007448",
      },
    ],
    pressBlurbKo:
      "숨줌(Zoom Air)은 HDC Company가 만든 공기질·미세먼지 및 180종 캐릭터 도감 앱입니다. 리퀴드 글라스 인터페이스와 자석 스냅 키네틱 무드 오브, 실시간 날씨·공기질에 따라 해금되는 숨줌이 도감(Air-Dex)으로 매일의 환기와 대기질 확인을 즐거운 루틴으로 바꿉니다.",
    pressBlurbEn:
      "Zoom Air by HDC Company reimagines daily air quality tracking with a Liquid Glass interface, a magnetic kinetic Mood Orb, and an expandable Air-Dex character collection unlocked by live weather and air conditions.",
  },
  {
    slug: "heureka",
    index: "04",
    nameKo: "HEUREKA: Idea Sky",
    nameEn: "HEUREKA: Idea Sky",
    displayKey: "heureka",
    categoryKo: "120Hz 아이디어 구름 충돌 게임",
    categoryEn: "120Hz Mobile Creativity Game",
    taglineKo: "Play First, Produce Later. 구름을 충돌시켜 아이디어를 발견하는 살아있는 하늘.",
    taglineEn: "Play First, Produce Later. Collide floating idea clouds to spark unexpected discoveries.",
    summaryKo:
      "프롬프트를 짜내는 대신 하늘에 떠다니는 아이디어 구름을 터치해 확장하고, 두 구름을 직접 끌어다 충돌시켜 예상치 못한 발견을 만듭니다. 120Hz 커스텀 물리 엔진, 인터랙티브 별자리 맵(Constellation), 4:5 공유용 Sky Poster Card, 그리고 발견을 실행 스펙으로 바꾸는 Forge(MAKE IT)까지 담았습니다.",
    summaryEn:
      "Instead of writing prompts or managing tasks, wander a 120Hz living sky of floating Idea Clouds. Tap to blossom thoughts, drag and collide clouds to spark discoveries, map your Constellation, export 4:5 Sky Poster Cards, and turn sparks into build specs in Forge.",
    accent: "#60C3E8",
    accentSoft: "rgba(96, 195, 232, 0.16)",
    icon: "/apps/heureka/icon.png",
    shots: ["/apps/heureka/shot-1.png", "/apps/heureka/shot-2.png"],
    shotAspect: "portrait",
    primaryUrl: "/apps/heureka",
    primaryCtaKo: "프리뷰 & 출시 소식 보기",
    primaryCtaEn: "Explore Preview & Beta",
    statValue: "120",
    statLabelKo: "Hz 커스텀 물리 구름 엔진",
    statLabelEn: "Hz custom sky physics engine",
    highlightsKo: [
      "120Hz 제로-할당 물리 시뮬레이션 & 맞춤 앰비언트 차임 사운드",
      "아이디어 계보를 시각화하는 인터랙티브 별자리 맵 & 4:5 포스터 카드",
      "발견한 아이디어를 바로 실행 스펙으로 변환하는 Forge (MAKE IT)",
    ],
    highlightsEn: [
      "120Hz zero-allocation spatial physics & bespoke ambient sky chimes",
      "Interactive Constellation Star Map & shareable 4:5 Sky Poster Cards",
      "Forge (MAKE IT) turns any collision spark into an actionable build spec",
    ],
    platforms: [
      {
        key: "ios",
        label: "TestFlight Beta",
        status: "beta",
        url: "mailto:hello@hdchq.com?subject=HEUREKA%20TestFlight%20Beta%20Access",
        noteKo: "TestFlight 베타 신청",
        noteEn: "Request TestFlight Beta",
      },
    ],
    pressBlurbKo:
      "HEUREKA: Idea Sky는 HDC Company가 개발한 모바일 퍼스트 창의성 게임('Play First, Produce Later')입니다. 120Hz 물리 엔진 위에서 떠다니는 아이디어 구름을 충돌시켜 새로운 발견을 만들고, 별자리 맵과 Forge 스펙으로 확장합니다.",
    pressBlurbEn:
      "HEUREKA: Idea Sky by HDC Company is a mobile-first creativity game built around 'Play First, Produce Later.' Players collide floating Idea Clouds in a 120Hz physics sky to spark discoveries, map constellations, and synthesize actionable specs in Forge.",
  },
];

export const FLAGSHIP_APPS: FlagshipApp[] = BASE_FLAGSHIP_APPS.map((app) => ({
  ...app,
  platforms: hydratePlatforms(app.slug, app.platforms),
}));

export const ARCHIVE_PROJECTS: ArchiveProject[] = [
  {
    name: "Noonchit",
    year: "2025",
    categoryKo: "모바일 앱",
    categoryEn: "Mobile App",
    descriptionKo: "일상 속 눈치와 리듬을 다루는 독립 모바일 앱",
    descriptionEn: "Independent mobile app with its own dedicated home",
    url: "https://www.noonchit.com",
    badge: "noonchit.com",
  },
  {
    name: "1440×3440",
    year: "2026",
    categoryKo: "세로 울트라와이드 갤러리",
    categoryEn: "Vertical UWQHD Frame",
    descriptionKo: "세로 1440×3440 전용 디지털 액자 & 큐레이션 프로젝트",
    descriptionEn: "Dedicated 1440×3440 vertical digital frame & curation engine",
    url: "https://1440x3440.vercel.app",
    badge: "Web · macOS",
  },
  {
    name: "Trade Sniper",
    year: "2026",
    categoryKo: "트레이딩 인터페이스",
    categoryEn: "Trading Interface",
    descriptionKo: "시장 타이밍과 차트 워크플로우 실험 프로젝트",
    descriptionEn: "Focused market timing and chart workflow experiment",
    url: "https://trade-sniper-web.vercel.app",
    badge: "Web",
  },
];

export function getAppBySlug(slug: string): FlagshipApp | undefined {
  return FLAGSHIP_APPS.find((a) => a.slug === slug);
}

export const GO_DESTINATIONS: Record<string, string> = {
  arxiv: "https://apps.apple.com/kr/app/arxiv-desk/id6843999290",
  "arxiv-web": "https://arxiv-ai-blog.vercel.app",
  feedx: "https://apps.apple.com/kr/app/feedx/id6843986331",
  "feedx-web": "https://feedx-ten.vercel.app",
  zoomair: "https://apps.apple.com/kr/app/%EC%88%A8%EC%A4%8C-zoom-air/id6844007448",
  heureka: "https://hdchq.com/apps/heureka",
};
