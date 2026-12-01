/** Arte das prévias de link (WhatsApp, Instagram, LinkedIn). Usada por opengraph-image. */
export const OG_SIZE = { width: 1200, height: 630 };

export function ogCard(title: string, sub: string, foot: string) {
  return (
    <div style={{ width: "100%", height: "100%", display: "flex", background: "#07080a", color: "#e9ebee", fontFamily: "sans-serif" }}>
      <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", padding: "64px 0 56px 72px", width: 720 }}>
        <div style={{ fontSize: 34, fontWeight: 600, letterSpacing: -1 }}>Larlink</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
          <div style={{ fontSize: title.length > 40 ? 56 : 68, lineHeight: 1.04, letterSpacing: -2 }}>{title}</div>
          <div style={{ fontSize: 28, color: "#8b9099", lineHeight: 1.3 }}>{sub}</div>
        </div>
        <div style={{ fontSize: 22, color: "#8b9099" }}>{foot}</div>
      </div>
      <div style={{ display: "flex", flex: 1, padding: "70px 90px 0 30px" }}>
        <div
          style={{
            flex: 1,
            background: "linear-gradient(90deg, #2a2e35 0%, #d9dde3 44%, #ffffff 50%, #8d939c 58%, #15171b 100%)",
          }}
        />
      </div>
    </div>
  );
}
