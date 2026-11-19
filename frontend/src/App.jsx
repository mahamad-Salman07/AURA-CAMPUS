import React, { useEffect, useMemo, useState } from "react";
import "./auth/AuthPremium.css";
import "./auth/Auth.css";
import OpeningAnimation from "./auth/OpeningAnimation.jsx";

import Dashboard from "./Dashboard.jsx";
import { supabase } from "./lib/supabase.js";
import { sendStudentOtp, verifyStudentOtp } from "./services/studentService.js";

import {

  CalendarDays,

  BookOpen,

  FlaskConical,

  Check,

  ChevronLeft,

  ChevronRight,

  CircleUserRound,

  Clock3,

  GraduationCap,

  LayoutDashboard,

  LogIn,

  LogOut,

  Menu,

  Settings,

  ShieldCheck,

  UserPlus,

  Users,

  X,

} from "lucide-react";

import { SECTION_A, SECTION_B, START_DATE, END_DATE, HOLIDAYS } from "./data/timetable";

const STORAGE_KEYS = {

  session: "aura_session",

  students: "aura_students",

  attendance: "aura_attendance",

  timetable: "aura_timetable",

  holidays: "aura_holidays",

  settings: "aura_settings",

};

/* =========================================================

   DEFAULT DATA

\\========================================================= */

const DEFAULT_SETTINGS = {

  college: "Annamacharya University",

  campus: "Rajampet",

  department: "Artificial Intelligence & Data Science",

  year: "3rd Year",

  sectionAStart: "24AFAID001",

  sectionAEnd: "24AFAID058",

  sectionBStart: "24AFAID059",

  sectionBEnd: "24AFAID114",

  dataEndDate: "2026-11-03",

};

const DEFAULT_TIMETABLE = {

  A: {

    Monday: SECTION_A.Mon || [],

    Tuesday: SECTION_A.Tue || [],

    Wednesday: SECTION_A.Wed || [],

    Thursday: SECTION_A.Thu || [],

    Friday: SECTION_A.Fri || [],

    Saturday: SECTION_A.Sat || [],

    Sunday: [],

  },

  B: {

    Monday: SECTION_B.Mon || [],

    Tuesday: SECTION_B.Tue || [],

    Wednesday: SECTION_B.Wed || [],

    Thursday: SECTION_B.Thu || [],

    Friday: SECTION_B.Fri || [],

    Saturday: SECTION_B.Sat || [],

    Sunday: [],

  },

};

const TIMETABLE_VERSION = "2026-10-09-v5";

function isPlaceholderTimetable(value) {

  const text = JSON.stringify(value || {});

  return /"Subject"|"Lab"|"09:00"/.test(text);

}

function hasUsableSectionTimetable(value) {

  return Boolean(

    value && value.A && value.B &&

    Array.isArray(value.A.Monday) &&

    Array.isArray(value.B.Monday)

  );

}

function getInitialTimetable() {

  try {

    const version = localStorage.getItem("aura_timetable_version");

    const stored = readStorage(STORAGE_KEYS.timetable, null);

    if (version === TIMETABLE_VERSION && hasUsableSectionTimetable(stored) && !isPlaceholderTimetable(stored)) {

      return stored;

    }

    localStorage.setItem("aura_timetable_version", TIMETABLE_VERSION);

    writeStorage(STORAGE_KEYS.timetable, DEFAULT_TIMETABLE);

    return DEFAULT_TIMETABLE;

  } catch {

    return DEFAULT_TIMETABLE;

  }

}

/* =========================================================

   HELPERS

\\========================================================= */

function readStorage(key, fallback) {

  try {

    const value = localStorage.getItem(key);

    return value ? JSON.parse(value) : fallback;

  } catch {

    return fallback;

  }

}

function writeStorage(key, value) {

  try {

    localStorage.setItem(key, JSON.stringify(value));

  } catch {

    // Ignore localStorage failures.

  }

}

function studentAuthEmail(rollNumber) {
  // Students authenticate with their roll number; this internal address is not a real inbox.
  return `${String(rollNumber).trim().toLowerCase()}@students.aura.local`;
}

function formatDate(date) {

  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;

}

function parseDate(value) {

  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ""))) {

    return new Date();

  }

  const [year, month, day] = value.split("-").map(Number);

  const date = new Date(year, month - 1, day);

  return Number.isNaN(date.getTime()) ? new Date() : date;

}

function formatLongDate(value) {

  return parseDate(value).toLocaleDateString("en-IN", {

    weekday: "long",

    day: "numeric",

    month: "long",

    year: "numeric",

  });

}

function getDayName(value) {

  return parseDate(value).toLocaleDateString("en-US", {

    weekday: "long",

  });

}

function isWeekend(value) {

  const day = parseDate(value).getDay();

  return day === 0 || day === 6;

}

function getInitials(name = "") {

  return name

    .split(" ")

    .filter(Boolean)

    .slice(0, 2)

    .map((part) => part[0])

    .join("")

    .toUpperCase();

}

function isValidRollNumber(roll) {

  return /^24AFAID(00[1-9]|0[1-5][0-9]|0[6-9][0-9]|1[0-1][0-4])$/.test(

    roll

  );

}

function getSectionFromRoll(roll) {

  if (!isValidRollNumber(roll)) return null;

  const number = Number(roll.slice(-3));

  if (number >= 1 && number <= 58) return "A";

  if (number >= 59 && number <= 114) return "B";

  return null;

}

function calculateAttendance(records = {}) {

  const values = Object.values(records).filter(

    (value) => value === "present" || value === "absent"

  );

  const total = values.length;

  const present = values.filter((value) => value === "present").length;

  return {

    total,

    present,

    absent: total - present,

    percentage: total ? Number(((present / total) * 100).toFixed(2)) : 0,

  };

}

function getPrediction(records = {}, target = 75) {

  const { total, present } = calculateAttendance(records);

  if (!total) {

    return {

      percentage: 0,

      message: "No attendance data yet.",

    };

  }

  const current = (present / total) * 100;

  if (current >= target) {

    return {

      percentage: Math.round(current),

      message: "You are currently above the target.",

    };

  }

  const needed = Math.ceil(

    (target * total - 100 * present) / (100 - target)

  );

  return {

    percentage: Math.round(current),

    message:

      needed > 0

        ? `Attend the next ${needed} class${needed === 1 ? "" : "es"} to reach ${target}%.`

        : `Keep attending classes to maintain ${target}%.`,

  };

}

function makeId(prefix = "id") {

  return `${prefix}_${Date.now()}_${Math.random()

    .toString(36)

    .slice(2, 8)}`;

}

/* =========================================================

   APP

\\========================================================= */

