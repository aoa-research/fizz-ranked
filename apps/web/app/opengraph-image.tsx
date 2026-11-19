import { ImageResponse } from "next/og";

export const alt = "FizzRanked";
export const size = { width: 1200, height: 630 };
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
        justifyContent: "center",
        padding: "72px 80px",
        backgroundColor: "#07090d",
        backgroundImage: [
          "linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px)",
          "linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)",
          "radial-gradient(ellipse at 50% 0%, rgba(61,240,255,0.12), transparent 48%)",
        ].join(", "),
        backgroundSize: "46px 46px, 46px 46px, auto",
      }}
    >
      <div
        style={{
          fontSize: 22,
          fontWeight: 800,
          letterSpacing: "0.28em",
          textTransform: "uppercase",
          color: "#3df0ff",
          marginBottom: 28,
        }}
      >
        FIZZRANKED.COM
      </div>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          color: "#ffffff",
          fontWeight: 900,
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          lineHeight: 0.88,
          letterSpacing: "-0.02em",
        }}
      >
        <span style={{ fontSize: 120 }}>FIZZ</span>
        <span style={{ fontSize: 120 }}>RANKED</span>
      </div>
      <div
        style={{
          marginTop: 36,
          fontSize: 28,
          fontWeight: 500,
          color: "rgba(255,255,255,0.55)",
        }}
      >
        Play. Rank. Repeat.
      </div>
    </div>
  ),
    { ...size },
  );
}