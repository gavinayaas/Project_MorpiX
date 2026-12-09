import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Mail,
  LockKeyhole,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  CheckCircle2,
  Circle,
  AlertCircle,
} from "lucide-react";

import AuthLayout from "../components/AuthLayout";
import { registerUser, saveSession } from "../services/auth";

export default function Register() {
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const rules = [
    {
      label: "At least 8 characters",
      valid: password.length >= 8,
    },
    {
      label: "Uppercase letter",
      valid: /[A-Z]/.test(password),
    },
    {
      label: "Lowercase letter",
      valid: /[a-z]/.test(password),
    },
    {
      label: "At least one number",
      valid: /[0-9]/.test(password),
    },
    {
      label: "Special character",
      valid: /[^A-Za-z0-9\s]/.test(password),
    },
  ];

  const strength = rules.filter((rule) => rule.valid).length;

  const strengthLabel = [
    "Enter password",
    "Very weak",
    "Weak",
    "Fair",
    "Strong",
    "Excellent",
  ][strength];

  const handleRegister = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (name.trim().length < 2) {
      setError("Please enter your full name.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setError("Please enter a valid email address.");
      return;
    }

    if (strength !== 5) {
      setError("Please satisfy all password requirements.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    try {
      const data = await registerUser(name.trim(), email, password);
      saveSession(data);
      navigate("/app/dashboard");
    } catch (err) {
      setError(err.message || "Registration failed. Please try again.");
    }
  };

  return (
    <AuthLayout>
      <div className="mxa-form-badge">
        <Sparkles size={15} />
        BEGIN YOUR CREATIVE JOURNEY
      </div>

      <h2 className="mxa-title">
        Create your <em>universe.</em>
      </h2>

      <p className="mxa-subtitle">
        Join MorphiX and bring your imagination to life.
      </p>

      <form className="mxa-form" onSubmit={handleRegister}>
        <div className="mxa-field">
          <label htmlFor="register-name">Full name</label>

          <div className="mxa-input">
            <User size={19} />

            <input
              id="register-name"
              type="text"
              placeholder="Enter your full name"
              value={name}
              autoComplete="name"
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>
        </div>

        <div className="mxa-field">
          <label htmlFor="register-email">Email address</label>

          <div className="mxa-input">
            <Mail size={19} />

            <input
              id="register-email"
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
          <label htmlFor="register-password">Password</label>

          <div className="mxa-input">
            <LockKeyhole size={19} />

            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              placeholder="Create a strong password"
              value={password}
              autoComplete="new-password"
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

        {password && (
          <div className="mxa-strength">
            <div className="mxa-strength-header">
              <span>Password strength</span>
              <strong>{strengthLabel}</strong>
            </div>

            <div className="mxa-strength-bars">
              {[1, 2, 3, 4, 5].map((number) => (
                <div
                  key={number}
                  className={number <= strength ? "active" : ""}
                  style={{
                    "--strength-color":
                      strength < 3
                        ? "#ef4444"
                        : strength < 5
                          ? "#ff7800"
                          : "#16a34a",
                  }}
                />
              ))}
            </div>

            <div className="mxa-password-rules">
              {rules.map((rule) => (
                <div key={rule.label} className={rule.valid ? "valid" : ""}>
                  {rule.valid ? (
                    <CheckCircle2 size={14} />
                  ) : (
                    <Circle size={14} />
                  )}
                  {rule.label}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="mxa-field">
          <label htmlFor="confirm-password">Confirm password</label>

          <div className="mxa-input">
            <LockKeyhole size={19} />

            <input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              placeholder="Confirm your password"
              value={confirmPassword}
              autoComplete="new-password"
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />

            {confirmPassword && password === confirmPassword && (
              <CheckCircle2 size={19} color="#16a34a" />
            )}
          </div>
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

        <button type="submit" className="mxa-submit">
          Create my account
          <ArrowRight size={20} />
        </button>
      </form>

      <p className="mxa-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