export default function App() {

  // Show the cinematic AURA intro once on each page load (4 seconds).
  const [showOpeningAnimation, setShowOpeningAnimation] = useState(true);

  // Authentication is restored only from a real Supabase session.
  const [session, setSession] = useState(null);

  const [students, setStudents] = useState([]);

  const [attendance, setAttendance] = useState(() =>

    readStorage(STORAGE_KEYS.attendance, {})

  );

  const [timetable, setTimetable] = useState(() => getInitialTimetable());

  const [holidays, setHolidays] = useState(() =>

    readStorage(STORAGE_KEYS.holidays, [])

  );

  const [settings, setSettings] = useState(() =>

    readStorage(STORAGE_KEYS.settings, DEFAULT_SETTINGS)

  );

  useEffect(() => {
    // Do not trust old local sessions; authentication must come from Supabase.
    // Keep any legacy student data untouched until it can be safely migrated.
  }, []);

  useEffect(() => {
    if (!supabase) return undefined;
    let active = true;

    const applyAuthSession = async (authSession) => {
      if (!active || !authSession?.user) return;
      const hostEmail = String(import.meta.env.VITE_AURA_HOST_EMAIL || "").trim().toLowerCase();
      const signedInEmail = String(authSession.user.email || "").trim().toLowerCase();
      if (hostEmail && signedInEmail === hostEmail) {
        setSession({ role: "host", username: "host", name: "AURA Host", authUserId: authSession.user.id });
        return;
      }
      const { data: profile, error } = await supabase
        .from("student_profiles")
        .select("user_id, roll_number, full_name, email, section")
        .eq("user_id", authSession.user.id)
        .maybeSingle();
      if (!active) return;
      if (!error && profile) {
        const student = { id: profile.user_id, roll: profile.roll_number, name: profile.full_name, email: profile.email, section: profile.section };
        setStudents((current) => [...current.filter((item) => item.roll !== student.roll), student]);
        setSession({ role: "student", id: student.id, roll: student.roll, name: student.name, section: student.section });
        return;
      }
      await supabase.auth.signOut();
      if (active) setSession(null);
    };

    const restoreSession = async () => {
      const { data, error } = await supabase.auth.getSession();
      if (active && !error && data.session) await applyAuthSession(data.session);
    };
    restoreSession();
    const { data: authListener } = supabase.auth.onAuthStateChange((event, authSession) => {
      // Do not query the profile on SIGNED_IN: registration inserts the profile
      // immediately after Supabase creates the auth user.
      if (event === "SIGNED_OUT" && active) setSession(null);
      if (event === "TOKEN_REFRESHED" && authSession) {
        Promise.resolve().then(() => applyAuthSession(authSession));
      }
    });
    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (!supabase) return;
    let active = true;
    const loadRegisteredStudents = async () => {
      const { data, error } = await supabase
        .from("student_profiles")
        .select("id, user_id, roll_number, full_name, email, section")
        .order("roll_number");
      if (active && !error && Array.isArray(data)) {
        setStudents(data.map((row) => ({
          id: row.user_id || row.id,
          roll: row.roll_number,
          name: row.full_name,
          email: row.email,
          section: row.section,
        })));
      }
    };
    loadRegisteredStudents();
    return () => { active = false; };
  }, [session]);

  // Student accounts are stored in Supabase, never in browser localStorage.
  // Other app preferences/attendance may still use localStorage until separately migrated.


  useEffect(() => {

    writeStorage(STORAGE_KEYS.attendance, attendance);

  }, [attendance]);

  useEffect(() => {

    writeStorage(STORAGE_KEYS.timetable, timetable);

  }, [timetable]);

  useEffect(() => {

    writeStorage(STORAGE_KEYS.holidays, holidays);

  }, [holidays]);

  useEffect(() => {

    writeStorage(STORAGE_KEYS.settings, settings);

  }, [settings]);

  const logout = async () => {
    if (supabase) await supabase.auth.signOut();
    localStorage.removeItem(STORAGE_KEYS.session);
    setSession(null);
  };

  // Render the intro before auth/dashboard UI; all hooks remain above this branch.
  if (showOpeningAnimation) {
    return <OpeningAnimation duration={4000} onComplete={() => setShowOpeningAnimation(false)} />;
  }

  if (!session) {

    return (

      <AuthScreen

        students={students}

        setStudents={setStudents}

        onLogin={setSession}

        settings={settings}

      />

    );

  }

  if (session.role === "host") {

    return (

      <HostApp

        session={session}

        onLogout={logout}

        students={students}

        setStudents={setStudents}

        timetable={timetable}

        setTimetable={setTimetable}

        holidays={holidays}

        setHolidays={setHolidays}

        settings={settings}

        setSettings={setSettings}

      />

    );

  }

  return (

    <StudentApp

      session={session}

      onLogout={logout}

      attendance={attendance}

      setAttendance={setAttendance}

      timetable={timetable}

      holidays={holidays}

      settings={settings}

    />

  );

}

/* =========================================================

   AUTH

\\========================================================= */

