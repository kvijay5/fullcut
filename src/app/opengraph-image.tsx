import { ImageResponse } from "next/og";

export const alt = "Fullcut — Keep 100% of Your Brand Deals";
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
          backgroundColor: "#FAF9F6",
          color: "#111111",
          padding: "56px 64px",
          fontFamily: "system-ui, -apple-system, sans-serif",
        }}
      >
        {/* Top Row: 4-Square Brand Mark + Mono Tag */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "12px",
                backgroundColor: "#111111",
                padding: "9px",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  width: "100%",
                }}
              >
                <div
                  style={{
                    width: "13px",
                    height: "13px",
                    borderRadius: "3px",
                    backgroundColor: "#FDE047",
                  }}
                />
                <div
                  style={{
                    width: "13px",
                    height: "13px",
                    borderRadius: "3px",
                    backgroundColor: "#FF6B4A",
                  }}
                />
              </div>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  width: "100%",
                }}
              >
                <div
                  style={{
                    width: "13px",
                    height: "13px",
                    borderRadius: "3px",
                    backgroundColor: "#2DD4BF",
                  }}
                />
                <div
                  style={{
                    width: "13px",
                    height: "13px",
                    borderRadius: "3px",
                    backgroundColor: "#F472B6",
                  }}
                />
              </div>
            </div>
            <span
              style={{
                fontSize: "30px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
              }}
            >
              Fullcut
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              borderRadius: "9999px",
              border: "2px solid #111111",
              backgroundColor: "#FFFFFF",
              padding: "10px 22px",
              fontSize: "16px",
              fontWeight: 600,
              letterSpacing: "0.08em",
            }}
          >
            FOR SOLO YOUTUBERS & UGC CREATORS
          </div>
        </div>

        {/* Center Hero Headline */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "24px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              flexWrap: "wrap",
              gap: "18px",
              fontSize: "84px",
              fontWeight: 800,
              letterSpacing: "-0.04em",
              lineHeight: 1.05,
            }}
          >
            <span>Keep your</span>
            <span
              style={{
                display: "flex",
                alignItems: "center",
                borderRadius: "18px",
                border: "3px solid #111111",
                backgroundColor: "#FDE047",
                padding: "4px 24px 10px 24px",
              }}
            >
              full
            </span>
            <span
              style={{
                display: "flex",
                alignItems: "center",
                borderRadius: "18px",
                border: "3px solid #111111",
                backgroundColor: "#FF6B4A",
                padding: "4px 24px 10px 24px",
              }}
            >
              cut.
            </span>
          </div>

          <div
            style={{
              fontSize: "28px",
              lineHeight: 1.4,
              color: "#64646A",
              maxWidth: "960px",
            }}
          >
            Manage brand deals, check scary contracts in plain English, share a
            live media kit, and send polite invoice reminders—without giving a
            platform 5% of your sponsorships.
          </div>
        </div>

        {/* Bottom Mono Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "2px solid rgba(17, 17, 17, 0.14)",
            paddingTop: "24px",
            fontSize: "16px",
            fontWeight: 600,
            letterSpacing: "0.08em",
            color: "#111111",
          }}
        >
          <span>
            0% COMMISSION • CONTRACT GUARD • LIVE MEDIA KIT • AUTO INVOICE
            REMINDERS
          </span>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
