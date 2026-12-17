import { ImageResponse } from "next/og";

export const alt = "Research Homepage: a free website for your research";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "#ffffff",
          color: "#09090b",
        }}
      >
        <div style={{ fontSize: 36, color: "#15803d" }}>Research Homepage</div>
        <div style={{ fontSize: 92, fontWeight: 700, lineHeight: 1.05, marginTop: 24 }}>
          A free website for your research.
        </div>
        <div style={{ fontSize: 34, color: "#52525b", marginTop: 32 }}>
          Your papers come in from your ORCID iD. Hosted free, for good.
        </div>
      </div>
    ),
    size,
  );
}