function AuthScreen({

  students,

  setStudents,

  onLogin,

  settings,

}) {

  const [isRegister, setIsRegister] = useState(false);

  const [roll, setRoll] = useState("");

  const [name, setName] = useState("");

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  const [password, setPassword] = useState("");

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const username = roll.trim().toLowerCase();
    if (username === "host") {
      const hostEmail = String(import.meta.env.VITE_AURA_HOST_EMAIL || "").trim();
      if (isRegister) {
        setError("Host registration is disabled. Use the existing Host account.");
        return;
      }
      if (!supabase) {
        setError("Supabase is not configured. Add VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, and VITE_AURA_HOST_EMAIL to your frontend .env file, then restart the dev server.");
        return;
      }
      if (!hostEmail) {
        setError("VITE_AURA_HOST_EMAIL is missing from your .env file.");
        return;
      }

      setIsSubmitting(true);
      try {
        const { data, error: authError } = await supabase.auth.signInWithPassword({
          email: hostEmail,
          password,
        });
        if (authError || !data.user) {
          setError(authError?.message === "Invalid login credentials"
            ? "Invalid Host username or password. Check the Host account in Supabase Authentication."
            : authError?.message || "Host sign-in failed. Please try again.");
          return;
        }
        if (String(data.user.email || "").toLowerCase() !== hostEmail.toLowerCase()) {
          await supabase.auth.signOut();
          setError("This Supabase account is not configured as the AURA Host account.");
          return;
        }
        onLogin({
          role: "host",
          username: "host",
          name: "AURA Host",
          authUserId: data.user.id,
        });
      } catch {
        setError("Could not connect to Supabase. Check your internet connection and project settings.");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    const normalizedRoll = roll.trim().toUpperCase();

    if (!isValidRollNumber(normalizedRoll)) {

      setError("Enter a valid roll number from 24AFAID001 to 24AFAID114.");

      return;

    }

    if (!supabase) {
      setError("Supabase is not configured. Check VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env, then restart Vite.");
      return;
    }

    setIsSubmitting(true);
    try {
      const authEmail = studentAuthEmail(normalizedRoll);

      if (isRegister) {
        if (!name.trim()) {
          setError("Enter your name.");
          return;
        }
        if (!email.trim()) {
          setError("Enter your email address.");
          return;
        }
        if (password.length < 6) {
          setError("Password must contain at least 6 characters.");
          return;
        }
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
          setError("Enter a valid email address.");
          return;
        }
        if (students.some((student) => student.roll === normalizedRoll)) {
          setError("This roll number is already registered.");
          return;
        }

        // Step 1: request OTP. Keep registration on this screen until verified.
        if (!otpSent) {
          const result = await sendStudentOtp(email.trim(), normalizedRoll);
          if (!result.success) {
            setError(result.message || "Could not send OTP.");
            return;
          }
          setOtpSent(true);
          setError("OTP sent. Check your inbox and spam folder, then enter the code.");
          return;
        }

        // Step 2: verify OTP before creating any Supabase account.
        if (!emailVerified) {
          if (!/^\d{6}$/.test(otp.trim())) {
            setError("Enter the six-digit OTP from your email.");
            return;
          }
          const result = await verifyStudentOtp(email.trim(), normalizedRoll, otp.trim());
          if (!result.verified) {
            setError(result.message || "OTP verification failed.");
            return;
          }
          setEmailVerified(true);
          setError("Email verified. Click Create account once more to finish registration.");
          return;
        }

        // Use the verified real email for Supabase Auth; roll-number login
        // resolves this email from the student's profile below.
        const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
          email: email.trim().toLowerCase(),
          password,
          options: { data: { roll_number: normalizedRoll, full_name: name.trim() } },
        });
        if (signUpError) {
          setError(signUpError.message.includes("already registered") || signUpError.message.includes("already been registered")
            ? "This roll number is already registered. Sign in instead."
            : signUpError.message);
          return;
        }
        if (!signUpData.user || !signUpData.session) {
          setError("Supabase did not create a signed-in session. In Supabase Authentication settings, disable email confirmation for this roll-number login setup, then register again.");
          return;
        }

        const studentRow = {
          user_id: signUpData.user.id,
          roll_number: normalizedRoll,
          full_name: name.trim(),
          email: email.trim().toLowerCase(),
          section: getSectionFromRoll(normalizedRoll),
        };
        const { error: profileError } = await supabase.from("student_profiles").insert(studentRow);
        if (profileError) {
          await supabase.auth.signOut();
          setError(profileError.code === "23505"
            ? "This roll number or email is already registered. Sign in instead."
            : `Account created, but profile saving failed: ${profileError.message}. Check the student_profiles table and RLS policies.`);
          return;
        }

        const student = {
          id: signUpData.user.id,
          roll: normalizedRoll,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          section: getSectionFromRoll(normalizedRoll),
        };
        setStudents((current) => [...current.filter((item) => item.roll !== student.roll), student]);
        onLogin({ role: "student", id: student.id, roll: student.roll, name: student.name, section: student.section });
        return;
      }

      // Student login uses the secure Edge Function so the browser never
      // needs unauthenticated SELECT access to student_profiles.
      const { data: loginResult, error: functionError } =
        await supabase.functions.invoke("student-login", {
          body: {
            rollNumber: normalizedRoll,
            password,
          },
        });

      // Supabase Functions returns the JSON response in `data`. Accept the
      // common response wrappers used by older deployed versions as well.
      const payload = loginResult?.data ?? loginResult;
      const returnedSession = payload?.session ?? payload?.data?.session;
      const returnedProfile =
        payload?.profile ??
        payload?.student ??
        payload?.userProfile ??
        payload?.data?.profile ??
        payload?.data?.student;

      if (
        functionError ||
        payload?.success === false ||
        !returnedSession?.access_token ||
        !returnedSession?.refresh_token ||
        !returnedProfile
      ) {
        console.error("[AURA] Secure login failed:", {
          functionError: functionError?.message ?? null,
          serverError: payload?.error ?? null,
          response: payload,
        });

        setError(
          payload?.error ||
            functionError?.message ||
            "The login service returned an incomplete response. Please try again."
        );
        return;
      }

      // Persist the session returned after Supabase Auth verifies the password.
      const { data: sessionData, error: sessionError } =
        await supabase.auth.setSession({
          access_token: returnedSession.access_token,
          refresh_token: returnedSession.refresh_token,
        });

      if (sessionError || !sessionData?.user) {
        console.error("[AURA] Could not establish Supabase session:", sessionError?.message);
        await supabase.auth.signOut();
        setError(
          sessionError?.message ||
            "Unable to establish your login session. Please try again."
        );
        return;
      }

      // Accept either database column names or shorter names from older
      // versions of the Edge Function.
      const student = {
        id: returnedProfile.user_id ?? returnedProfile.id ?? sessionData.user.id,
        roll: returnedProfile.roll_number ?? returnedProfile.roll ?? normalizedRoll,
        name: returnedProfile.full_name ?? returnedProfile.name ?? "",
        email: returnedProfile.email ?? sessionData.user.email ?? "",
        section:
          returnedProfile.section ??
          getSectionFromRoll(returnedProfile.roll_number ?? returnedProfile.roll ?? normalizedRoll),
      };

      if (!student.name || !student.roll) {
        await supabase.auth.signOut();
        setError("Your account was authenticated, but the student profile is incomplete. Contact the Host.");
        return;
      }

      setStudents((current) => [
        ...current.filter((item) => item.roll !== student.roll),
        student,
      ]);

      onLogin({
        role: "student",
        id: student.id,
        roll: student.roll,
        name: student.name,
        section: student.section,
      });

    } catch (err) {
      setError(err?.message || "Could not connect to Supabase. Check your internet and project settings.");
    } finally {
      setIsSubmitting(false);
    }

  };

  return (
    <main className={`aura-auth aura-auth-${isRegister ? "register" : "login"}`}>
      <div className="auth-orb auth-orb-one" />
      <div className="auth-orb auth-orb-two" />
      <div className="auth-grid" />
      <div className="auth-particles" aria-hidden="true">
        {Array.from({ length: 18 }, (_, i) => <span key={i} style={{ "--i": i }} />)}
      </div>

      <section className="aura-auth-layout">
        <aside className="aura-auth-showcase">
          <div className="aura-brand-lockup">
            <div className="aura-brand-symbol"><span>A</span><i /></div>
            <div><strong>AURA</strong><small>CAMPUS</small></div>
          </div>
          <div className="aura-showcase-copy">
            <div className="aura-live-pill"><span /> SMART CAMPUS · ATTENDANCE</div>
            <h2>{isRegister ? <>Your campus life,<br /><em>connected.</em></> : <>Welcome to a<br /><em>smarter campus.</em></>}</h2>
            <p>{isRegister ? "Create your student account and make every class count. Your attendance journey starts here." : "One secure space to track your classes, understand your attendance, and stay ahead."}</p>
            <div className="aura-feature-stack">
              <div className="aura-feature"><span className="aura-feature-icon violet"><ShieldCheck size={19} /></span><div><b>Secure student access</b><small>Email OTP verification</small></div><Check size={16} className="aura-feature-check" /></div>
              <div className="aura-feature"><span className="aura-feature-icon cyan"><CalendarDays size={19} /></span><div><b>Attendance at a glance</b><small>Classes, percentages & targets</small></div><Check size={16} className="aura-feature-check" /></div>
            </div>
          </div>
          <div className="aura-showcase-footer"><span className="aura-footer-dot" /> BUILT FOR YOUR ACADEMIC JOURNEY <span>© AURA CAMPUS</span></div>
        </aside>

        <section className="aura-auth-panel">
          <div className="aura-mobile-brand"><div className="aura-brand-symbol"><span>A</span><i /></div><strong>AURA <span>CAMPUS</span></strong></div>
          <div className="aura-auth-heading">
            <div className={`aura-heading-icon ${isRegister ? "register-icon" : "login-icon"}`}>{isRegister ? <UserPlus size={22} /> : <LogIn size={22} />}</div>
            <div className="aura-step-label">{isRegister ? "GET STARTED" : "YOUR SPACE AWAITS"}</div>
            <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
            <p>{isRegister ? "Enter your details to join AURA Campus." : "Sign in to continue to your student dashboard."}</p>
          </div>

          <div className="aura-auth-switch" role="tablist" aria-label="Account action">
            <button type="button" role="tab" aria-selected={!isRegister} className={!isRegister ? "selected" : ""} onClick={() => { setIsRegister(false); setError(""); setOtp(""); setOtpSent(false); setEmailVerified(false); }}>Sign in</button>
            <button type="button" role="tab" aria-selected={isRegister} className={isRegister ? "selected" : ""} onClick={() => { setIsRegister(true); setError(""); setOtp(""); setOtpSent(false); setEmailVerified(false); }}>Create account</button>
          </div>

          <form className="aura-form" onSubmit={submit}>
            <label className="aura-field">
              <span>Student roll number</span>
              <div className="aura-input-wrap"><Users size={18} /><input value={roll} onChange={(event) => { setRoll(event.target.value.toUpperCase()); setOtpSent(false); setEmailVerified(false); setOtp(""); }} placeholder="24AFAID001" autoComplete="username" /></div>
              {isRegister && <small className="aura-field-hint">Roll numbers: 24AFAID001 – 24AFAID114</small>}
            </label>

            {isRegister && <>
              <label className="aura-field"><span>Full name</span><div className="aura-input-wrap"><CircleUserRound size={18} /><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter your full name" autoComplete="name" /></div></label>
              <label className="aura-field"><span>Email address</span><div className="aura-input-wrap"><span className="aura-at-icon">@</span><input type="email" value={email} onChange={(event) => { setEmail(event.target.value); setOtpSent(false); setEmailVerified(false); setOtp(""); }} placeholder="you@example.com" autoComplete="email" /></div></label>

              <div className={`aura-otp-status ${emailVerified ? "verified" : otpSent ? "sent" : ""}`}>
                <span className="aura-otp-status-icon">{emailVerified ? <Check size={16} /> : <ShieldCheck size={16} />}</span>
                <div><b>{emailVerified ? "Email verified" : otpSent ? "Verification code sent" : "Verify your email"}</b><small>{emailVerified ? "Your email is confirmed. You can create your account." : otpSent ? `Enter the 6-digit code sent to ${email.trim() || "your email"}.` : "We’ll send a one-time code to confirm it’s yours."}</small></div>
                {emailVerified && <Check size={18} className="aura-verified-check" />}
              </div>
              {otpSent && !emailVerified && <label className="aura-field"><span>6-digit verification code</span><div className="aura-input-wrap aura-otp-input"><ShieldCheck size={18} /><input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" /></div></label>}
            </>}

            <label className="aura-field"><span>Password</span><div className="aura-input-wrap"><span className="aura-lock-icon">⌑</span><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isRegister ? "Create a password (6+ characters)" : "Enter your password"} autoComplete={isRegister ? "new-password" : "current-password"} /><button className="aura-show-password" type="button" onClick={() => setShowPassword((v) => !v)}>{showPassword ? "Hide" : "Show"}</button></div>{isRegister && <small className="aura-field-hint">Use at least 6 characters.</small>}</label>

              {isRegister && !emailVerified && (
                <button
                  className="aura-verify-button"
                  type="button"
                  disabled={isSubmitting || !roll.trim() || !email.trim()}
                  onClick={async () => {
                    setError("");
                    const normalizedRoll = roll.trim().toUpperCase();

                    if (!isValidRollNumber(normalizedRoll)) {
                      setError("Enter a valid student roll number from 24AFAID001 to 24AFAID114.");
                      return;
                    }
                    if (!name.trim()) {
                      setError("Enter your full name.");
                      return;
                    }
                    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
                      setError("Enter a valid email address.");
                      return;
                    }
                    if (!supabase) {
                      setError("Supabase is not configured. Check your frontend .env settings.");
                      return;
                    }

                    setIsSubmitting(true);
                    try {
                      if (!otpSent) {
                        const result = await sendStudentOtp(email.trim(), normalizedRoll);
                        if (!result?.success) {
                          setError(result?.message || "Could not send verification code.");
                          return;
                        }
                        setOtpSent(true);
                        setOtp("");
                        setError("Verification code sent. Check your inbox and spam folder.");
                        return;
                      }

                      if (!/^\d{6}$/.test(otp.trim())) {
                        setError("Enter the six-digit verification code.");
                        return;
                      }
                      const result = await verifyStudentOtp(email.trim(), normalizedRoll, otp.trim());
                      if (!result?.verified) {
                        setError(result?.message || "Verification failed. Check your code and try again.");
                        return;
                      }
                      setEmailVerified(true);
                      setError("Email verified successfully. Click Create student account to finish.");
                    } catch (err) {
                      setError(err?.message || "Email verification failed. Please try again.");
                    } finally {
                      setIsSubmitting(false);
                    }
                  }}
                >
                  {isSubmitting ? <span className="aura-spinner" /> : <ShieldCheck size={17} />}
                  {isSubmitting ? "Please wait…" : otpSent ? "Verify email code" : "Send verification code"}
                  <span>→</span>
                </button>
              )}
            {error && <div className={`aura-alert ${emailVerified && error.toLowerCase().includes("verified") ? "aura-alert-success" : ""}`} role="status"><span>{emailVerified && error.toLowerCase().includes("verified") ? "✓" : "!"}</span><p>{error}</p></div>}

            {(!isRegister || emailVerified) && <button className="aura-submit-button" type="submit" disabled={isSubmitting}>{isSubmitting ? <><span className="aura-spinner" /> {isRegister ? "Creating account…" : "Signing in…"}</> : <>{isRegister ? <UserPlus size={18} /> : <LogIn size={18} />}{isRegister ? "Create student account" : "Sign in to AURA"}<span>→</span></>}</button>}
          </form>

          <div className="aura-auth-bottom">{isRegister ? "Already have an account?" : "New to AURA Campus?"} <button type="button" onClick={() => { setIsRegister((v) => !v); setError(""); setOtp(""); setOtpSent(false); setEmailVerified(false); }}>{isRegister ? "Sign in instead" : "Create an account"}</button></div>
          <div className="aura-security-note"><ShieldCheck size={14} /> Protected student access <span>•</span> {settings.department || "AI & Data Science"}</div>
        </section>
      </section>
    </main>
  );
}

