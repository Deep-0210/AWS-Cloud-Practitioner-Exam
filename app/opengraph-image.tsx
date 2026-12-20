import { ImageResponse } from "next/og";

export const alt = "AWS Cloud Practitioner Practice Tests (CLF-C02)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#0b1120",
          backgroundImage: "linear-gradient(135deg, #0b1120 0%, #131c31 65%, #1e293b 100%)",
          color: "#f8fafc",
          padding: "64px",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
          }}
        >
          <div
            style={{
              width: "60px",
              height: "60px",
              borderRadius: "16px",
              backgroundColor: "#ff9900",
              color: "#1a2332",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "24px",
              fontWeight: 800,
            }}
          >
            AWS
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "26px", fontWeight: 700, color: "#ff9900" }}>
              CLF-C02 Study Hub
            </span>
            <span style={{ fontSize: "18px", color: "#94a3b8" }}>
              deep-aws-cloud-practitioner.vercel.app
            </span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div style={{ display: "flex", flexWrap: "wrap", fontSize: "56px", fontWeight: 800, lineHeight: 1.15 }}>
            <span style={{ marginRight: "14px" }}>AWS Cloud Practitioner</span>
            <span style={{ color: "#ff9900" }}>Practice Exams</span>
          </div>
          <div style={{ display: "flex", fontSize: "25px", color: "#cbd5e1", lineHeight: 1.4 }}>
            23 Full-Length Mock Tests · 14 Topic Drills · 1,100+ Verified Questions · Revision Notes
          </div>
        </div>

        <div style={{ display: "flex", gap: "16px" }}>
          {["Exam & Practice Modes", "Instant Explanations", "Domain Analytics", "Free · No Sign-up"].map(
            (badge) => (
              <div
                key={badge}
                style={{
                  display: "flex",
                  padding: "12px 20px",
                  borderRadius: "12px",
                  backgroundColor: "#131c31",
                  border: "1px solid #334155",
                  fontSize: "18px",
                  color: "#e2e8f0",
                  fontWeight: 600,
                }}
              >
                {badge}
              </div>
            )
          )}
        </div>
      </div>
    ),
    { ...size }
  );
}
