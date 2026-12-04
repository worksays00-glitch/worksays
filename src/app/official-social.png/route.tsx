import { ImageResponse } from "next/og";
export function GET() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center",
        padding: 80,
        background: "#003b73",
        color: "white",
        fontFamily: "sans-serif",
      }}
    >
      <div style={{ display: "flex", fontSize: 30, color: "#86e2b6" }}>
        WORKSAYS · OFFICIAL COMMUNITY
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 92,
          fontWeight: 700,
          marginTop: 30,
        }}
      >
        Let Your Work Speak.
      </div>
      <div style={{ display: "flex", fontSize: 34, marginTop: 30 }}>
        Show Your Skills. Build Your Future.
      </div>
      <div
        style={{
          display: "flex",
          fontSize: 28,
          marginTop: 60,
          color: "#b9d8f5",
        }}
      >
        Professional Networking · Skilled Workers · Opportunities
      </div>
    </div>,
    { width: 1200, height: 630 },
  );
}