/* =========================================================

   STUDENT APP

\\========================================================= */

function StudentApp({

  session,

  onLogout,

  attendance,

  setAttendance,

  timetable,

  holidays,

  settings,

}) {

  const [page, setPage] = useState("dashboard");

  const [date, setDate] = useState(formatDate(new Date()));

  const [menuOpen, setMenuOpen] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const current = parseDate(formatDate(new Date()));
    return new Date(current.getFullYear(), current.getMonth(), 1);
  });

  const effectiveSection =

    getSectionFromRoll(session.roll) ||

    session.section ||

    "A";

  const records = attendance[session.roll] || {};

  const stats = useMemo(

    () => calculateAttendance(records),

    [records]

  );

  const prediction = useMemo(

    () => getPrediction(records, 75),

    [records]

  );

  // Seed every subject from the student's section timetable, then overlay marked records.

  // This keeps subjects visible on the dashboard even before the student marks attendance.

  const subjectStats = useMemo(() => {

    const grouped = new Map();

    Object.values(timetable?.[effectiveSection] || {}).forEach((dayPeriods) => {

      (Array.isArray(dayPeriods) ? dayPeriods : []).forEach((item) => {

        if (!Array.isArray(item) || String(item[3]).toLowerCase() === "break") return;

        const subject = String(item[2] || "").trim();

        if (subject && !grouped.has(subject)) {

          grouped.set(subject, { subject, present: 0, absent: 0, total: 0 });

        }

      });

    });

    Object.entries(records || {}).forEach(([key, status]) => {

      if (status !== "present" && status !== "absent") return;

      const parts = key.split("_");

      const subject = parts.slice(5).join("_").trim();

      if (!subject) return;

      if (!grouped.has(subject)) grouped.set(subject, { subject, present: 0, absent: 0, total: 0 });

      const row = grouped.get(subject);

      row[status] += 1;

      row.total += 1;

    });

    return [...grouped.values()]

      .map((row) => ({ ...row, percentage: row.total ? Number(((row.present / row.total) * 100).toFixed(2)) : 0 }))

      .sort((a, b) => a.subject.localeCompare(b.subject));

  }, [records, timetable, effectiveSection]);

  // Forecast only future classes: never include past classes or today's classes.
  // Forecast values are hypothetical and never modify attendance records.
  const attendanceForecast = useMemo(() => {
    const marked = calculateAttendance(records || {});
    const today = formatDate(new Date());
    const tomorrowDate = parseDate(today);
    tomorrowDate.setDate(tomorrowDate.getDate() + 1);
    const firstFutureDate = formatDate(tomorrowDate) < START_DATE ? START_DATE : formatDate(tomorrowDate);
    let remaining = 0;

    const isHolidayDate = (dateValue, dayName) => {
      const dateObject = parseDate(dateValue);
      const secondSaturday = dayName === "Saturday" && dateObject.getDate() >= 8 && dateObject.getDate() <= 14;
      const customHoliday = (holidays || []).some((holiday) =>
        typeof holiday === "string" ? holiday === dateValue : holiday?.date === dateValue
      );
      return dayName === "Sunday" || secondSaturday || Boolean(HOLIDAYS?.[dateValue]) || customHoliday;
    };

    if (firstFutureDate <= END_DATE) {
      const cursor = parseDate(firstFutureDate);
      const end = parseDate(END_DATE);
      while (cursor <= end) {
        const dateValue = formatDate(cursor);
        const dayNameValue = getDayName(dateValue);
        if (!isHolidayDate(dateValue, dayNameValue)) {
          const periods = (timetable?.[effectiveSection]?.[dayNameValue] || [])
            .filter((item) => Array.isArray(item) && String(item[3]).toLowerCase() !== "break");
          periods.forEach(([periodStart, , subject], index) => {
            const classId = `${effectiveSection}_${dayNameValue}_${index}_${periodStart}_${subject}`;
            const key = `${dateValue}_${classId}`;
            if (records?.[key] !== "present" && records?.[key] !== "absent") remaining += 1;
          });
        }
        cursor.setDate(cursor.getDate() + 1);
      }
    }

    const projectedTotal = marked.total + remaining;
    return {
      remaining,
      current: marked.total ? Number(((marked.present / marked.total) * 100).toFixed(2)) : 0,
      ifAttendAll: projectedTotal ? Number((((marked.present + remaining) / projectedTotal) * 100).toFixed(2)) : 0,
      ifMissAll: projectedTotal ? Number(((marked.present / projectedTotal) * 100).toFixed(2)) : 0,
      hasFutureClasses: remaining > 0,
    };
  }, [records, timetable, effectiveSection, holidays]);

  const markAttendance = (classId, status) => {

    const key = `${date}_${classId}`;

    setAttendance((current) => {

      const studentRecords = { ...(current[session.roll] || {}) };

      // Clicking the selected status again clears the mark.

      if (studentRecords[key] === status) {

        delete studentRecords[key];

      } else {

        studentRecords[key] = status;

      }

      return {

        ...current,

        [session.roll]: studentRecords,

      };

    });

  };

  const dayName = getDayName(date);

  const isCustomHoliday = holidays.some((holiday) =>

    typeof holiday === "string"

      ? holiday === date

      : holiday?.date === date

  );

  const dayOfMonth = parseDate(date).getDate();

  const isSecondSaturday = dayName === "Saturday" && dayOfMonth >= 8 && dayOfMonth <= 14;

  const fixedHolidayName = HOLIDAYS?.[date] || "";

  const customHolidayName = holidays.find((holiday) =>

    typeof holiday === "object" && holiday?.date === date

  )?.name || "";

  const holidayName = fixedHolidayName || customHolidayName;

  const isHoliday = isCustomHoliday || Boolean(fixedHolidayName) || dayName === "Sunday" || isSecondSaturday;

  const isOutsideDataRange = date < START_DATE || date > END_DATE;

  const classes = isOutsideDataRange ? [] : (timetable?.[effectiveSection]?.[dayName] || []);

  const usableClasses = classes.filter(

    (item) => Array.isArray(item) && item[3] !== "Break"

  );

  const moveDate = (amount) => {

    const next = parseDate(date);

    next.setDate(next.getDate() + amount);

    setDate(formatDate(next));

  };

  return (

    <div className="app-shell">

      <header className="topbar">

        <button

          className="icon-btn"

          type="button"

          onClick={() => setMenuOpen((value) => !value)}

          aria-label="Open menu"

        >

          <Menu size={19} />

        </button>

        <div className="brand">

          <div className="brand-mark">A</div>

          <div>

            <strong>AURA</strong>

            <span>CAMPUS ATTENDANCE</span>

          </div>

        </div>

        <button

          className="icon-btn"

          type="button"

          onClick={onLogout}

          aria-label="Logout"

        >

          <LogOut size={18} />

        </button>

      </header>

      {menuOpen && (

        <div className="drawer">

          <button

            type="button"

            onClick={() => {

              setPage("dashboard");

              setMenuOpen(false);

            }}

          >

            <LayoutDashboard size={17} />

            Dashboard

          </button>

          <button

            type="button"

            onClick={() => {

              setPage("calendar");

              setMenuOpen(false);

            }}

          >

            <CalendarDays size={17} />

            Attendance history

          </button>

          <button

            type="button"

            onClick={() => {

              setPage("profile");

              setMenuOpen(false);

            }}

          >

            <CircleUserRound size={17} />

            Profile

          </button>

          <button type="button" onClick={onLogout}>

            <LogOut size={17} />

            Logout

          </button>

        </div>

      )}

      <main className="main-content">

        {page === "dashboard" && (

          <>

            <Dashboard

              session={session}

              effectiveSection={effectiveSection}

              settings={settings}

              stats={stats}

              prediction={prediction}

              subjectStats={subjectStats}

              attendanceForecast={attendanceForecast}

              onViewSchedule={() => setPage("schedule")}

            />

          </>

        )}

        {page === "schedule" && (

          <>

            <section className="page-head aura-schedule-page-head">

              <div>

                <p className="eyebrow">YOUR WEEKLY PLAN</p>

                <h1>Class schedule</h1>

                <p className="muted">Your timetable, attendance status, and live attendance forecast in one place.</p>

              </div>

              <button className="aura-back-dashboard" type="button" onClick={() => setPage("dashboard")}>

                <ChevronLeft size={16} /> Back to dashboard

              </button>

            </section>

            <section className="panel" id="aura-schedule-panel">

              <div className="panel-head">

                <div>

                  <p className="eyebrow">

                    {dayName.toUpperCase()}

                  </p>

                  <h2>{formatLongDate(date)}</h2>

                </div>

                <div className="date-controls">

                  <button

                    type="button"

                    onClick={() => moveDate(-1)}

                    aria-label="Previous day"

                  >

                    <ChevronLeft size={17} />

                  </button>

                  <button

                    type="button"

                    onClick={() => moveDate(1)}

                    aria-label="Next day"

                  >

                    <ChevronRight size={17} />

                  </button>

                </div>

              </div>

              <div className="date-picker-row aura-date-picker-row">
                <div className="aura-calendar-wrap">
                  <button
                    type="button"
                    className="aura-calendar-trigger"
                    aria-haspopup="dialog"
                    aria-expanded={calendarOpen}
                    onClick={() => {
                      const selected = parseDate(date);
                      setCalendarMonth(new Date(selected.getFullYear(), selected.getMonth(), 1));
                      setCalendarOpen((open) => !open);
                    }}
                  >
                    <CalendarDays size={18} />
                    <span>{parseDate(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                    <ChevronRight className={calendarOpen ? "calendar-chevron open" : "calendar-chevron"} size={16} />
                  </button>
                  {calendarOpen && (
                    <div className="aura-calendar-popover" role="dialog" aria-label="Choose schedule date">
                      <div className="aura-calendar-top">
                        <div>
                          <span className="aura-calendar-kicker">SELECT DATE</span>
                          <strong>{calendarMonth.toLocaleDateString("en-US", { month: "long", year: "numeric" })}</strong>
                        </div>
                        <div className="aura-calendar-month-actions">
                          <button type="button" aria-label="Previous month" onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() - 1, 1))}><ChevronLeft size={17} /></button>
                          <button type="button" aria-label="Next month" onClick={() => setCalendarMonth((month) => new Date(month.getFullYear(), month.getMonth() + 1, 1))}><ChevronRight size={17} /></button>
                        </div>
                      </div>
                      <div className="aura-calendar-weekdays">
                        { ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((day) => <span key={day}>{day}</span>) }
                      </div>
                      <div className="aura-calendar-grid">
                        {Array.from({ length: 42 }, (_, index) => {
                          const first = new Date(calendarMonth.getFullYear(), calendarMonth.getMonth(), 1);
                          const cellDate = new Date(first.getFullYear(), first.getMonth(), 1 - first.getDay() + index);
                          const cellValue = formatDate(cellDate);
                          const isCurrentMonth = cellDate.getMonth() === calendarMonth.getMonth();
                          const isSelected = cellValue === date;
                          const isToday = cellValue === formatDate(new Date());
                          return (
                            <button key={cellValue} type="button" className={`aura-calendar-day${isCurrentMonth ? "" : " outside"}${isSelected ? " selected" : ""}${isToday ? " today" : ""}`} aria-pressed={isSelected} onClick={() => { setDate(cellValue); setCalendarOpen(false); }}>
                              {cellDate.getDate()}
                            </button>
                          );
                        })}
                      </div>
                      <div className="aura-calendar-footer">
                        <span>Timetable: Jun 29 – Nov 3, 2026</span>
                        <button type="button" onClick={() => { const today = formatDate(new Date()); setDate(today); const d = parseDate(today); setCalendarMonth(new Date(d.getFullYear(), d.getMonth(), 1)); setCalendarOpen(false); }}>Today</button>
                      </div>
                    </div>
                  )}
                </div>
                <span>Section {effectiveSection} timetable</span>
              </div>

              <div className="campx-week-strip" aria-label="Choose schedule date">
                {Array.from({ length: 5 }, (_, index) => {
                  const dayDate = parseDate(date);
                  dayDate.setDate(dayDate.getDate() + index - 2);
                  const dayValue = formatDate(dayDate);
                  return (
                    <button
                      type="button"
                      key={dayValue}
                      className={`campx-week-day ${dayValue === date ? "selected" : ""}`}
                      onClick={() => setDate(dayValue)}
                      aria-pressed={dayValue === date}
                    >
                      <span>{dayDate.toLocaleDateString("en-US", { weekday: "short" })}</span>
                      <strong>{dayDate.getDate()}</strong>
                    </button>
                  );
                })}
              </div>



              {isOutsideDataRange ? (

                <div className="empty-state">

                  <CalendarDays />

                  <h3>No data available</h3>

                  <p>Academic timetable data is available from {START_DATE} through {END_DATE} only.</p>

                </div>

              ) : isHoliday ? (

                <div className="empty-state">

                  <CalendarDays />

                  <h3>

                    {dayName === "Sunday"

                      ? "Sunday — enjoy day! ☀️"

                      : holidayName

                        ? holidayName

                        : isSecondSaturday

                          ? "Second Saturday holiday"

                          : "Holiday"}

                  </h3>

                  <p>

                    {dayName === "Sunday"

                      ? "Relax, enjoy your Sunday, and recharge for the week 😊"

                      : "Take rest and enjoy your holiday well! 🎉"}

                  </p>

                </div>

              ) : usableClasses.length === 0 ? (

                <div className="empty-state">

                  <CalendarDays />

                  <h3>No data available</h3>

                  <p>

                    The host has not added classes for this

                    date.

                  </p>

                </div>

              ) : (

                <div className="class-list">

                  {usableClasses.map(

                    (item, index) => {

                      const [

                        start,

                        end,

                        subject,

                        type,

                      ] = item;

                      const classId = `${effectiveSection}_${dayName}_${index}_${start}_${subject}`;

                      const key = `${date}_${classId}`;

                      const selected =

                        records[key] || null;

                      return (

                        <div

                          className="class-card"

                          key={classId}

                        >

                          <div className="class-time">

                            <Clock3 size={17} />

                            <div>

                              <span>

                                {start} – {end}

                              </span>

                              <small>

                                Period {index + 1}

                              </small>

                            </div>

                          </div>

                          <div className="class-info">

                            <span

                              className={`type-pill ${

                                String(type).toLowerCase() === "lab"

                                  ? "lab"

                                  : ""

                              }`}

                            >

                              {String(type).toLowerCase() === "lab" ? (
                                <>
                                  <FlaskConical className="class-type-icon" size={17} aria-hidden="true" />
                                  <span className="class-type-label">Lab</span>
                                </>
                              ) : String(type).toLowerCase() === "other" ? (
                                <>
                                  <CalendarDays className="class-type-icon" size={17} aria-hidden="true" />
                                  <span className="class-type-label">Other</span>
                                </>
                              ) : String(type).toLowerCase() === "break" ? (
                                <>
                                  <Clock3 className="class-type-icon" size={17} aria-hidden="true" />
                                  <span className="class-type-label">Break</span>
                                </>
                              ) : (
                                <>
                                  <BookOpen className="class-type-icon" size={17} aria-hidden="true" />
                                  <span className="class-type-label">Class</span>
                                </>
                              )}

                            </span>

                            <h3>{subject}</h3>

                          </div>

                          <div className="attendance-actions">

                            <button

                              type="button"

                              className={

                                selected === "present"

                                  ? "selected present"

                                  : ""

                              }

                              onClick={() =>

                                markAttendance(

                                  classId,

                                  "present"

                                )

                              }

                            >

                              <Check size={14} />

                              Present

                            </button>

                            <button

                              type="button"

                              className={

                                selected === "absent"

                                  ? "selected absent"

                                  : ""

                              }

                              onClick={() =>

                                markAttendance(

                                  classId,

                                  "absent"

                                )

                              }

                            >

                              <X size={14} />

                              Absent

                            </button>

                          </div>

                        </div>

                      );

                    }

                  )}

                </div>

              )}

            </section>

            <section className="rules-strip">

              <span>

                Target

                <b>75%</b>

              </span>

              <span>

                Prediction

                <b>{prediction.message}</b>

              </span>

            </section>

          </>

        )}

        {page === "calendar" && (

          <AttendanceHistory

            records={records}

            timetable={timetable}

            section={effectiveSection}

            holidays={holidays}

            settings={settings}

          />

        )}

        {page === "profile" && (

          <ProfilePage

            session={session}

            settings={settings}

          />

        )}

      </main>

      <nav className="bottom-nav">

        <button

          type="button"

          className={

            page === "dashboard" ? "active" : ""

          }

          onClick={() => setPage("dashboard")}

        >

          <LayoutDashboard />

          Home

        </button>

        <button type="button" className={page === "schedule" ? "active" : ""} onClick={() => setPage("schedule")}>

          <CalendarDays />

          Schedule

        </button>

        <button type="button" className={page === "calendar" ? "active" : ""} onClick={() => setPage("calendar")}>

          <CalendarDays />

          History

        </button>

        <button

          type="button"

          className={

            page === "profile" ? "active" : ""

          }

          onClick={() => setPage("profile")}

        >

          <CircleUserRound />

          Profile

        </button>

      </nav>

    </div>

  );

}

