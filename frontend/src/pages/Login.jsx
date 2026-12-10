import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  Sparkles,
} from "lucide-react";

import AuthLayout from "../components/AuthLayout";
import { loginUser, saveSession } from "../services/auth";

export default function Login() {
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const handleLogin = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (password.length < 8) {
      setError("Password must contain at least 8 characters.");
      return;
    }

    try {
      const data = await loginUser(email, password);
      saveSession(data, remember);
      navigate("/app/dashboard");
    } catch (err) {
      setError(err.message || "Login failed. Please try again.");
    }
  };

  return (
    <AuthLayout>
      <div className="mxa-form-badge">
        <Sparkles size={15} />
        YOUR CREATIVE WORKSPACE
      </div>

      <h2 className="mxa-title">
        Welcome <em>back.</em>
      </h2>

      <p className="mxa-subtitle">
        Sign in to continue your journey beyond dimensions.
      </p>

      <form className="mxa-form" onSubmit={handleLogin}>
        <div className="mxa-field">
          <label htmlFor="login-email">Email address</label>

          <div className="mxa-input">
            <Mail size={19} />

            <input
              id="login-email"
              type="email"
              placeholder="you@example.com"
              value={email}
              autoComplete="email"
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="mxa-field">
          <label htmlFor="login-password">Password</label>

          <div className="mxa-input">
            <LockKeyhole size={19} />

            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              placeholder="Enter your password"
              value={password}
              autoComplete="current-password"
              onChange={(e) => setPassword(e.target.value)}
              required
            />

            <button
              type="button"
              className="mxa-eye"
              aria-label={showPassword ? "Hide password" : "Show password"}
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
            </button>
          </div>
        </div>

        <div className="mxa-form-options">
          <label className="mxa-checkbox">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
            />
            Remember me
          </label>

          <button
            type="button"
            className="mxa-text-button"
            onClick={() => {
              setError("");
              setMessage(
                "Password recovery will be available after backend integration.",
              );
            }}
          >
            Forgot password?
          </button>
        </div>

        {error && (
          <div className="mxa-error" role="alert">
            <AlertCircle size={18} />
            {error}
          </div>
        )}

        {message && (
          <div className="mxa-message" role="status">
            {message}
          </div>
        )}

        <button className="mxa-submit" type="submit">
          Sign in to MorphiX
          <ArrowRight size={20} />
        </button>
      </form>

      <div className="mxa-divider">
        <span>NEW TO MORPHIX?</span>
      </div>

      <Link to="/register" className="mxa-secondary-button">
        Create an account
        <ArrowRight size={18} />
      </Link>

      <p className="mxa-bottom-note">
        Your imagination. Your workspace. Your universe.
      </p>
    </AuthLayout>
  );
}
