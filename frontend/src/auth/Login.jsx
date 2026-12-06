import React, { useState } from "react";
import {
  CalendarDays,
  Check,
  LogIn,
  ShieldCheck,
  Users,
} from "lucide-react";
import { supabase } from "../lib/supabase.js";
import "./AuthPremium.css";
import "../skeuomorphic.css";

const isValidRollNumber = (value) => /^24AFAID\d{3,}$/i.test(String(value || "").trim());

export default function Login({
  onLogin,
  onSwitch,
  loading: externalLoading = false,
  error: externalError = "",
  settings = {},
}) {
  const [rollDigits, setRollDigits] = useState("");
  const [hostMode, setHostMode] = useState(false);
  const rollNumber = `24AFAID${rollDigits.replace(/\D/g, "")}`;
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [localError, setLocalError] = useState("");

  const submit = async (event) => {
    event.preventDefault();
    setLocalError("");

    const enteredUsername = hostMode ? "host" : rollNumber;
    if ((!hostMode && !rollDigits.trim()) || !password) {
      setLocalError("Enter your roll number and password.");
      return;
    }

    if (!supabase) {
      setLocalError("Sign-in is temporarily unavailable. Please try again later.");
      return;
    }

    if (typeof onLogin !== "function") {
      setLocalError("Sign-in is not connected to the application.");
      return;
    }

    setBusy(true);
    try {
      /*
       * Keep existing privileged-account routing internal. Do not expose
       * its identifier or role in visible text, labels, or placeholders.
       */
      if (enteredUsername.toLowerCase() === "host") {
        const accountEmail = String(
          import.meta.env.VITE_AURA_HOST_EMAIL || ""
        ).trim();

        if (!accountEmail) {
          setLocalError("Sign-in is temporarily unavailable. Please try again later.");
          return;
        }

        const { data, error: signInError } =
          await supabase.auth.signInWithPassword({
            email: accountEmail,
            password,
          });

        if (signInError || !data?.user) {
          setLocalError(
            signInError?.message === "Invalid login credentials"
              ? "Incorrect username or password."
              : signInError?.message || "Unable to sign in. Please try again."
          );
          return;
        }

        if (
          String(data.user.email || "").toLowerCase() !==
          accountEmail.toLowerCase()
        ) {
          await supabase.auth.signOut();
          setLocalError("Unable to verify this account.");
          return;
        }

        await onLogin({
          role: "host",
          username: "host",
          name: "AURA Host",
          authUserId: data.user.id,
        });
        return;
      }

      const normalizedRoll = enteredUsername.toUpperCase();

      if (!isValidRollNumber(normalizedRoll)) {
        setLocalError(
          "Enter at least three roll-number digits after the fixed prefix."
        );
        return;
      }

      const { data: profileLookup, error: lookupError } = await supabase
        .from("student_profiles")
        .select("email, roll_number")
        .eq("roll_number", normalizedRoll)
        .maybeSingle();

      if (lookupError) {
        setLocalError("Unable to look up this account. Please try again.");
        return;
      }

      if (!profileLookup?.email) {
        setLocalError(
          "No account was found for this roll number. Create an account first."
        );
        return;
      }

      const { data, error: signInError } =
        await supabase.auth.signInWithPassword({
          email: String(profileLookup.email).trim().toLowerCase(),
          password,
        });

      if (signInError || !data?.user) {
        setLocalError(
          signInError?.message === "Invalid login credentials"
            ? "Incorrect roll number or password."
            : signInError?.message || "Sign-in failed. Please try again."
        );
        return;
      }

      const { data: studentProfile, error: profileError } = await supabase
        .from("student_profiles")
        .select("user_id, roll_number, full_name, email, section")
        .eq("user_id", data.user.id)
        .single();

      if (profileError || !studentProfile) {
        await supabase.auth.signOut();
        setLocalError(
          "Your account profile could not be loaded. Please contact support."
        );
        return;
      }

      await onLogin({
        role: "student",
        id: studentProfile.user_id,
        roll: studentProfile.roll_number,
        name: studentProfile.full_name,
        email: studentProfile.email,
        section: studentProfile.section,
      });
    } catch (err) {
      setLocalError(
        err?.message ||
          "Could not connect. Check your internet connection and try again."
      );
    } finally {
      setBusy(false);
    }
  };

  const isLoading = busy || externalLoading;

  return (
    <main className="aura-premium">
      <section className="aura-shell">
        <Showcase variant="login" />

        <section className="aura-auth-panel">
          <div className="aura-auth-inner">
            <div className="aura-auth-icon" aria-hidden="true">
              <LogIn size={23} />
            </div>

            <p className="aura-kicker">Your space awaits</p>
            <h2 className="aura-auth-title">Welcome back</h2>
            <p className="aura-auth-description">
              Sign in to continue to your student dashboard.
            </p>

            <div className="aura-tabs" role="tablist" aria-label="Account access">
              <button
                className="aura-tab active"
                type="button"
                role="tab"
                aria-selected="true"
              >
                Sign in
              </button>
              <button
                className="aura-tab"
                type="button"
                role="tab"
                aria-selected="false"
                onClick={() => onSwitch?.()}
              >
                Create account
              </button>
            </div>

            <form className="aura-form" onSubmit={submit} noValidate>
              {(localError || externalError) && (
                <div className="aura-message" role="alert">
                  {localError || externalError}
                </div>
              )}

              <label className="aura-field">
                <span className="aura-label">Student roll number</span>
                <span className="aura-input-wrap">
                  {!hostMode && <span className="aura-roll-prefix">24AFAID</span>}
                  <input
                    className="aura-input"
                    type="text"
                    value={rollDigits}
                    onChange={(event) =>
                      setRollDigits(hostMode ? event.target.value : event.target.value.replace(/\D/g, ""))
                    }
                    placeholder={hostMode ? "Host username" : "Enter roll number digits"}
                    autoComplete="username"
                    aria-label="Student roll number"
                    required
                  />
                </span>
              </label>
              <button className="aura-resend" type="button" onClick={() => { setHostMode((value) => !value); setRollDigits(""); }} aria-label="Toggle host login">
                {hostMode ? "Student sign in" : "Host sign in"}
              </button>

              <label className="aura-field">
                <span className="aura-label">Password</span>
                <span className="aura-input-wrap">
                  <span className="aura-input-icon" aria-hidden="true">
                    ⌑
                  </span>
                  <input
                    className="aura-input"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    aria-label="Password"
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
              </label>

              {/* Login deliberately has no email OTP / verification-code button. */}
              <button
                className="aura-primary"
                type="submit"
                disabled={isLoading}
              >
                <span>
                  <LogIn size={17} />
                  &nbsp;
                  {isLoading ? "Signing in…" : "Sign in to AURA"}
                </span>
                <span aria-hidden="true">⟶</span>
              </button>
            </form>

            <div className="aura-link-row">
              New to AURA Campus?
              <button
                className="aura-link"
                type="button"
                onClick={() => onSwitch?.()}
              >
                Create an account
              </button>
            </div>

            <div className="aura-security">
              <span className="aura-security-icon" aria-hidden="true">
                <ShieldCheck size={15} />
              </span>
              <span>
                Protected student access
                {settings.department
                  ? ` · ${settings.department}`
                  : " · Artificial Intelligence & Data Science"}
              </span>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}

export function Showcase({ variant = "login" }) {
  const registration = variant === "register";

  return (
    <section className="aura-showcase">
      <div className="aura-brand">
        <div className="aura-mark">A</div>
        <div>
          <div className="aura-brand-name">AURA</div>
          <div className="aura-brand-sub">CAMPUS</div>
        </div>
      </div>

      <div className="aura-promo">
        <div className="aura-eyebrow">
          <span className="aura-eyebrow-dot" />
          Smart campus · attendance
        </div>

        <h1>
          {registration ? (
            <>
              Your campus life,
              <br />
              <span className="aura-gradient-text">connected.</span>
            </>
          ) : (
            <>
              Welcome to a
              <br />
              <span className="aura-gradient-text">smarter campus.</span>
            </>
          )}
        </h1>

        <p>
          {registration
            ? "Create your student account and make every class count. Your attendance journey starts here."
            : "One secure space to track your classes, understand your attendance, and stay ahead."}
        </p>

        <div className="aura-feature-list">
          <div className="aura-feature">
            <div className="aura-feature-icon" aria-hidden="true">
              ♢
            </div>
            <div className="aura-feature-copy">
              <strong>Secure student access</strong>
              <span>Email verification</span>
            </div>
            <Check className="aura-check" size={17} />
          </div>

          <div className="aura-feature">
            <div className="aura-feature-icon cyan" aria-hidden="true">
              <CalendarDays size={19} />
            </div>
            <div className="aura-feature-copy">
              <strong>Attendance at a glance</strong>
              <span>Classes, percentages &amp; targets</span>
            </div>
            <Check className="aura-check" size={17} />
          </div>
        </div>
      </div>

      <footer className="aura-showcase-footer">
        <span>● Built for your academic journey</span>
        <span>© AURA Campus</span>
      </footer>
    </section>
  );
}
