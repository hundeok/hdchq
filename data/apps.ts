import storeStatus from "./store-status.json";

export type PlatformKey = "web" | "ios" | "macos" | "android" | "windows";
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
    if (p.key === "web" || p.key === "windows") return p;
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
    } else if (p.key === "android" && status === "live") {
      label = "Android LIVE";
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
      url:
        status === "live" && live.url
          ? live.url
          : p.key === "ios" && status === "beta"
            ? p.url
            : undefined,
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

export type AppSlug =
  | "arxiv"
  | "feedx"
  | "zoomair"
  | "heureka"
  | "tradesniper"
  | "macrosniper"
  | "tickjack"
  | "hypechimp"
  | "antfolio"
  | "noonchit"
  | "1440x3440"
  | "tradingbible";

export interface FlagshipApp {
  slug: AppSlug;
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

export interface PipelineProject {
  name: string;
  year: string;
  categoryKo: string;
  categoryEn: string;
  descriptionKo: string;
  descriptionEn: string;
  url?: string;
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
      "6시간마다 최신 AI 논문을 자동 수집·해설하는 한국어 리서치 허브입니다. 3분 모닝 브리핑, 엔지니어·PM·연구자 직군별 렌즈, 라디오급 음성 브리핑, 그리고 4-in-1 리서치 랩을 웹과 모바일에서 제공합니다.",
    summaryEn:
      "An automated AI research archive decoding new papers every 6 hours into structured briefings, role-based lenses (Engineer / PM / Researcher), audio briefings, and a 4-in-1 Research Lab across Web, iOS, and Android.",
    accent: "#F5C428",
    accentSoft: "rgba(245, 196, 40, 0.14)",
    icon: "/apps/arxiv/icon.png",
    shots: ["/apps/arxiv/shot-1.png", "/apps/arxiv/shot-2.jpg"],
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
      { key: "ios", label: "iOS / iPadOS v1.1", status: "live", url: "https://apps.apple.com/kr/app/arxiv-desk/id6843999290" },
      { key: "web", label: "Web LIVE", status: "live", url: "https://arxiv-ai-blog.vercel.app" },
      { key: "android", label: "Android", status: "beta", noteKo: "비공개 테스트 활성", noteEn: "Closed Testing Active" },
    ],
    pressBlurbKo:
      "ArXiv Research Desk는 HDC Company가 제작한 한국어 AI 연구 해설 아카이브입니다. 1,878편 이상의 최신 논문을 6시간 주기로 자동 분석하며, 3분 모닝 브리핑·음성 브리핑·직군별 렌즈·4-in-1 리서치 랩을 제공합니다.",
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
      "주식, AI, 크립토 및 주요 테크·투자 블로그와 공개 텔레그램 채널 96곳의 흐름을 초고속 타임라인으로 모아봅니다. 다중 소스 교차 검증 기반 Decision Board와 30일 내러티브 메모리로 시장의 진짜 흐름을 포착합니다.",
    summaryEn:
      "Follow 96 curated equities, AI, crypto, and tech sources in an ultra-fast timeline. Powered by cross-source Decision Intelligence and 30-day longitudinal Narrative Memory.",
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
      { key: "ios", label: "iOS / iPadOS", status: "live", url: "https://apps.apple.com/kr/app/feedx/id6843986331" },
      { key: "web", label: "Web LIVE", status: "live", url: "https://feedx-ten.vercel.app" },
      { key: "macos", label: "macOS", status: "in_review", noteKo: "Mac App Store 심사 중", noteEn: "In Mac App Store Review" },
      { key: "android", label: "Android", status: "beta", noteKo: "비공개 테스트 활성", noteEn: "Closed Testing Active" },
    ],
    pressBlurbKo:
      "FeedX는 HDC Company가 개발한 실시간 마켓·AI 인텔리전스 피드 앱입니다. 96개 주식·AI·크립토 소스를 초고속 타임라인으로 통합하고, 30일 내러티브 메모리와 주목 종목 Decision Board를 제공합니다.",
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
      "실시간 미세먼지·초미세먼지·날씨와 글로벌 대기질 랭킹을 심플↔토탈 듀얼 뷰로 직관적으로 보여줍니다. 딥프레스 자석 스냅 키네틱 무드 오브, 홈 위젯, 그리고 180종 숨줌이 캐릭터 도감(Air-Dex)을 담았습니다.",
    summaryEn:
      "Real-time AQI, pollutants, forecasts, and global air rankings wrapped in a Liquid Glass dual dashboard with a magnetic Mood Orb, home widgets, and an expandable 180-variant Air-Dex collection.",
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
      { key: "ios", label: "iOS v1.1", status: "live", url: "https://apps.apple.com/kr/app/%EC%88%A8%EC%A4%8C-zoom-air/id6844007448" },
    ],
    pressBlurbKo:
      "숨줌(Zoom Air)은 HDC Company가 만든 공기질·미세먼지 및 180종 캐릭터 도감 앱입니다. 리퀴드 글라스 인터페이스와 자석 스냅 키네틱 무드 오브, 실시간 날씨·공기질에 따라 해금되는 숨줌이 도감(Air-Dex)을 제공합니다.",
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
      "하늘에 떠다니는 아이디어 구름을 터치해 확장하고, 두 구름을 직접 끌어다 충돌시켜 예상치 못한 발견을 만듭니다. 120Hz 커스텀 물리 엔진, 인터랙티브 별자리 맵(Constellation), 4:5 공유용 Sky Poster Card, Forge(MAKE IT)까지 담았습니다.",
    summaryEn:
      "Wander a 120Hz living sky of floating Idea Clouds. Tap to blossom thoughts, drag and collide clouds to spark discoveries, map your Constellation, export 4:5 Sky Poster Cards, and turn sparks into build specs in Forge.",
    accent: "#60C3E8",
    accentSoft: "rgba(96, 195, 232, 0.16)",
    icon: "/apps/heureka/icon.png",
    shots: ["/apps/heureka/shot-1.png", "/apps/heureka/shot-2.png"],
    shotAspect: "portrait",
    primaryUrl: "/apps/heureka",
    primaryCtaKo: "프리뷰 & 베타 신청",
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
      "HEUREKA: Idea Sky는 HDC Company가 개발한 모바일 퍼스트 창의성 게임('Play First, Produce Later')입니다. 120Hz 물리 엔진 위에서 떠다니는 아이디어 구름을 충돌시켜 새로운 발견을 만듭니다.",
    pressBlurbEn:
      "HEUREKA: Idea Sky by HDC Company is a mobile-first creativity game built around 'Play First, Produce Later.' Players collide floating Idea Clouds in a 120Hz physics sky to spark discoveries.",
  },
  {
    slug: "tradesniper",
    index: "05",
    nameKo: "TradeSniper",
    nameEn: "TradeSniper",
    displayKey: "tradesniper",
    categoryKo: "크립토 · SOXL 고속 트레이딩 터미널",
    categoryEn: "Crypto & SOXL Execution Terminal",
    taglineKo: "바이낸스·바이비트·SOXL 포지션과 타이밍을 정밀하게 집행하는 전용 트레이딩 터미널.",
    taglineEn: "High-precision Binance, Bybit, and SOXL execution workflow across Web, macOS, and iOS.",
    summaryKo:
      "복잡한 거래소 인터페이스를 덜어내고 핵심 진입·청산·리스크 관리와 전략 시그널에만 집중하도록 설계한 트레이딩 워크벤치입니다. 웹과 macOS 데스크톱 앱, iOS 빌드까지 통합 구축했습니다.",
    summaryEn:
      "A focused execution workbench stripping away exchange clutter to prioritize rapid entry, exit, risk sizing, and live strategy signals across Web, native macOS, and iOS.",
    accent: "#FB7185",
    accentSoft: "rgba(251, 113, 133, 0.16)",
    icon: "/apps/tradesniper/icon.png",
    shots: [],
    shotAspect: "landscape",
    primaryUrl: "https://trade-sniper-web.vercel.app",
    primaryCtaKo: "웹 터미널 열기",
    primaryCtaEn: "Open Web Terminal",
    statValue: "24/7",
    statLabelKo: "바이낸스 · 바이비트 · SOXL 연동",
    statLabelEn: "Binance, Bybit & SOXL execution",
    highlightsKo: [
      "바이낸스·바이비트 API 기반 초고속 포지션 모니터링 및 주문 제어",
      "SOXL 어시스턴트 Pine 전략 연동 및 사운드 알림 파이프라인",
      "로컬 암호화 키 볼트(Secure Vault) 기반 macOS 데스크톱 & 웹 지원",
    ],
    highlightsEn: [
      "Ultra-fast Binance & Bybit position monitoring and execution",
      "SOXL assistant strategy workflow with real-time audio cues",
      "Encrypted local Secure Vault architecture across macOS and Web",
    ],
    platforms: [
      { key: "web", label: "Web LIVE", status: "live", url: "https://trade-sniper-web.vercel.app" },
      { key: "macos", label: "macOS Desktop", status: "live", noteKo: "자체 macOS 앱 운영", noteEn: "Standalone macOS Build" },
      { key: "ios", label: "iOS Beta", status: "beta", noteKo: "App Store 출시 준비", noteEn: "Preparing for App Store" },
    ],
    pressBlurbKo:
      "TradeSniper는 HDC Company가 구축한 바이낸스·바이비트·SOXL 전용 트레이딩 터미널입니다. 웹과 macOS 데스크톱 앱에서 정밀한 진입·청산과 포지션 관리를 지원합니다.",
    pressBlurbEn:
      "TradeSniper by HDC Company is a high-precision trading terminal for Binance, Bybit, and SOXL built for fast execution across Web, macOS, and iOS.",
  },
  {
    slug: "macrosniper",
    index: "06",
    nameKo: "Macro Sniper",
    nameEn: "Macro Sniper",
    displayKey: "macro sniper",
    categoryKo: "macOS 독립형 거시경제 스트림 터미널",
    categoryEn: "macOS Standalone Macro Terminal",
    taglineKo: "금리·환율·유동성·주요 매크로 지표를 한 화면에 스트리밍하는 macOS 전용 데스크.",
    taglineEn: "Standalone macOS desk streaming live macro indicators, rates, FX, and global liquidity.",
    summaryKo:
      "트레이딩 결정의 배경이 되는 글로벌 거시경제 데이터와 실시간 매크로 스트림을 macOS 네이티브 데스크톱 앱 하나로 응축했습니다. 별도 브라우저 탭 없이 즉시 거시 국면을 파악합니다.",
    summaryEn:
      "A dedicated macOS desktop terminal condensing global macro indicators, yields, and real-time market streams into a single low-latency desk.",
    accent: "#A5B4FC",
    accentSoft: "rgba(165, 180, 252, 0.16)",
    icon: "/apps/macrosniper/icon.png",
    shots: [],
    shotAspect: "landscape",
    primaryUrl: "/apps/macrosniper",
    primaryCtaKo: "프로젝트 상세 보기",
    primaryCtaEn: "View Project Details",
    statValue: "MAC",
    statLabelKo: "macOS 독립 실행 매크로 터미널",
    statLabelEn: "Standalone macOS macro desk",
    highlightsKo: [
      "글로벌 금리·달러·유동성 핵심 매크로 데이터 실시간 스트림",
      "macOS 전용 경량 네이티브 패키징(.app) 및 즉각적인 화면 전환",
      "TradeSniper · FeedX와 함께 쓰는 거시경제 모니터링 데스크",
    ],
    highlightsEn: [
      "Real-time stream of global yields, FX, and liquidity indicators",
      "Lightweight standalone macOS desktop bundle built for constant uptime",
      "Designed as the macro companion desk to TradeSniper and FeedX",
    ],
    platforms: [
      { key: "macos", label: "macOS Standalone", status: "live", noteKo: "독립 macOS 앱", noteEn: "Standalone macOS App" },
    ],
    pressBlurbKo:
      "Macro Sniper는 HDC Company의 macOS 전용 거시경제 모니터링 데스크 앱입니다. 글로벌 금리·유동성·매크로 스트림을 한 화면에서 실시간으로 추적합니다.",
    pressBlurbEn:
      "Macro Sniper by HDC Company is a standalone macOS macro intelligence desk tracking live global rates, liquidity, and economic streams.",
  },
  {
    slug: "tickjack",
    index: "07",
    nameKo: "TickJack",
    nameEn: "TickJack",
    displayKey: "tickjack",
    categoryKo: "실시간 차트 블랙잭 · 트레이딩 게임",
    categoryEn: "Real-Time Chart Blackjack Terminal",
    taglineKo: "실시간 시세 틱 위에서 펼쳐지는 하이리스크 차트 블랙잭 & 트레이딩 터미널.",
    taglineEn: "High-risk real-time chart blackjack fused with a tactile trading terminal.",
    summaryKo:
      "실시간 시장의 변동성과 블랙잭의 긴장감을 결합한 독창적인 차트 게임형 트레이딩 터미널입니다. iOS 정식 출시를 완료했으며 macOS와 Android 확장을 준비 중입니다.",
    summaryEn:
      "An original chart-driven blackjack and trading terminal blending live market volatility with crisp arcade tension. Live on iOS with macOS and Android in preparation.",
    accent: "#FBBF24",
    accentSoft: "rgba(251, 191, 36, 0.16)",
    icon: "/apps/tickjack/icon.png",
    shots: ["/apps/tickjack/shot-1.jpg", "/apps/tickjack/shot-2.jpg"],
    shotAspect: "portrait",
    primaryUrl: "https://apps.apple.com/kr/app/id6793008584",
    primaryCtaKo: "App Store v1.0 열기",
    primaryCtaEn: "Open App Store v1.0",
    statValue: "v1.0",
    statLabelKo: "App Store iOS 정식 출시",
    statLabelEn: "Live on Apple App Store",
    highlightsKo: [
      "실시간 틱 차트 변동성을 게임 메커닉으로 재해석한 독창적 UI",
      "강렬한 촉각 피드백과 터미널 감성의 빠른 라운드 전개",
      "iOS 정식 출시 완료 · 웹 랜딩 운영 · macOS/Android 순차 확장",
    ],
    highlightsEn: [
      "Live tick-chart volatility reimagined as a high-stakes blackjack loop",
      "Snappy terminal aesthetics with tactile round-by-round feedback",
      "Live on iOS App Store with macOS and Android catch-up planned",
    ],
    platforms: [
      { key: "ios", label: "iOS v1.0", status: "live", url: "https://apps.apple.com/kr/app/id6793008584" },
      { key: "web", label: "Web Landing", status: "live", url: "https://tickjack-landing.vercel.app" },
      { key: "macos", label: "macOS", status: "coming_soon", noteKo: "출시 준비 중", noteEn: "Preparing Release" },
      { key: "android", label: "Android", status: "coming_soon", noteKo: "출시 준비 중", noteEn: "Preparing Release" },
    ],
    pressBlurbKo:
      "TickJack은 HDC Company가 개발한 실시간 차트 블랙잭 & 트레이딩 터미널 앱입니다. iOS App Store에 정식 출시되어 있습니다.",
    pressBlurbEn:
      "TickJack by HDC Company is a real-time chart blackjack and trading terminal available on the iOS App Store.",
  },
  {
    slug: "hypechimp",
    index: "08",
    nameKo: "HypeChimp",
    nameEn: "HypeChimp",
    displayKey: "hypechimp",
    categoryKo: "소셜 하입 · 트렌딩 종목 인사이트",
    categoryEn: "Social Hype & Trending Ticker Insight",
    taglineKo: "Where Hype Becomes Insight. 소셜 멘션 급등 종목과 24h 트렌드를 실시간으로.",
    taglineEn: "Where Hype Becomes Insight — live social mention spikes, rank deltas, and 30d trend sparklines.",
    summaryKo:
      "글로벌 투자 커뮤니티의 실시간 종목 언급량과 24시간 랭크 변동(Δrank, Δmentions%), 30일 스파크라인, TradingView 차트를 한 번에 파악하는 소셜 센티먼트 인사이트 앱입니다. iOS·macOS·Android 전 플랫폼에 정식 출시되었습니다.",
    summaryEn:
      "Track real-time retail hype across social investment communities with 24h rank & mention deltas, 30-day sparklines, and integrated TradingView charts across iOS, macOS, and Android.",
    accent: "#4ADE80",
    accentSoft: "rgba(74, 222, 128, 0.16)",
    icon: "/apps/hypechimp/icon.png",
    shots: ["/apps/hypechimp/shot-1.jpg", "/apps/hypechimp/shot-2.jpg"],
    shotAspect: "portrait",
    primaryUrl: "https://apps.apple.com/kr/app/id6753946634",
    primaryCtaKo: "App Store 열기",
    primaryCtaEn: "Open App Store",
    statValue: "3 OS",
    statLabelKo: "iOS · macOS · Android 전 플랫폼 LIVE",
    statLabelEn: "Live across iOS, macOS & Android",
    highlightsKo: [
      "24시간 랭크 변동(Δrank) 및 멘션 급등률(Δmentions%) 실시간 추적",
      "상세 KPI + 30일 스파크라인 + TradingView 차트 통합 뷰",
      "iOS · macOS · Android 크로스 플랫폼 정식 출시 완료",
    ],
    highlightsEn: [
      "Real-time 24h rank delta (Δrank) and mention velocity (Δmentions%)",
      "Detailed ticker KPIs, 30d sparklines, and embedded TradingView charts",
      "Full cross-platform release across iOS, macOS, and Android",
    ],
    platforms: [
      { key: "ios", label: "iOS v1.1.7", status: "live", url: "https://apps.apple.com/kr/app/id6753946634" },
      { key: "macos", label: "macOS v1.1.7", status: "live", url: "https://apps.apple.com/kr/app/id6753946634" },
      { key: "android", label: "Android LIVE", status: "live", url: "https://play.google.com/store/apps/details?id=com.hundeok.hypechimp" },
      { key: "web", label: "Web Landing", status: "live", url: "https://hypechimp-landing.vercel.app" },
    ],
    pressBlurbKo:
      "HypeChimp는 HDC Company가 제작한 소셜 하입·트렌딩 종목 인사이트 앱입니다. iOS, macOS, Android 전 플랫폼에서 실시간 멘션 급등 종목과 차트를 제공합니다.",
    pressBlurbEn:
      "HypeChimp by HDC Company turns retail social hype into structured market insight across iOS, macOS, and Android.",
  },
  {
    slug: "antfolio",
    index: "09",
    nameKo: "Antfolio",
    nameEn: "Antfolio",
    displayKey: "antfolio",
    categoryKo: "원터치 멀티마켓 투자 저널",
    categoryEn: "One-Touch Multi-Market Investment Journal",
    taglineKo: "원터치 매매 기록으로 완성하는 멀티마켓 스마트 투자 저널.",
    taglineEn: "A smart investment journal with one-touch trade entry and multi-market portfolio tracking.",
    summaryKo:
      "주식·크립토 등 멀티마켓 매매 내역을 단 한 번의 터치로 깔끔하게 기록하고 복기할 수 있는 개인 투자 저널 앱입니다. iOS·macOS·Android 전 플랫폼 정식 출시를 완료했습니다.",
    summaryEn:
      "Log, review, and refine multi-market trades with frictionless one-touch entry. Shipped and live across iOS, macOS, and Android.",
    accent: "#60A5FA",
    accentSoft: "rgba(96, 165, 250, 0.16)",
    icon: "/apps/antfolio/icon.png",
    shots: ["/apps/antfolio/shot-1.jpg", "/apps/antfolio/shot-2.jpg"],
    shotAspect: "portrait",
    primaryUrl: "https://apps.apple.com/kr/app/id6752892146",
    primaryCtaKo: "App Store 열기",
    primaryCtaEn: "Open App Store",
    statValue: "3 OS",
    statLabelKo: "iOS · macOS · Android 전 플랫폼 LIVE",
    statLabelEn: "Live across iOS, macOS & Android",
    highlightsKo: [
      "복잡한 엑셀 대신 원터치로 끝내는 빠른 매매 기록 워크플로우",
      "주식·ETF·크립토 멀티마켓 포트폴리오 및 수익률 복기",
      "iOS · macOS · Android 전 플랫폼 정식 출시 완료",
    ],
    highlightsEn: [
      "Frictionless one-touch trade logging replacing manual spreadsheets",
      "Unified multi-market portfolio & performance review across equities and crypto",
      "Shipped and live on iOS, macOS, and Android",
    ],
    platforms: [
      { key: "ios", label: "iOS v1.2.2", status: "live", url: "https://apps.apple.com/kr/app/id6752892146" },
      { key: "macos", label: "macOS v1.2.2", status: "live", url: "https://apps.apple.com/kr/app/id6752892146" },
      { key: "android", label: "Android LIVE", status: "live", url: "https://play.google.com/store/apps/details?id=com.hundeok.antfolio" },
      { key: "web", label: "Web Landing", status: "live", url: "https://antfolio-landing.vercel.app" },
    ],
    pressBlurbKo:
      "Antfolio는 HDC Company가 개발한 원터치 멀티마켓 투자 저널 앱입니다. iOS, macOS, Android 전 플랫폼에 정식 출시되어 있습니다.",
    pressBlurbEn:
      "Antfolio by HDC Company is a one-touch multi-market investment journal live across iOS, macOS, and Android.",
  },
  {
    slug: "noonchit",
    index: "10",
    nameKo: "Noonchit (눈칫)",
    nameEn: "Noonchit",
    displayKey: "noonchit",
    categoryKo: "AI 실시간 암호화폐 트레이딩 모니터",
    categoryEn: "AI Real-Time Crypto Monitoring App",
    taglineKo: "AI 자동화 기반 실시간 암호화폐 트레이딩 모니터링과 전략 대시보드.",
    taglineEn: "Real-time cryptocurrency trading monitoring powered by AI-driven automation.",
    summaryKo:
      "HDC Company의 첫 풀 크로스플랫폼 출시작입니다. 실시간 암호화폐 트레이딩 상태와 AI 자동화 시그널을 iOS·macOS·Android 및 공식 웹사이트(noonchit.com)에서 통합 모니터링합니다.",
    summaryEn:
      "HDC Company's flagship first cross-platform release — monitoring real-time cryptocurrency trading flows and AI-driven automation across iOS, macOS, Android, and noonchit.com.",
    accent: "#C084FC",
    accentSoft: "rgba(192, 132, 252, 0.16)",
    icon: "/apps/noonchit/icon.png",
    shots: ["/apps/noonchit/shot-1.jpg", "/apps/noonchit/shot-2.jpg"],
    shotAspect: "portrait",
    primaryUrl: "https://www.noonchit.com",
    primaryCtaKo: "noonchit.com 열기",
    primaryCtaEn: "Visit noonchit.com",
    statValue: "v1.2.7",
    statLabelKo: "iOS · macOS · Android · Web LIVE",
    statLabelEn: "Live across 4 platforms",
    highlightsKo: [
      "실시간 암호화폐 포지션·시그널 모니터링 & AI 자동화 워크플로우",
      "전용 도메인(noonchit.com)과 모바일·데스크톱 네이티브 앱 동시 운영",
      "iOS · macOS · Android 전 스토어 정식 출시 완료",
    ],
    highlightsEn: [
      "Real-time cryptocurrency monitoring with AI-driven automation signals",
      "Dedicated web home at noonchit.com alongside native mobile & desktop apps",
      "Shipped and live on iOS, macOS, and Android stores",
    ],
    platforms: [
      { key: "ios", label: "iOS v1.2.7", status: "live", url: "https://apps.apple.com/kr/app/id6746411569" },
      { key: "macos", label: "macOS v1.2.7", status: "live", url: "https://apps.apple.com/kr/app/id6746411569" },
      { key: "android", label: "Android LIVE", status: "live", url: "https://play.google.com/store/apps/details?id=com.hundeok.noonchit" },
      { key: "web", label: "noonchit.com", status: "live", url: "https://www.noonchit.com" },
    ],
    pressBlurbKo:
      "Noonchit(눈칫)은 HDC Company의 실시간 암호화폐 트레이딩 모니터링 앱입니다. iOS, macOS, Android 및 noonchit.com에서 제공됩니다.",
    pressBlurbEn:
      "Noonchit by HDC Company is a real-time AI cryptocurrency trading monitoring suite live on iOS, macOS, Android, and noonchit.com.",
  },
  {
    slug: "1440x3440",
    index: "11",
    nameKo: "1440×3440",
    nameEn: "1440×3440",
    displayKey: "1440x3440",
    categoryKo: "세로 울트라와이드 디지털 액자",
    categoryEn: "Vertical UWQHD Digital Frame",
    taglineKo: "1440×3440 세로 울트라와이드 모니터를 하나의 살아있는 갤러리로.",
    taglineEn: "The dedicated digital frame engineered specifically for 1440×3440 portrait monitors.",
    summaryKo:
      "세로로 세운 34인치 울트라와이드 모니터(1440×3440)의 비율과 해상도에 완벽히 맞춘 큐레이션 디지털 액자 프로젝트입니다. 제로 레이턴시와 미니멀한 감상으로 책상 위 공간을 작품으로 바꿉니다.",
    summaryEn:
      "A bespoke digital frame and art curation engine tailored pixel-for-pixel to vertical 1440×3440 and 3440×1440 ultrawide displays.",
    accent: "#E2E8F0",
    accentSoft: "rgba(226, 232, 240, 0.14)",
    icon: "/apps/1440x3440/icon.png",
    shots: ["/apps/1440x3440/shot-1.jpg"],
    shotAspect: "landscape",
    primaryUrl: "https://1440x3440.vercel.app",
    primaryCtaKo: "1440×3440 웹 열기",
    primaryCtaEn: "Open 1440×3440 Web",
    statValue: "21:9",
    statLabelKo: "세로 UWQHD 전용 큐레이션 엔진",
    statLabelEn: "Vertical UWQHD curation engine",
    highlightsKo: [
      "1440×3440 / 3440×1440 울트라와이드 픽셀 비율 완벽 대응",
      "불필요한 UI를 제거한 순수 풀블리드 디지털 액자 경험",
      "웹에서 즉시 실행되는 경량 갤러리 큐레이션",
    ],
    highlightsEn: [
      "Pixel-matched for vertical 1440×3440 & 3440×1440 ultrawide displays",
      "Full-bleed minimalist digital frame with zero visual distraction",
      "Instant web-native gallery curation experience",
    ],
    platforms: [
      { key: "web", label: "Web LIVE", status: "live", url: "https://1440x3440.vercel.app" },
    ],
    pressBlurbKo:
      "1440×3440은 HDC Company가 제작한 세로 울트라와이드 모니터 전용 디지털 액자 및 아트 큐레이션 웹 프로젝트입니다.",
    pressBlurbEn:
      "1440×3440 by HDC Company is a minimalist digital frame and curation engine tailored for vertical ultrawide monitors.",
  },
  {
    slug: "tradingbible",
    index: "12",
    nameKo: "Trading Bible Series",
    nameEn: "Trading Bible Series",
    displayKey: "trading bible",
    categoryKo: "트레이딩 원칙 · 플레이북 웹 아카이브",
    categoryEn: "Trading Principles & Playbook Series",
    taglineKo: "시장의 원칙과 실전 매매 플레이북을 구조화한 웹 아카이브 시리즈.",
    taglineEn: "A structured web archive distilling timeless trading principles and market playbooks.",
    summaryKo:
      "수많은 실전 매매와 시장 리서치에서 검증된 원칙, 리스크 관리 체계, 심리 규율을 체계적인 읽기 경험으로 엮은 웹 온리 에디토리얼 아카이브입니다.",
    summaryEn:
      "A web-native editorial archive organizing battle-tested trading principles, risk frameworks, and execution playbooks into a focused reading experience.",
    accent: "#FACC15",
    accentSoft: "rgba(250, 204, 21, 0.14)",
    icon: "/apps/tradingbible/icon.png",
    shots: [],
    shotAspect: "landscape",
    primaryUrl: "https://trading-bible-series.vercel.app",
    primaryCtaKo: "웹 아카이브 열기",
    primaryCtaEn: "Open Web Archive",
    statValue: "WEB",
    statLabelKo: "트레이딩 플레이북 시리즈 아카이브",
    statLabelEn: "Editorial trading playbook archive",
    highlightsKo: [
      "핵심 트레이딩 원칙과 리스크 관리 프레임워크 시리즈화",
      "모바일·데스크톱 어디서나 빠르게 복기하는 에디토리얼 웹",
      "HDC Company 트레이딩 제품군(FeedX·TradeSniper·Antfolio)의 철학적 기반",
    ],
    highlightsEn: [
      "Structured series covering core market principles and risk discipline",
      "Clean web-native editorial reading experience on any screen",
      "Philosophical foundation behind HDC Company's trading suite",
    ],
    platforms: [
      { key: "web", label: "Web LIVE", status: "live", url: "https://trading-bible-series.vercel.app" },
    ],
    pressBlurbKo:
      "Trading Bible Series는 HDC Company가 큐레이션한 트레이딩 원칙 및 실전 플레이북 웹 아카이브입니다.",
    pressBlurbEn:
      "Trading Bible Series by HDC Company is a web-native editorial archive of structured trading principles and playbooks.",
  },
];

