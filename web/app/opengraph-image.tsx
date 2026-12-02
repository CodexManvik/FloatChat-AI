import { ImageResponse } from "next/og";
import { CMOCEAN } from "@/lib/colors";

export const alt = "FloatChat: ask the Indian Ocean anything";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The social preview card shown when the site is shared. */
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#0d0e10",
          color: "#ecedee",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18, fontSize: 34, fontWeight: 600 }}>
          <svg width="48" height="48" viewBox="0 0 24 24">
            <path d="M1.5 11h5M17.5 11h5" stroke="#ecedee" strokeOpacity="0.45" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M7 11h10v5.5a5 5 0 0 1-10 0z" fill="#ff5b1f" />
            <rect x="7" y="5.75" width="10" height="16" rx="5" fill="none" stroke="#ecedee" strokeWidth="1.5" />
            <path d="M12 1.25v4.5" stroke="#ecedee" strokeWidth="1.5" strokeLinecap="round" />
            <rect x="5.25" y="14.5" width="13.5" height="2.75" rx="1.375" fill="#ecedee" />
          </svg>
          FloatChat
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 84, fontWeight: 600, letterSpacing: -3, lineHeight: 1.02 }}>Ask the Indian Ocean anything.</div>
          <div style={{ fontSize: 32, color: "#a5aab2" }}>
            A year of real Argo float data. Plain-English questions, live SQL and search, every step shown.
          </div>
        </div>
        <div style={{ display: "flex", height: 10, borderRadius: 10, background: `linear-gradient(90deg, ${CMOCEAN.thermal.slice(1).join(",")})` }} />
      </div>
    ),
    size,
  );
}
