import { useRef } from "react";
import { Link, useLocation } from "react-router-dom";
import { Box, ArrowLeft } from "lucide-react";

import "../styles/Auth.css";

// ============================================
// INTERACTIVE GUITAR STRINGS
// ============================================

function GuitarStrings() {
  return (
    <svg
      className="mx-guitar-playable"
      viewBox="0 0 1142 762"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
    >
      {Array.from({ length: 6 }, (_, i) => {
        const x1 = 475 + i * 19;
        const y1 = 240 - i * 12;

        const x2 = 815 + i * 25;
        const y2 = 580 - i * 12;

        const cx = (x1 + x2) / 2;
        const cy = (y1 + y2) / 2;

        const length = Math.hypot(
          x2 - x1,
          y2 - y1
        );

        const nx = -(y2 - y1) / length;
        const ny = (x2 - x1) / length;

        const curve = (amount) =>
          `M ${x1} ${y1} Q ${
            cx + nx * amount
          } ${cy + ny * amount} ${x2} ${y2}`;

        const trigger = (event) => {
          if (
            window.matchMedia(
              "(prefers-reduced-motion: reduce)"
            ).matches
          ) {
            return;
          }

          const group = event.currentTarget;

          group
            .querySelectorAll("animate")
            .forEach((animation) => {
              animation.beginElement?.();
            });
        };

        return (
          <g
            key={i}
            className="mx-playable-string"
            onPointerEnter={trigger}
            onPointerDown={trigger}
          >
            {/* Invisible interactive string area */}

            <path
              d={curve(0)}
              className="mx-string-hit"
            />

            {/* Animated metallic string */}

            <path
              d={curve(0)}
              className="mx-string-vibration"
              opacity="0"
            >
              <animate
                attributeName="d"
                begin="indefinite"
                dur="0.85s"
                restart="always"
                values={[
                  curve(0),
                  curve(13),
                  curve(-11),
                  curve(9),
                  curve(-7),
                  curve(5),
                  curve(-3),
                  curve(1),
                  curve(0),
                ].join(";")}
                fill="remove"
              />

              <animate
                attributeName="opacity"
                begin="indefinite"
                dur="0.85s"
                restart="always"
                values="0;1;0.9;0.6;0"
                fill="remove"
              />
            </path>
          </g>
        );
      })}
    </svg>
  );
}

// ============================================
// MORPHIX AUTHENTICATION LAYOUT
// ============================================

export default function AuthLayout({ children }) {
  const { pathname } = useLocation();

  const isRegister = pathname === "/register";

  const pageRef = useRef(null);

  // ==========================================
  // MOUSE PARALLAX
  // ==========================================

  const handleMouseMove = (e) => {
    const page = pageRef.current;

    if (!page) return;

    const rect = page.getBoundingClientRect();

    const x =
      (e.clientX - rect.left) / rect.width - 0.5;

    const y =
      (e.clientY - rect.top) / rect.height - 0.5;

    page.style.setProperty(
      "--mouse-x",
      `${x * 22}px`
    );

    page.style.setProperty(
      "--mouse-y",
      `${y * 22}px`
    );
  };

  const resetMouse = () => {
    pageRef.current?.style.setProperty(
      "--mouse-x",
      "0px"
    );

    pageRef.current?.style.setProperty(
      "--mouse-y",
      "0px"
    );
  };

  return (
    <main
      ref={pageRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={resetMouse}
      className={`mxa-page mx-dimensional-auth mx-guitar-auth ${
        isRegister
          ? "mxa-register-page"
          : "mxa-login-page"
      }`}
    >
      {/* ====================================
          CINEMATIC GUITAR BACKGROUND
      ==================================== */}

      <div
        className="mx-guitar-background"
        aria-hidden="true"
      >
        {/* Original guitar photograph */}

        <div className="mx-guitar-image" />

        {/* Interactive guitar strings */}

        <GuitarStrings />

        {/* Background blending */}

        <div className="mx-guitar-gradient" />

        {/* Golden ambient lighting */}

        <div className="mx-guitar-ambient" />

        {/* Cinematic light movement */}

        <div className="mx-guitar-sweep" />

        {/* Edge shading */}

        <div className="mx-guitar-vignette" />

        {/* Subtle background particles */}

        <div className="mx-guitar-particles">
          {Array.from({ length: 24 }, (_, i) => (
            <span
              key={i}
              style={{
                "--x": `${(i * 37 + 13) % 100}%`,
                "--y": `${(i * 23 + 17) % 100}%`,
                "--delay": `${i * -0.8}s`,
                "--duration": `${8 + (i % 7)}s`,
                "--size": `${1 + (i % 3)}px`,
              }}
            />
          ))}
        </div>
      </div>

      {/* ====================================
          LEFT VISUAL SECTION
      ==================================== */}

      <section className="mx-guitar-visual">
        <header className="mx-dimensional-header">
          <Link
            to="/"
            className="mx-dimensional-brand"
          >
            <Box
              size={30}
              strokeWidth={1.5}
            />

            <span>
              Morphi<b>X</b>
            </span>
          </Link>

          <Link
            to="/"
            className="mx-dimensional-back"
          >
            <ArrowLeft size={15} />

            Back to home
          </Link>
        </header>

        {/* Premium typography */}

        <div className="mx-guitar-caption">
          <div className="mx-guitar-caption-tag">
            <span className="mx-guitar-status" />

            IMAGINE. DESIGN. CREATE.
          </div>

          <h2>
            Ideas into <em>reality.</em>
          </h2>

          <p>
            A new dimension of digital creativity.
          </p>

          <div className="mx-guitar-caption-line" />
        </div>

        <div className="mx-guitar-index">
          <span>01</span>

          <i />

          <span>THE CREATIVE SERIES</span>
        </div>
      </section>

      {/* ====================================
          RIGHT AUTHENTICATION SECTION
      ==================================== */}

      <section
        className="
          mxa-panel
          mx-dimensional-panel
          mx-guitar-panel
        "
      >
        <div
          className="
            mxa-form-container
            mx-dimensional-form
          "
          key={pathname}
        >
          {children}
        </div>

        <footer className="mx-dimensional-footer">
          <span>© 2026 MorphiX</span>

          <span>Beyond Dimensions.</span>
        </footer>
      </section>
    </main>
  );
}