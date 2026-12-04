import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Box, ArrowLeft, Sparkles } from "lucide-react";
import "../styles/Auth.css";

export default function AuthLayout({ children }) {
  return (
    <div className="mxa-root mxa-immersive">
      {/* Full screen background */}
      <div className="mxa-full-background" />
      <div className="mxa-full-overlay" />
      <div className="mxa-full-glow" />

      {/* Animated particles */}
      <div className="mxa-full-particles">
        {Array.from({ length: 20 }, (_, i) => (
          <span
            key={i}
            style={{
              left: `${(i * 37) % 100}%`,
              top: `${(i * 23) % 100}%`,
              animationDelay: `${i * 0.5}s`,
            }}
          />
        ))}
      </div>

      {/* Logo */}
      <header className="mxa-full-header">
        <Link to="/" className="mxa-full-brand">
          <Box size={30} />
          Morphi<strong>X</strong>
        </Link>
      </header>

      {/* Text over background */}
      <motion.div
        className="mxa-full-content"
        initial={{ opacity: 0, x: -30 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.8 }}
      >
        <div className="mxa-full-eyebrow">
          <Sparkles size={15} />
          IMAGINATION WITHOUT LIMITS
        </div>

        <h1>
          Beyond
          <br />
          imagination.
          <br />
          <em>Beyond 3D.</em>
        </h1>

        <p>
          Create extraordinary worlds. Explore new dimensions. Transform
          imagination into reality.
        </p>
      </motion.div>

      {/* Transparent floating form */}
      <main className="mxa-full-form">
        <motion.div
          className="mxa-form-container"
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          {children}

          <Link to="/" className="mxa-full-back">
            <ArrowLeft size={15} />
            Back to home
          </Link>
        </motion.div>
      </main>

      <footer className="mxa-full-footer">
        <span>CREATE. EXPLORE. INTERACT.</span>
        <span>© {new Date().getFullYear()} MorphiX</span>
      </footer>
    </div>
  );
}