/* =========================================================

   HISTORY

\\========================================================= */

function AttendanceHistory({

  records,

  timetable,

  section,

  holidays,

  settings,

}) {

  const entries = Object.entries(records).sort(

    ([a], [b]) => b.localeCompare(a)

  );

  return (

    <section>

      <div className="page-head">

        <p className="eyebrow">ATTENDANCE HISTORY</p>

        <h1>Your record</h1>

        <p>

          Every attendance decision is stored against the

          selected class and date.

        </p>

      </div>

      <div className="panel">

        {entries.length === 0 ? (

          <div className="empty-state">

            <CalendarDays />

            <h3>No attendance marked</h3>

            <p>

              Your attendance history will appear here after

              you mark a class.

            </p>

          </div>

        ) : (

          <div className="class-list">

            {entries.map(([key, status]) => {

              const parts = key.split("_");

              const date = parts[0];

              return (

                <div className="class-card" key={key}>

                  <div className="class-time">

                    <CalendarDays size={17} />

                    <div>

                      <span>{date}</span>

                      <small>

                        {formatLongDate(date)}

                      </small>

                    </div>

                  </div>

                  <div className="class-info">

                    <span

                      className={`type-pill ${

                        status === "present"

                          ? "lab"

                          : ""

                      }`}

                    >

                      {status}

                    </span>

                    <h3>

                      {status === "present"

                        ? "Attendance marked present"

                        : "Attendance marked absent"}

                    </h3>

                  </div>

                  <div className="attendance-actions">

                    <span

                      style={{

                        color:

                          status === "present"

                            ? "var(--green)"

                            : "var(--red)",

                        fontSize: 12,

                        fontWeight: 700,

                      }}

                    >

                      {status === "present"

                        ? "Present"

                        : "Absent"}

                    </span>

                  </div>

                </div>

              );

            })}

          </div>

        )}

      </div>

      <div className="rules-strip">

        <span>

          Section

          <b>{section}</b>

        </span>

        <span>

          Academic data

          <b>

            Through {settings.dataEndDate}

          </b>

        </span>

        <span>

          Weekends

          <b>Excluded</b>

        </span>

      </div>

    </section>

  );

}

