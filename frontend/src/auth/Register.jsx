import React, { useEffect, useState } from "react";
import {
  Check,
  ShieldCheck,
  UserPlus,
  Users,
  CircleUserRound,
  Mail,
  LockKeyhole,
} from "lucide-react";
import { supabase } from "../lib/supabase.js";
import {
  sendStudentOtp,
  verifyStudentOtp,
} from "../services/studentService.js";
import { Showcase } from "./Login.jsx";
import "./AuthPremium.css";

const isValidRollNumber = (value) => /^24AFAID\d{3,}$/i.test(String(value || "").trim());

const isValidEmail = (value) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || "").trim());

const sectionFromRoll = (value) => {
  const match = String(value || "").trim().toUpperCase().match(/(\d{3})$/);
  if (!match) return null;
  const number = Number(match[1]);
  if (number >= 1 && number <= 58) return "A";
  if (number >= 59 && number <= 114) return "B";
  return null;
};

export default function Register({
  onBack,
  onSwitch,
  onLogin,
  loading: externalLoading = false,
  error: externalError = "",
}) {
  const [fullName, setFullName] = useState("");
  const [rollDigits, setRollDigits] = useState("");
  const rollNumber = `24AFAID${rollDigits.replace(/\D/g, "")}`;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verified, setVerified] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [localError, setLocalError] = useState("");
  const [resendSeconds, setResendSeconds] = useState(0);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = setTimeout(() => setResendSeconds((value) => value - 1), 1000);
    return () => clearTimeout(timer);
  }, [resendSeconds]);

  const passwordStrong = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(password);

  const isBusy = busy || externalLoading;
  const switchToLogin = () => (onSwitch || onBack)?.();

  const resetOtp = () => {
    setOtp("");
    setOtpSent(false);
    setVerified(false);
    setMessage("");
    setLocalError("");
  };

  const sendOtp = async () => {
    setLocalError("");
    setMessage("");

    const normalizedRoll = rollNumber.trim().toUpperCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (!isValidRollNumber(normalizedRoll)) {
      setLocalError("Enter at least three digits after the fixed prefix.");
      return;
    }
    if (!fullName.trim()) {
      setLocalError("Enter your full name before verifying your email.");
      return;
    }
    if (!isValidEmail(normalizedEmail)) {
      setLocalError("Enter a valid email address.");
      return;
    }
    if (!supabase) {
      setLocalError("Registration is not configured. Check your application settings.");
      return;
    }

    setBusy(true);
    try {
      const result = await sendStudentOtp(normalizedEmail, normalizedRoll);
      if (!result?.success) {
        setLocalError(result?.message || "Could not send the verification code.");
        return;
      }
      setOtpSent(true);
      setResendSeconds(30);
      setVerified(false);
      setOtp("");
      setMessage("Verification code sent. Check your inbox and spam folder.");
    } catch (err) {
      setLocalError(err?.message || "Could not send the verification code.");
    } finally {
      setBusy(false);
    }
  };

  const verifyOtp = async () => {
    setLocalError("");
    setMessage("");

    if (!/^\d{6}$/.test(otp.trim())) {
      setLocalError("Enter the six-digit verification code.");
      return;
    }

    setBusy(true);
    try {
      const result = await verifyStudentOtp(
        email.trim().toLowerCase(),
        rollNumber.trim().toUpperCase(),
        otp.trim()
      );
      if (!result?.verified) {
        setLocalError(result?.message || "Verification failed. Check the code and try again.");
        return;
      }
      setVerified(true);
      setMessage("Email verified successfully. You can now create your account.");
    } catch (err) {
      setLocalError(err?.message || "Verification failed. Try again.");
    } finally {
      setBusy(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setLocalError("");
    setMessage("");

    const normalizedRoll = rollNumber.trim().toUpperCase();
    const normalizedEmail = email.trim().toLowerCase();

    if (!fullName.trim()) return setLocalError("Enter your full name.");
    if (!isValidRollNumber(normalizedRoll)) {
      return setLocalError("Enter a valid student roll number.");
    }
    if (!isValidEmail(normalizedEmail)) return setLocalError("Enter a valid email address.");
    if (!verified) return setLocalError("Verify your email before creating your account.");
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(password)) return setLocalError("Use 8+ characters with uppercase, lowercase, number and symbol.");
    if (!supabase) return setLocalError("Registration is not configured. Check your application settings.");

    setBusy(true);
    try {
      // This component uses the same student_profiles schema as the existing AURA login flow.
      const { data: existing, error: lookupError } = await supabase
        .from("student_profiles")
        .select("roll_number, email")
        .or(`roll_number.eq.${normalizedRoll},email.eq.${normalizedEmail}`)
        .maybeSingle();

      if (lookupError) throw lookupError;
      if (existing) {
        setLocalError(
          existing.roll_number === normalizedRoll
            ? "This roll number is already registered. Sign in instead."
            : "This email is already registered. Sign in instead."
        );
        return;
      }

      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: {
          data: {
            roll_number: normalizedRoll,
            full_name: fullName.trim(),
            section: sectionFromRoll(normalizedRoll),
            role: "student",
          },
        },
      });

      if (signUpError) throw signUpError;
      if (!signUpData?.user) {
        throw new Error("Supabase did not return a user account.");
      }

      // Supabase may return no session while email confirmation is enabled.
      // Do not claim registration is complete or try an unauthenticated profile insert.
      if (!signUpData.session) {
        setMessage(
          "Your Supabase account was created, but Supabase email confirmation is enabled. Complete its confirmation flow or disable that setting for this custom-OTP prototype, then sign in."
        );
        return;
      }

      const section = sectionFromRoll(normalizedRoll);
      const { data: profile, error: profileError } = await supabase
        .from("student_profiles")
        .insert({
          user_id: signUpData.user.id,
          roll_number: normalizedRoll,
          full_name: fullName.trim(),
          email: normalizedEmail,
          section,
        })
        .select()
        .single();

      if (profileError) {
        // Avoid leaving a partially authenticated user behind if profile creation fails.
        await supabase.auth.signOut();
        if (profileError.code === "23505") {
          throw new Error("This roll number or email is already registered.");
        }
        throw new Error(`Account was created, but the student profile could not be saved: ${profileError.message}`);
      }

      const sessionUser = {
        role: "student",
        id: signUpData.user.id,
        userId: signUpData.user.id,
        roll: normalizedRoll,
        roll_number: normalizedRoll,
        name: fullName.trim(),
        full_name: fullName.trim(),
        email: normalizedEmail,
        section,
        profile,
      };

      if (typeof onLogin === "function") {
        onLogin(sessionUser);
      } else {
        setMessage("Account created successfully. Please sign in.");
      }
    } catch (err) {
      setLocalError(err?.message || "Could not create your account. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="aura-premium">
      <section className="aura-shell">
        <Showcase variant="register" />
        <section className="aura-auth-panel register">
          <div className="aura-auth-inner">
            <div className="aura-auth-icon register-icon" aria-hidden="true">
              <UserPlus size={23} />
            </div>
            <p className="aura-kicker">Get started</p>
            <h2 className="aura-auth-title">Create your account</h2>
            <p className="aura-auth-description">Enter your details to join AURA Campus.</p>

            <div className="aura-tabs" role="tablist" aria-label="Account access">
              <button
                className="aura-tab"
                type="button"
                role="tab"
                aria-selected="false"
                onClick={switchToLogin}
              >
                Sign in
              </button>
              <button className="aura-tab active" type="button" role="tab" aria-selected="true">
                Create account
              </button>
            </div>

            <form className="aura-form aura-register-form" onSubmit={submit} noValidate>
              {(localError || externalError) && (
                <div className="aura-message" role="alert">{localError || externalError}</div>
              )}
              {message && (
                <div className={`aura-message ${verified ? "success" : ""}`} role="status">
                  {verified && <Check size={16} />}
                  <span>{message}</span>
                </div>
              )}

              <label className="aura-field">
                <span className="aura-label">Student roll number</span>
                <span className="aura-input-wrap">
                  <span className="aura-roll-prefix">24AFAID</span>
                  <input
                    className="aura-input"
                    value={rollDigits}
                    onChange={(event) => {
                      setRollDigits(event.target.value.replace(/\D/g, ""));
                      resetOtp();
                    }}
                    placeholder="Enter roll number digits"
                    autoComplete="username"
                    required
                  />
                </span>
                <small className="aura-field-hint">Prefix is fixed. Enter only the digits of your roll number.</small>
              </label>

              <label className="aura-field">
                <span className="aura-label">Full name</span>
                <span className="aura-input-wrap">
                  <span className="aura-input-icon"><CircleUserRound size={17} /></span>
                  <input
                    className="aura-input"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Enter your full name"
                    autoComplete="name"
                    required
                  />
                </span>
              </label>

              <label className="aura-field">
                <span className="aura-label">Email address</span>
                <span className="aura-input-wrap">
                  <span className="aura-input-icon">@</span>
                  <input
                    className="aura-input"
                    type="email"
                    value={email}
                    onChange={(event) => {
                      setEmail(event.target.value);
                      resetOtp();
                    }}
                    placeholder="only Enter Email Address"
                    autoComplete="email"
                    required
                  />
                </span>
              </label>

              <div className={`aura-verify-card ${verified ? "verified" : ""}`}>
                <span className="aura-verify-icon">
                  {verified ? <Check size={20} /> : <ShieldCheck size={20} />}
                </span>
                <div className="aura-verify-copy">
                  <strong>
                    {verified ? "Email verified" : otpSent ? "Verification code sent" : "Verify your email"}
                  </strong>
                  <span>
                    {verified
                      ? "Your email address has been confirmed."
                      : otpSent
                        ? "Enter the six-digit code sent to your email."
                        : "A one-time code confirms this email belongs to you."}
                  </span>
                </div>
              </div>

              {otpSent && !verified && (
                <label className="aura-field">
                  <span className="aura-label">6-digit verification code</span>
                  <span className="aura-input-wrap">
                    <span className="aura-input-icon"><ShieldCheck size={17} /></span>
                    <input
                      className="aura-input"
                      value={otp}
                      onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="000000"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      required
                    />
                  </span>
                </label>
              )}
              {otpSent && !verified && (
                <button className="aura-resend" type="button" onClick={sendOtp} disabled={isBusy || resendSeconds > 0}>
                  {resendSeconds > 0 ? `Resend code in ${resendSeconds}s` : "Resend verification code"}
                </button>
              )}

              <label className="aura-field">
                <span className="aura-label">Password</span>
                <span className="aura-input-wrap">
                  <span className="aura-input-icon"><LockKeyhole size={16} /></span>
                  <input
                    className="aura-input"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Create a strong password (8+ characters)"
                    autoComplete="new-password"
                    required
                  />
                  <button
                    className="aura-input-action"
                    type="button"
                    onClick={() => setShowPassword((value) => !value)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? "Hide" : "Show"}
                  </button>
                </span>
                <small className={`aura-field-hint ${passwordStrong ? "password-strong" : ""}`}>
                  {passwordStrong ? "Strong password ✓" : "8+ characters with uppercase, lowercase, number and symbol."}
                </small>
              </label>

              {!verified && (
                <button
                  className="aura-verify-button"
                  type="button"
                  onClick={otpSent ? verifyOtp : sendOtp}
                  disabled={isBusy}
                >
                  {isBusy ? <span className="aura-spinner" /> : <ShieldCheck size={17} />}
                  {isBusy ? "Please wait…" : otpSent ? "Verify email code" : "Send verification code"}
                  <span>→</span>
                </button>
              )}

              {verified && (
                <button className="aura-primary" type="submit" disabled={isBusy}>
                  <span><UserPlus size={17} />&nbsp; {isBusy ? "Creating account…" : "Create student account"}</span>
                  <span aria-hidden="true">⟶</span>
                </button>
              )}
            </form>

            <div className="aura-link-row">
              Already have an account?
              <button className="aura-link" type="button" onClick={switchToLogin}>Sign in</button>
            </div>
            <div className="aura-security">
              <span className="aura-security-icon"><ShieldCheck size={15} /></span>
              <span>Protected student access</span>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}