export const FLAGSHIP_APPS: FlagshipApp[] = BASE_FLAGSHIP_APPS.map((app) => ({
  ...app,
  platforms: hydratePlatforms(app.slug, app.platforms),
}));

export const PIPELINE_PROJECTS: PipelineProject[] = [
  {
    name: "Grid Dot Diary",
    year: "2026",
    categoryKo: "미니멀 그리드 다이어리",
    categoryEn: "Minimal Grid Diary",
    descriptionKo: "도트 그리드 기반의 감각적인 일일 기록 및 회고 앱 프로토타입",
    descriptionEn: "Tactile dot-grid daily journal & reflection app prototype",
    badge: "Prototype",
  },
  {
    name: "K-Whale",
    year: "2026",
    categoryKo: "한국형 고래 리포트",
    categoryEn: "Korean Whale Report",
    descriptionKo: "국내외 주요 고래 지갑·수급 흐름 추적 리포트 (Android Beta · Web)",
    descriptionEn: "Whale flow & on-chain tracking report across Web and Android Beta",
    url: "https://kwhalewebgpt.vercel.app",
    badge: "Android Beta · Web",
  },
  {
    name: "QuoteBug",
    year: "2026",
    categoryKo: "문장 · 인사이트 수집기",
    categoryEn: "Quote & Insight Collector",
    descriptionKo: "영감을 주는 문장과 메모를 가볍게 모으는 모바일 앱",
    descriptionEn: "Lightweight mobile collector for memorable quotes and notes",
    badge: "Android Draft",
  },
  {
    name: "Tiny Tycoon",
    year: "2026",
    categoryKo: "키즈 경제 핀테크 게임",
    categoryEn: "Gamified Kids Economy App",
    descriptionKo: "노동·소득·소비·저축의 경제 관념을 놀이로 배우는 로컬 퍼스트 키즈 핀테크",
    descriptionEn: "Local-first gamified kids economy app teaching earning, saving, and spending",
    badge: "Prototype",
  },
  {
    name: "TradingView CL",
    year: "2026",
    categoryKo: "업비트 · 차트 클라이언트",
    categoryEn: "Charting & Upbit Client",
    descriptionKo: "TradingView 차팅 라이브러리 래퍼 및 업비트 캔들 실시간 클라이언트",
    descriptionEn: "TradingView charting library wrapper and live Upbit candle client",
    badge: "Prototype",
  },
];

// Backward-compatible alias
export const ARCHIVE_PROJECTS = PIPELINE_PROJECTS;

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
  tradesniper: "https://trade-sniper-web.vercel.app",
  macrosniper: "https://hdchq.com/apps/macrosniper",
  tickjack: "https://apps.apple.com/kr/app/id6793008584",
  hypechimp: "https://apps.apple.com/kr/app/id6753946634",
  antfolio: "https://apps.apple.com/kr/app/id6752892146",
  noonchit: "https://www.noonchit.com",
  "1440x3440": "https://1440x3440.vercel.app",
  tradingbible: "https://trading-bible-series.vercel.app",
};