/* =========================================================

   PROFILE

\\========================================================= */

function ProfilePage({ session, settings }) {

  return (

    <section className="profile-page">

      <div className="profile-avatar">

        {getInitials(session.name)}

      </div>

      <p className="eyebrow">STUDENT PROFILE</p>

      <h1>{session.name}</h1>

      <p className="muted">

        Your academic identity is determined by your

        registered roll number.

      </p>

      <div className="info-grid">

        <div className="info-card">

          <span>Roll number</span>

          <strong>{session.roll}</strong>

        </div>

        <div className="info-card">

          <span>Section</span>

          <strong>{session.section}</strong>

        </div>

        <div className="info-card">

          <span>Year</span>

          <strong>{settings.year}</strong>

        </div>

        <div className="info-card">

          <span>Department</span>

          <strong>{settings.department}</strong>

        </div>

        <div className="info-card">

          <span>University</span>

          <strong>{settings.college}</strong>

        </div>

        <div className="info-card">

          <span>Campus</span>

          <strong>{settings.campus}</strong>

        </div>

      </div>

    </section>

  );

}

/* =========================================================

   HOST APP

\\========================================================= */

function HostApp({

  session,

  onLogout,

  students,

  setStudents,

  timetable,

  setTimetable,

  holidays,

  setHolidays,

  settings,

  setSettings,

}) {

  const [page, setPage] = useState("dashboard");

  return (

    <div className="host-shell">

      <header className="topbar">

        <div className="brand">

          <div className="brand-mark">A</div>

          <div>

            <strong>AURA</strong>

            <span>HOST CONTROL</span>

          </div>

        </div>

        <button

          className="icon-btn"

          type="button"

          onClick={onLogout}

        >

          <LogOut size={18} />

        </button>

      </header>

      <div className="host-layout">

        <aside className="host-sidebar">

          <button

            type="button"

            className={

              page === "dashboard" ? "active" : ""

            }

            onClick={() => setPage("dashboard")}

          >

            <LayoutDashboard size={17} />

            Dashboard

          </button>

          <button

            type="button"

            className={

              page === "classes" ? "active" : ""

            }

            onClick={() => setPage("classes")}

          >

            <CalendarDays size={17} />

            Classes

          </button>

          <button

            type="button"

            className={

              page === "students" ? "active" : ""

            }

            onClick={() => setPage("students")}

          >

            <Users size={17} />

            Students

          </button>

          <button

            type="button"

            className={

              page === "holidays" ? "active" : ""

            }

            onClick={() => setPage("holidays")}

          >

            <CalendarDays size={17} />

            Holidays

          </button>

          <button

            type="button"

            className={

              page === "settings" ? "active" : ""

            }

            onClick={() => setPage("settings")}

          >

            <Settings size={17} />

            Settings

          </button>

        </aside>

        <main className="host-content">

          {page === "dashboard" && (

            <HostDashboard

              students={students}

              timetable={timetable}

              holidays={holidays}

              settings={settings}

            />

          )}

          {page === "classes" && (

            <HostClasses

              timetable={timetable}

              setTimetable={setTimetable}

            />

          )}

          {page === "students" && (

            <HostStudents

              students={students}

              setStudents={setStudents}

            />

          )}

          {page === "holidays" && (

            <HostHolidays

              holidays={holidays}

              setHolidays={setHolidays}

            />

          )}

          {page === "settings" && (

            <HostSettings

              settings={settings}

              setSettings={setSettings}

            />

          )}

        </main>

      </div>

    </div>

  );

}

