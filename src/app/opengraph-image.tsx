import { ImageResponse } from "next/og";

export const alt =
  "Lumina '26 - Premiere Astrophotography Competition by SEDS Juniors Sri Lanka";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          backgroundColor: "#020817",
          backgroundImage:
            "radial-gradient(circle at 72% 18%, rgba(56, 189, 248, 0.28), transparent 45%), radial-gradient(circle at 22% 85%, rgba(37, 99, 235, 0.35), transparent 52%)",
          color: "#F8FAFC",
          fontFamily: "sans-serif",
          position: "relative",
        }}
      >
        {/* Top Badge */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "14px",
          }}
        >
          <div
            style={{
              width: "16px",
              height: "16px",
              borderRadius: "9999px",
              background: "linear-gradient(135deg, #BAE6FD 0%, #38BDF8 50%, #2563EB 100%)",
              boxShadow: "0 0 24px rgba(56, 189, 248, 0.85)",
            }}
          />
          <span
            style={{
              fontSize: "20px",
              letterSpacing: "0.22em",
              textTransform: "uppercase",
              color: "#93C5FD",
              fontWeight: 600,
            }}
          >
            SEDS Juniors Sri Lanka
          </span>
        </div>

        {/* Center Title */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "980px",
          }}
        >
          <div
            style={{
              fontSize: "88px",
              fontWeight: 800,
              letterSpacing: "-0.03em",
              lineHeight: 1.05,
              color: "#E0F2FE",
            }}
          >
            LUMINA &apos;26
          </div>
          <div
            style={{
              fontSize: "34px",
              fontWeight: 500,
              lineHeight: 1.3,
              color: "#CBD5E1",
            }}
          >
            Premiere Astrophotography Competition by SEDS Juniors Sri Lanka
          </div>
        </div>

        {/* Bottom Metadata Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(147, 197, 253, 0.2)",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#9FB5D1",
          }}
        >
          <span>Young &amp; Open Tracks · Nationwide Virtual Competition</span>
          <span style={{ color: "#7DD3FC", fontWeight: 600 }}>
            Astrophotographer of the Year 2026
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
