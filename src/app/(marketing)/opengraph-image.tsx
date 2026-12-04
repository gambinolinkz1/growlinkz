import { ImageResponse } from "next/og";

export const alt =
  "Growlinkz — websites, social growth, ads and leads for Lagos businesses";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#0F1B14",
        color: "#FFFFFF",
      }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
        <svg width="72" height="72" viewBox="0 0 32 32">
          <rect width="32" height="32" rx="9" fill="#A7E08A" />
          <path
            d="M9 21l5-5 4 4 6-8"
            stroke="#0F1B14"
            strokeWidth="2.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19 12h5v5"
            stroke="#0F1B14"
            strokeWidth="2.6"
            fill="none"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span style={{ fontSize: 48, fontWeight: 700 }}>Growlinkz</span>
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
        <div style={{ fontSize: 76, fontWeight: 700, lineHeight: 1.05 }}>
          We don’t just build pages.
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 76,
            fontWeight: 700,
            lineHeight: 1.05,
          }}
        >
          We bring you&nbsp;<span style={{ color: "#A7E08A" }}>customers</span>.
        </div>
      </div>
      <div style={{ fontSize: 30, color: "#C5CEC7" }}>
        Websites · Social growth · Ads · Lead tracking — Lagos
      </div>
    </div>,
    size,
  );
}