/* =========================================================

   HOST DASHBOARD

\\========================================================= */

function HostDashboard({

  students,

  timetable,

  holidays,

  settings,

}) {

  const totalClasses = Object.values(timetable).reduce(

    (sectionTotal, section) =>

      sectionTotal +

      Object.values(section).reduce(

        (dayTotal, day) =>

          dayTotal +

          day.filter((item) => item[3] !== "Break")

            .length,

        0

      ),

    0

  );

  return (

    <>

      <p className="eyebrow">HOST CONTROL CENTER</p>

      <h1>Campus overview</h1>

      <p className="muted">

        Manage the academic information students see.

      </p>

      <div className="host-cards">

        <div className="host-card">

          <Users />

          <span>Registered students</span>

          <strong>{students.length}</strong>

        </div>

        <div className="host-card">

          <CalendarDays />

          <span>Scheduled periods</span>

          <strong>{totalClasses}</strong>

        </div>

        <div className="host-card">

          <ShieldCheck />

          <span>Holiday dates</span>

          <strong>{holidays.length}</strong>

        </div>

      </div>

      <div className="host-panel">

        <p className="eyebrow">CURRENT CONFIGURATION</p>

        <div className="info-grid">

          <div className="info-card">

            <span>University</span>

            <strong>{settings.college}</strong>

          </div>

          <div className="info-card">

            <span>Campus</span>

            <strong>{settings.campus}</strong>

          </div>

          <div className="info-card">

            <span>Department</span>

            <strong>{settings.department}</strong>

          </div>

          <div className="info-card">

            <span>Academic year</span>

            <strong>{settings.year}</strong>

          </div>

        </div>

      </div>

    </>

  );

}

/* =========================================================

   HOST CLASSES

\\========================================================= */

function HostClasses({

  timetable,

  setTimetable,

}) {

  const [section, setSection] = useState("A");

  const [day, setDay] = useState("Monday");

  const [start, setStart] = useState("09:00");

  const [end, setEnd] = useState("10:00");

  const [subject, setSubject] = useState("");

  const [type, setType] = useState("Class");

  const periods = timetable?.[section]?.[day] || [];

  const addPeriod = (event) => {

    event.preventDefault();

    if (!subject.trim()) return;

    const newPeriod = [

      start,

      end,

      subject.trim(),

      type,

    ];

    setTimetable((current) => ({

      ...current,

      [section]: {

        ...current[section],

        [day]: [

          ...(current[section]?.[day] || []),

          newPeriod,

        ],

      },

    }));

    setSubject("");

  };

  const deletePeriod = (index) => {

    setTimetable((current) => ({

      ...current,

      [section]: {

        ...current[section],

        [day]: current[section][day].filter(

          (_, itemIndex) => itemIndex !== index

        ),

      },

    }));

  };

  return (

    <>

      <p className="eyebrow">TIMETABLE MANAGEMENT</p>

      <h1>Classes</h1>

      <p className="muted">

        Add or remove classes and breaks for each section.

      </p>

      <div className="host-panel">

        <div className="segmented">

          <button

            type="button"

            className={section === "A" ? "active" : ""}

            onClick={() => setSection("A")}

          >

            Section A

          </button>

          <button

            type="button"

            className={section === "B" ? "active" : ""}

            onClick={() => setSection("B")}

          >

            Section B

          </button>

        </div>

        <div className="date-picker-row">

          <select

            value={day}

            onChange={(event) =>

              setDay(event.target.value)

            }

            style={{

              width: "100%",

              padding: "12px",

              color: "#fff",

              background: "rgba(255,255,255,.045)",

              border: "1px solid var(--line)",

              borderRadius: "11px",

            }}

          >

            {Object.keys(DEFAULT_TIMETABLE.A).map(

              (item) => (

                <option

                  key={item}

                  value={item}

                  style={{

                    background: "#081321",

                  }}

                >

                  {item}

                </option>

              )

            )}

          </select>

        </div>

        <form onSubmit={addPeriod}>

          <div className="info-grid">

            <label>

              Start

              <input

                type="time"

                value={start}

                onChange={(event) =>

                  setStart(event.target.value)

                }

              />

            </label>

            <label>

              End

              <input

                type="time"

                value={end}

                onChange={(event) =>

                  setEnd(event.target.value)

                }

              />

            </label>

          </div>

          <label>

            Subject / activity

            <input

              value={subject}

              onChange={(event) =>

                setSubject(event.target.value)

              }

              placeholder="Example: Data Science"

            />

          </label>

          <label>

            Type

            <select

              value={type}

              onChange={(event) =>

                setType(event.target.value)

              }

              style={{

                width: "100%",

                marginTop: 8,

                padding: 12,

                color: "#fff",

                background: "rgba(255,255,255,.045)",

                border: "1px solid var(--line)",

                borderRadius: 11,

              }}

            >

              <option

                value="Class"

                style={{ background: "#081321" }}

              >

                Class

              </option>

              <option

                value="Lab"

                style={{ background: "#081321" }}

              >

                Lab

              </option>

              <option

                value="Break"

                style={{ background: "#081321" }}

              >

                Break

              </option>

            </select>

          </label>

          <button

            className="primary-btn"

            type="submit"

          >

            Add to timetable

          </button>

        </form>

      </div>

      <div className="host-panel">

        <p className="eyebrow">

          SECTION {section} • {day.toUpperCase()}

        </p>

        {periods.length === 0 ? (

          <div className="empty-state">

            <Clock3 />

            <h3>No periods</h3>

            <p>

              Add the first class for this day.

            </p>

          </div>

        ) : (

          periods.map((period, index) => (

            <div className="list-row" key={`${period[0]}_${index}`}>

              <div>

                <strong>{period[2]}</strong>

                <div

                  className="muted"

                  style={{ fontSize: 11 }}

                >

                  {period[0]} – {period[1]} • {period[3]}

                </div>

              </div>

              <button

                type="button"

                onClick={() => deletePeriod(index)}

              >

                <X size={17} />

              </button>

            </div>

          ))

        )}

      </div>

    </>

  );

}

