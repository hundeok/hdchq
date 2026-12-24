import type { PlatformKey, PlatformLink, PlatformStatus } from "@/data/apps";

interface PlatformIconProps {
  platform: PlatformKey;
  size?: number;
  className?: string;
}

/**
 * Crisp official-style vector icons for iOS, macOS, Android, Web, and Windows.
 */
export function PlatformIcon({ platform, size = 15, className = "" }: PlatformIconProps) {
  switch (platform) {
    case "ios":
      // Apple mark
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.78-.96 2.84 1.04.08 2.09-.52 2.72-1.3z" />
        </svg>
      );
    case "macos":
      // Official Apple mark (same silhouette as iOS)
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M15.97 6.33c.64-.78 1.08-1.86.96-2.94-.93.04-2.06.62-2.72 1.4-.58.68-1.1 1.78-.96 2.84 1.04.08 2.09-.52 2.72-1.3z" />
        </svg>
      );
    case "android":
      // Official Android Bugdroid head
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M17.6 9.48l1.84-3.18c.16-.31.04-.69-.26-.85-.29-.15-.65-.06-.83.22l-1.88 3.24a11.463 11.463 0 0 0-8.94 0L5.65 5.67c-.19-.28-.54-.37-.83-.22-.3.16-.42.54-.26.85L6.4 9.48C3.3 11.25 1.28 14.44 1 18h22c-.28-3.56-2.3-6.75-5.4-8.52zM7 15.25a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5zm10 0a1.25 1.25 0 1 1 0-2.5 1.25 1.25 0 0 1 0 2.5z" />
        </svg>
      );
    case "web":
      // Crisp Globe
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={className}
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="9.5" />
          <path d="M2.5 12h19" />
          <path d="M12 2.5a14.5 14.5 0 0 1 0 19 14.5 14.5 0 0 1 0-19z" />
        </svg>
      );
    case "windows":
      // 4-pane Windows logo
      return (
        <svg
          width={size}
          height={size}
          viewBox="0 0 24 24"
          fill="currentColor"
          className={className}
          aria-hidden="true"
        >
          <path d="M3 5.55L10.35 4.5v7.05H3V5.55zm0 12.9l7.35 1.05v-7.05H3v6zm8.25 1.18L21 21v-8.55h-9.75v7.18zm0-15.26v7.18H21V3l-9.75 1.37z" />
        </svg>
      );
  }
}

const PLATFORM_NAMES: Record<PlatformKey, string> = {
  ios: "iOS",
  macos: "macOS",
  android: "Android",
  web: "Web",
  windows: "Windows",
};

const STATUS_LABEL_KO: Record<PlatformStatus, string> = {
  live: "LIVE",
  in_review: "심사 중",
  beta: "베타",
  coming_soon: "준비 중",
};

interface PlatformBadgesProps {
  platforms: PlatformLink[];
  size?: number;
  variant?: "dark" | "light";
  compact?: boolean;
}

export function PlatformBadges({
  platforms,
  size = 13,
  variant = "dark",
  compact = false,
}: PlatformBadgesProps) {
  return (
    <span className={`plat-badges is-${variant} ${compact ? "is-compact" : ""}`}>
      {platforms.map((p) => (
        <span
          key={p.key}
          className={`plat-icon-chip status-${p.status} ${p.key === "macos" ? "is-mac" : ""}`}
          title={`${PLATFORM_NAMES[p.key]} · ${p.label} (${STATUS_LABEL_KO[p.status]})`}
          aria-label={`${PLATFORM_NAMES[p.key]} ${p.status}`}
        >
          <PlatformIcon platform={p.key} size={size} />
          {p.key === "macos" && <span className="plat-mac-tag">mac</span>}
          {!compact && <span className={`plat-mini-dot status-${p.status}`} />}
        </span>
      ))}
    </span>
  );
}
