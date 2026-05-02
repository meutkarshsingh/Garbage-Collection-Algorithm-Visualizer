import { useEffect, useState, useMemo } from "react";
import Particles, { initParticlesEngine } from "@tsparticles/react";
import { loadSlim } from "@tsparticles/slim";

export default function ParticleBackground() {
  const [init, setInit] = useState(false);

  useEffect(() => {
    initParticlesEngine(async (engine) => {
      await loadSlim(engine);
    }).then(() => {
      setInit(true);
    });
  }, []);

  const options = useMemo(
    () => ({
      background: {
        color: {
          value: "transparent",
        },
      },
      fpsLimit: 60,
      interactivity: {
        events: {
          onHover: {
            enable: true,
            mode: "parallax",
            parallax: {
              enable: true,
              force: 60,
              smooth: 10,
            },
          },
        },
      },
      particles: {
        color: {
          value: ["#00fff5", "#39ff14", "#bf5fff", "#ffb700", "#ffffff"],
        },
        links: {
          color: "#00fff5",
          distance: 110,
          enable: true,
          opacity: 0.15,
          width: 0.6,
        },
        move: {
          direction: "none",
          enable: true,
          outModes: {
            default: "bounce",
          },
          random: true,
          speed: 0.35,
          straight: false,
        },
        number: {
          density: {
            enable: true,
            area: 800,
          },
          value: 90,
        },
        opacity: {
          value: { min: 0.1, max: 0.6 },
          animation: {
            enable: true,
            speed: 1,
            minimumValue: 0.1,
          },
        },
        shape: {
          type: "circle",
        },
        size: {
          value: { min: 1, max: 3 },
        },
        shadow: {
          enable: true,
          color: "#00fff5",
          blur: 10,
        },
      },
      detectRetina: true,
    }),
    [],
  );

  if (!init) return null;

  return (
    <div className="fixed inset-0 z-0" style={{ opacity: 0.65 }}>
      <Particles id="tsparticles" options={options} className="h-full w-full" />
    </div>
  );
}