/* =========================================================

   HOST STUDENTS

\\========================================================= */

function HostStudents({

  students,

  setStudents,

}) {

  const [search, setSearch] = useState("");

  const filtered = students.filter((student) =>

    `${student.roll} ${student.name} ${student.email}`

      .toLowerCase()

      .includes(search.toLowerCase())

  );

  const deleteStudent = (id) => {

    setStudents((current) =>

      current.filter((student) => student.id !== id)

    );

  };

  return (

    <>

      <p className="eyebrow">STUDENT ACCESS</p>

      <h1>Students</h1>

      <p className="muted">

        Students register with their fixed university roll

        number.

      </p>

      <div className="host-panel">

        <input

          value={search}

          onChange={(event) =>

            setSearch(event.target.value)

          }

          placeholder="Search roll number, name or email..."

        />

      </div>

      <div className="host-panel">

        {filtered.length === 0 ? (

          <div className="empty-state">

            <Users />

            <h3>No students found</h3>

            <p>

              Registered student accounts will appear here.

            </p>

          </div>

        ) : (

          filtered.map((student) => (

            <div

              className="list-row"

              key={student.id}

            >

              <div>

                <strong>{student.roll}</strong>

                <div

                  className="muted"

                  style={{ fontSize: 11 }}

                >

                  {student.name} • Section{" "}

                  {student.section}

                </div>

                <div

                  className="muted"

                  style={{ fontSize: 10 }}

                >

                  {student.email}

                </div>

              </div>

              <button

                type="button"

                onClick={() =>

                  deleteStudent(student.id)

                }

                aria-label={`Delete ${student.roll}`}

              >

                <X size={17} />

              </button>

            </div>

          ))

        )}

      </div>

    </>

  );

}

/* =========================================================

   HOST HOLIDAYS

\\========================================================= */

function HostHolidays({

  holidays,

  setHolidays,

}) {

  const [date, setDate] = useState("");

  const [name, setName] = useState("");

  const addHoliday = (event) => {

    event.preventDefault();

    if (!date) return;

    const exists = holidays.some(

      (holiday) => holiday.date === date

    );

    if (exists) return;

    setHolidays((current) => [

      ...current,

      {

        id: makeId("holiday"),

        date,

        name: name.trim() || "Holiday",

      },

    ]);

    setDate("");

    setName("");

  };

  const removeHoliday = (id) => {

    setHolidays((current) =>

      current.filter((holiday) => holiday.id !== id)

    );

  };

  return (

    <>

      <p className="eyebrow">ACADEMIC CALENDAR</p>

      <h1>Holidays</h1>

      <p className="muted">

        Add public holidays or other no-class dates.

        Sundays and second Saturdays are handled separately.

      </p>

      <div className="host-panel">

        <form onSubmit={addHoliday}>

          <div className="info-grid">

            <label>

              Date

              <input

                type="date"

                value={date}

                onChange={(event) =>

                  setDate(event.target.value)

                }

              />

            </label>

            <label>

              Holiday name

              <input

                value={name}

                onChange={(event) =>

                  setName(event.target.value)

                }

                placeholder="Example: Public Holiday"

              />

            </label>

          </div>

          <button

            className="primary-btn"

            type="submit"

          >

            Add holiday

          </button>

        </form>

      </div>

      <div className="host-panel">

        {holidays.length === 0 ? (

          <div className="empty-state">

            <CalendarDays />

            <h3>No custom holidays</h3>

            <p>

              Add official holiday dates when required.

            </p>

          </div>

        ) : (

          holidays

            .slice()

            .sort((a, b) =>

              a.date.localeCompare(b.date)

            )

            .map((holiday) => (

              <div

                className="list-row"

                key={holiday.id}

              >

                <div>

                  <strong>{holiday.name}</strong>

                  <div

                    className="muted"

                    style={{ fontSize: 11 }}

                  >

                    {formatLongDate(holiday.date)}

                  </div>

                </div>

                <button

                  type="button"

                  onClick={() =>

                    removeHoliday(holiday.id)

                  }

                >

                  <X size={17} />

                </button>

              </div>

            ))

        )}

      </div>

    </>

  );

}

/* =========================================================

   HOST SETTINGS

\\========================================================= */

function HostSettings({

  settings,

  setSettings,

}) {

  const update = (key, value) => {

    setSettings((current) => ({

      ...current,

      [key]: value,

    }));

  };

  return (

    <>

      <p className="eyebrow">SYSTEM CONFIGURATION</p>

      <h1>Settings</h1>

      <p className="muted">

        Host controls the academic information displayed

        throughout AURA.

      </p>

      <div className="host-panel">

        <label>

          University

          <input

            value={settings.college}

            onChange={(event) =>

              update("college", event.target.value)

            }

          />

        </label>

        <label>

          Campus

          <input

            value={settings.campus}

            onChange={(event) =>

              update("campus", event.target.value)

            }

          />

        </label>

        <label>

          Department

          <input

            value={settings.department}

            onChange={(event) =>

              update(

                "department",

                event.target.value

              )

            }

          />

        </label>

        <label>

          Academic year

          <input

            value={settings.year}

            onChange={(event) =>

              update("year", event.target.value)

            }

          />

        </label>

        <label>

          Timetable data available until

          <input

            type="date"

            value={settings.dataEndDate}

            onChange={(event) =>

              update(

                "dataEndDate",

                event.target.value

              )

            }

          />

        </label>

        <div className="info-grid">

          <div className="info-card">

            <span>Section A</span>

            <strong>

              {settings.sectionAStart} –{" "}

              {settings.sectionAEnd}

            </strong>

          </div>

          <div className="info-card">

            <span>Section B</span>

            <strong>

              {settings.sectionBStart} –{" "}

              {settings.sectionBEnd}

            </strong>

          </div>

        </div>

      </div>

    </>

  );

}
