import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#07080A",
          color: "#F5F7FA",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            fontSize: 22,
            letterSpacing: "0.18em",
            color: "#98A0AE",
          }}
        >
          <span>HDC COMPANY · HQ</span>
          <span>HDCHQ.COM</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div
            style={{
              fontSize: 84,
              fontWeight: 700,
              letterSpacing: "-0.04em",
              lineHeight: 1.04,
            }}
          >
            Crafted for the curious.
          </div>
          <div style={{ fontSize: 28, color: "#98A0AE" }}>
            ArXiv Research Desk · FeedX · Zoom Air · HEUREKA
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 16,
            fontSize: 18,
            color: "#666E7D",
            letterSpacing: "0.1em",
          }}
        >
          <span>01 ARXIV</span>
          <span>·</span>
          <span>02 FEEDX</span>
          <span>·</span>
          <span>03 ZOOM AIR</span>
          <span>·</span>
          <span>04 HEUREKA</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
