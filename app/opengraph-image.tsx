import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Pokemoenoes — Binnenkort verkrijgbaar";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          background: "#0A0A0F",
          color: "#F5F5F7",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "80px",
          fontFamily: "system-ui",
          position: "relative",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: "-200px",
            right: "-200px",
            width: "700px",
            height: "700px",
            borderRadius: "50%",
            background:
              "radial-gradient(circle, #FFD60A 0%, #A855F7 60%, transparent 80%)",
            opacity: 0.4,
            filter: "blur(60px)",
          }}
        />
        <div style={{ display: "flex", fontSize: 32, fontWeight: 600 }}>
          Pokemoenoes
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
              fontSize: 20,
              color: "#A1A1AA",
            }}
          >
            <div
              style={{
                width: 10,
                height: 10,
                borderRadius: "50%",
                background: "#FFD60A",
              }}
            />
            Binnenkort verkrijgbaar
          </div>
          <div
            style={{
              fontSize: 72,
              fontWeight: 600,
              lineHeight: 1.05,
              letterSpacing: "-0.02em",
              display: "flex",
              flexWrap: "wrap",
            }}
          >
            <span>De Nederlandse thuisbasis</span>
            <span>&nbsp;voor&nbsp;</span>
            <span style={{ color: "#FFD60A" }}>Pokémon TCG</span>
            <span>.</span>
          </div>
        </div>
      </div>
    ),
    { ...size },
  );
}
