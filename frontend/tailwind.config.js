/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx,ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        display: ["Orbitron", "Space Grotesk", "sans-serif"],
        body: ["Manrope", "sans-serif"],
        code: ["JetBrains Mono", "monospace"],
      },
      colors: {
        neon: {
          cyan: "#00fff5",
          green: "#39ff14",
          amber: "#ffb700",
          purple: "#bf5fff",
          red: "#ff2d55",
        },
      },
      boxShadow: {
        glass: "0 10px 30px rgba(3,11,38,0.3)",
        "glow-cyan": "0 0 15px rgba(0,255,245,0.5), 0 0 30px rgba(0,255,245,0.25)",
        "glow-green": "0 0 15px rgba(57,255,20,0.5), 0 0 30px rgba(57,255,20,0.25)",
        "glow-amber": "0 0 15px rgba(255,183,0,0.5), 0 0 30px rgba(255,183,0,0.25)",
        "glow-purple": "0 0 15px rgba(191,95,255,0.5), 0 0 30px rgba(191,95,255,0.25)",
        "glow-red": "0 0 15px rgba(255,45,85,0.5), 0 0 30px rgba(255,45,85,0.25)",
      },
      animation: {
        "pulse-glow-cyan": "pulseGlowCyan 2.5s ease-in-out infinite",
        "pulse-glow-green": "pulseGlowGreen 2s ease-in-out infinite",
        "blink-amber": "blinkAmber 1.2s ease-in-out infinite",
        "shake-red": "shakeRed 0.4s ease-in-out infinite",
        "float-particle": "floatParticle 8s ease-in-out infinite",
        "fade-in-up": "fadeInUp 0.4s ease-out forwards",
        "slide-in-left": "slideInLeft 0.35s ease-out forwards",
        "flicker": "flicker 4s ease-in-out infinite",
        "spin-slow": "spin 8s linear infinite",
      },
      keyframes: {
        pulseGlowCyan: {
          "0%,100%": { boxShadow: "0 0 8px rgba(0,255,245,0.4), 0 0 20px rgba(0,255,245,0.2)" },
          "50%": { boxShadow: "0 0 20px rgba(0,255,245,0.8), 0 0 40px rgba(0,255,245,0.4)" },
        },
        pulseGlowGreen: {
          "0%,100%": { boxShadow: "0 0 8px rgba(57,255,20,0.4)" },
          "50%": { boxShadow: "0 0 20px rgba(57,255,20,0.8), 0 0 40px rgba(57,255,20,0.3)" },
        },
        blinkAmber: {
          "0%,100%": { opacity: "1" },
          "50%": { opacity: "0.35" },
        },
        shakeRed: {
          "0%,100%": { transform: "translateX(0)" },
          "25%": { transform: "translateX(-3px)" },
          "75%": { transform: "translateX(3px)" },
        },
        floatParticle: {
          "0%,100%": { transform: "translateY(0px) scale(1)", opacity: "0.7" },
          "33%": { transform: "translateY(-18px) scale(1.1)", opacity: "1" },
          "66%": { transform: "translateY(8px) scale(0.9)", opacity: "0.5" },
        },
        fadeInUp: {
          "0%": { opacity: "0", transform: "translateY(14px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        slideInLeft: {
          "0%": { opacity: "0", transform: "translateX(-20px)" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        flicker: {
          "0%,90%,100%": { opacity: "1" },
          "92%": { opacity: "0.6" },
          "94%": { opacity: "1" },
          "96%": { opacity: "0.7" },
        },
      },
    },
  },
  plugins: [],
};
