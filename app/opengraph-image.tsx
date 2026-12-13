import { ImageResponse } from "next/og"

export const alt = "White 80 — daily pre-market brief"
export const size = { width: 1200, height: 630 }
export const contentType = "image/png"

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
          backgroundColor: "#0a0a0a",
          color: "#f4f0e6",
          padding: "72px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center" }}>
          <div style={{ width: 28, height: 28, backgroundColor: "#c8ff00", marginRight: 18 }} />
          <div style={{ fontSize: 32, letterSpacing: 6, color: "#c8ff00" }}>WHITE 80</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 78, lineHeight: 1.02 }}>Daily pre-market brief</div>
          <div style={{ marginTop: 28, fontSize: 30, color: "#a39e90" }}>
            Source-linked research before the open.
          </div>
        </div>
      </div>
    ),
    { ...size },
  )
}
