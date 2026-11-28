import React, { useEffect, useMemo, useState } from "react";
import "./auth/AuthPremium.css";
import "./auth/Auth.css";
import OpeningAnimation from "./auth/OpeningAnimation.jsx";

import Dashboard from "./Dashboard.jsx";
import { AttendanceReports, AnnouncementsPage, SupportTicketsPage, HostAnnouncementsPage, HostSupportRequestsPage } from "./FeaturePages.jsx";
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

  Headphones,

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

  return /^24AFAID\d{3,}$/.test(String(roll || "").trim().toUpperCase());

}

function isStrongAuraPassword(password = "") {
  return password.length >= 8 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password);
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
    const handlePageHide = () => { if (localStorage.getItem("aura_remember_me") === "false" && supabase) supabase.auth.signOut(); };
    window.addEventListener("pagehide", handlePageHide);
    return () => window.removeEventListener("pagehide", handlePageHide);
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

      setSession={setSession}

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
  const [installPrompt, setInstallPrompt] = useState(null);
  const [showIOSInstall, setShowIOSInstall] = useState(false);

  useEffect(() => {
    const captureInstallPrompt = (event) => {
      event.preventDefault();
      setInstallPrompt(event);
    };
    window.addEventListener("beforeinstallprompt", captureInstallPrompt);
    return () => window.removeEventListener("beforeinstallprompt", captureInstallPrompt);
  }, []);

const handleInstallAURA = async () => {
  const isAndroid = /android/i.test(navigator.userAgent);
  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

  // Android: Download APK directly
  if (isAndroid) {
    window.location.href =
      "https://github.com/mahamad-Salman07/AURA-CAMPUS/releases/download/v1.0.1/app-debug.apk";
    return;
  }

  // iPhone/iPad: Show installation instructions
  if (isIOS && !window.navigator.standalone) {
    setShowIOSInstall(true);
    return;
  }

  // Other devices: PWA installation
  if (installPrompt) {
    installPrompt.prompt();
    const choice = await installPrompt.userChoice;

    if (choice?.outcome === "accepted") {
      setInstallPrompt(null);
    }
    return;
  }

  setShowIOSInstall(true);
};
  const [roll, setRoll] = useState("24AFAID");

  const [name, setName] = useState("");

  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [emailVerified, setEmailVerified] = useState(false);

  const [password, setPassword] = useState("");
  const [recoveryMode, setRecoveryMode] = useState(false);
  const [recoveryRoll, setRecoveryRoll] = useState("24AFAID");
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryOtp, setRecoveryOtp] = useState("");
  const [recoveryOtpSent, setRecoveryOtpSent] = useState(false);
  const [recoveryNewPassword, setRecoveryNewPassword] = useState("");
  const [recoveryConfirmed, setRecoveryConfirmed] = useState(false);

  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(() => localStorage.getItem("aura_remember_me") !== "false");
  const [otpCooldown, setOtpCooldown] = useState(0);
  useEffect(() => { if (otpCooldown <= 0) return; const timer = setTimeout(() => setOtpCooldown((v) => Math.max(0, v - 1)), 1000); return () => clearTimeout(timer); }, [otpCooldown]);

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const username = roll.trim().toLowerCase();
    if (username === "host") {
      if (isRegister) { setError("Host can only sign in. Student registration is for students."); return; }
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

      setError("Enter a roll number beginning with 24AFAID followed by at least three digits.");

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
        if (!isStrongAuraPassword(password)) {
          setError("Use at least 8 characters with uppercase, lowercase, a number and a special character.");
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
          setOtpCooldown(30);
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
          <div className="aura-auth-top-brand">
            <div className="aura-auth-top-logo"><span>A</span><i /></div>
            <div className="aura-auth-top-name"><strong>AURA</strong><small>CAMPUS</small></div>
            <button type="button" className="aura-auth-install-link" onClick={handleInstallAURA} aria-label="Install AURA Campus" title="Install AURA Campus">
              <span className="aura-auth-install-symbol">↓</span>
            </button>
          </div>
          <div className="aura-auth-heading">
            <div className={`aura-heading-icon ${isRegister ? "register-icon" : "login-icon"}`}>{isRegister ? <UserPlus size={22} /> : <LogIn size={22} />}</div>
            <div className="aura-step-label">{isRegister ? "GET STARTED" : "YOUR SPACE AWAITS"}</div>
            <h1>{isRegister ? "Create your account" : "Welcome back"}</h1>
            <p>{isRegister ? "Enter your details to join AURA Campus." : "Sign in to continue to your student dashboard."}</p>
          </div>

          <div className="aura-auth-switch" role="tablist" aria-label="Account action">
            <button type="button" role="tab" aria-selected={!isRegister} className={!isRegister ? "selected" : ""} onClick={() => { setRoll("24AFAID"); setIsRegister(false); setError(""); setOtp(""); setOtpSent(false); setEmailVerified(false); }}>Sign in</button>
            <button type="button" role="tab" aria-selected={isRegister} className={isRegister ? "selected" : ""} onClick={() => { setRoll("24AFAID"); setIsRegister(true); setError(""); setOtp(""); setOtpSent(false); setEmailVerified(false); }}>Create account</button>
          </div>

          {recoveryMode && <div className="aura-recovery-overlay" role="dialog" aria-modal="true" aria-labelledby="aura-recovery-title">
            <section className="aura-recovery-card">
              <button className="aura-recovery-close" type="button" aria-label="Close" onClick={() => {setRecoveryMode(false);setRecoveryConfirmed(false);setRecoveryOtpSent(false);setError("");}}>×</button>
              <div className="aura-heading-icon login-icon"><ShieldCheck size={22}/></div>
              <h2 id="aura-recovery-title">Reset your password</h2>
              <p>Verify your registered email with a 6-digit code.</p>
              {!recoveryConfirmed ? <>
                <label className="aura-field"><span>Student roll number</span><div className="aura-input-wrap"><span className="aura-roll-prefix">24AFAID</span><input value={recoveryRoll.replace(/^24AFAID/i,"")} inputMode="numeric" maxLength={3} onChange={e=>setRecoveryRoll("24AFAID"+e.target.value.replace(/\D/g,"").slice(0,3))} placeholder="Enter 3 digits"/></div></label>
                {recoveryOtpSent && <><div className="aura-recovery-email">Code sent to <b>{recoveryEmail}</b></div><label className="aura-field"><span>6-digit verification code</span><div className="aura-input-wrap"><ShieldCheck size={18}/><input inputMode="numeric" maxLength={6} value={recoveryOtp} onChange={e=>setRecoveryOtp(e.target.value.replace(/\D/g,"").slice(0,6))} placeholder="000000"/></div></label><label className="aura-field"><span>New password</span><div className="aura-input-wrap"><span className="aura-lock-icon">⌑</span><input type="password" value={recoveryNewPassword} onChange={e=>setRecoveryNewPassword(e.target.value)} placeholder="Create a new password" autoComplete="new-password"/></div></label></>}
                <button className="aura-submit-button" type="button" disabled={isSubmitting} onClick={async()=>{setError("");setIsSubmitting(true);try{if(!supabase)throw new Error("Supabase is not configured.");const r=recoveryRoll.trim().toUpperCase();if(!isValidRollNumber(r))throw new Error("Enter your 3-digit roll number.");if(!recoveryOtpSent){const {data,error:lookupError}=await supabase.from("student_profiles").select("email").eq("roll_number",r).maybeSingle();if(lookupError||!data?.email)throw new Error("No registered account found for this roll number.");const em=String(data.email).trim().toLowerCase();const {error:sendError}=await supabase.auth.resetPasswordForEmail(em);if(sendError)throw sendError;setRecoveryEmail(em);setRecoveryOtpSent(true);setError("Recovery code sent. Check your email and spam folder.");}else{if(!/^\d{6}$/.test(recoveryOtp))throw new Error("Enter the 6-digit code.");if(recoveryNewPassword.length<8||!/[A-Z]/.test(recoveryNewPassword)||!/[a-z]/.test(recoveryNewPassword)||!/[0-9]/.test(recoveryNewPassword)||!/[^A-Za-z0-9]/.test(recoveryNewPassword))throw new Error("Password must be 8+ characters and include uppercase, lowercase, number and symbol.");const {error:verifyError}=await supabase.auth.verifyOtp({email:recoveryEmail,token:recoveryOtp,type:"recovery"});if(verifyError)throw verifyError;const {error:updateError}=await supabase.auth.updateUser({password:recoveryNewPassword});if(updateError)throw updateError;setRecoveryMode(false);setRecoveryOtpSent(false);setRecoveryOtp("");setRecoveryNewPassword("");setError("Password reset successfully. Sign in with your new password.");}}catch(e){setError(e?.message||"Password reset failed. Please try again.");}finally{setIsSubmitting(false);}}}>{isSubmitting?"Please wait…":recoveryOtpSent?"Verify code & reset password":"Send recovery code"}</button>
                {error && <div className="aura-alert" role="status"><span>!</span><p>{error}</p></div>}
              </> : null}
            </section>
          </div>}

          <form className="aura-form" onSubmit={submit}>
            <label className="aura-field">
              <span>Student roll number</span>
              <div className="aura-input-wrap aura-roll-wrap">
                <Users size={18} />
                {roll.toLowerCase() === "host" ? <input value="host" onChange={(event) => { setRoll(event.target.value.toLowerCase()); setError(""); }} placeholder="Enter 3 digits only" autoComplete="username" /> : <>
                  <span className="aura-roll-prefix">24AFAID</span>
                  <input value={roll.replace(/^24AFAID/i, "")} onChange={(event) => { const value = event.target.value.trim(); if (/^[a-zA-Z]*$/.test(value) && value.length > 0) setRoll(value.toLowerCase()); else { const digits = value.replace(/\D/g, "").slice(0, 3); setRoll(`24AFAID${digits}`); } setOtpSent(false); setEmailVerified(false); setOtp(""); }} placeholder="Enter 3 digits only" autoComplete="username" inputMode="text" />
                </>}
              </div>
              {isRegister && <small className="aura-field-hint">The 24AFAID prefix is fixed. Enter only three digits.</small>}
            </label>

            {isRegister && <>
              <label className="aura-field"><span>Full name</span><div className="aura-input-wrap"><CircleUserRound size={18} /><input value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter your full name" autoComplete="name" /></div></label>
              <label className="aura-field"><span>Email address</span><div className="aura-input-wrap"><span className="aura-at-icon">@</span><input type="email" value={email} onChange={(event) => { setEmail(event.target.value); setOtpSent(false); setEmailVerified(false); setOtp(""); }} placeholder="only Enter Email Address" autoComplete="email" /></div></label>

              <div className={`aura-otp-status ${emailVerified ? "verified" : otpSent ? "sent" : ""}`}>
                <span className="aura-otp-status-icon">{emailVerified ? <Check size={16} /> : <ShieldCheck size={16} />}</span>
                <div><b>{emailVerified ? "Email verified" : otpSent ? "Verification code sent" : "Verify your email"}</b><small>{emailVerified ? "Your email is confirmed. You can create your account." : otpSent ? `Enter the 6-digit code sent to ${email.trim() || "your email"}.` : "We’ll send a one-time code to confirm it’s yours."}</small></div>
                {emailVerified && <Check size={18} className="aura-verified-check" />}
              </div>
              {otpSent && !emailVerified && <><label className="aura-field"><span>6-digit verification code</span><div className="aura-input-wrap aura-otp-input"><ShieldCheck size={18} /><input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp} onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="000000" /></div></label><button type="button" className="aura-link" disabled={isSubmitting || otpCooldown > 0} onClick={async()=>{setError("");setIsSubmitting(true);try{const r=await sendStudentOtp(email.trim(),roll.trim().toUpperCase());if(!r?.success)throw new Error(r?.message||"Resend failed");setOtp("");setOtpCooldown(30);setError("A new verification code was sent.");}catch(e){setError(e?.message||"Could not resend code.");}finally{setIsSubmitting(false);}}}>{otpCooldown>0?`Resend OTP in ${otpCooldown}s`:"Resend OTP"}</button></>}
            </>}

            <label className="aura-field"><span>Password</span><div className="aura-input-wrap"><span className="aura-lock-icon">⌑</span><input type={showPassword ? "text" : "password"} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={isRegister ? "Create a strong password" : "Enter your password"} autoComplete={isRegister ? "new-password" : "current-password"} /><button className="aura-show-password" type="button" onClick={() => setShowPassword((v) => !v)}>{showPassword ? "Hide" : "Show"}</button></div>{isRegister && <div className="aura-password-guidance"><small>Use 8+ characters including uppercase, lowercase, a number and a symbol.</small><div className="aura-password-checks">{[[password.length >= 8, "8+ characters"],[/[A-Z]/.test(password), "Uppercase"],[/[a-z]/.test(password), "Lowercase"],[/\d/.test(password), "Number"],[/[^A-Za-z0-9]/.test(password), "Symbol"]].map(([ok, label]) => <span key={label} className={ok ? "met" : ""}>{ok ? "✓" : "○"} {label}</span>)}</div></div>}</label>

              {!isRegister && <label className="aura-remember-row"><input type="checkbox" checked={rememberMe} onChange={(e) => {setRememberMe(e.target.checked);localStorage.setItem("aura_remember_me",e.target.checked?"true":"false");}} /> <span>Remember me</span></label>}
              {!isRegister && <button type="button" className="aura-forgot-link" onClick={() => {setRecoveryMode(true);setError("");setRecoveryRoll(roll === "host" ? "24AFAID" : roll);}}>Forgot password?</button>}

            {isRegister && !emailVerified && (
                <button
                  className="aura-verify-button"
                  type="button"
                  disabled={isSubmitting || otpCooldown > 0 || !roll.trim() || !email.trim()}
                  onClick={async () => {
                    setError("");
                    const normalizedRoll = roll.trim().toUpperCase();

                    if (!isValidRollNumber(normalizedRoll)) {
                      setError("Enter a roll number beginning with 24AFAID followed by at least three digits.");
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
                        setOtpCooldown(30);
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
          {showIOSInstall && <div className="aura-install-help" role="dialog" aria-modal="true">
            <button type="button" aria-label="Close install instructions" onClick={() => setShowIOSInstall(false)}>×</button>
            <strong>Install AURA Campus</strong>
            <p>On iPhone or iPad, open this website in Safari, tap <b>Share</b>, then choose <b>Add to Home Screen</b> and tap Add.</p>
            <p>On Android, use your browser menu and choose <b>Install app</b> or <b>Add to Home screen</b>.</p>
          </div>}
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

  setSession,

  onLogout,

  attendance,

  setAttendance,

  timetable,

  holidays,

  settings,

}) {

  const [page, setPage] = useState("dashboard");
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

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

  useEffect(() => {
    const dayKey = `aura_daily_reminder_${session.roll}_${formatDate(new Date())}`;
    if (localStorage.getItem(dayKey)) return;
    const markedToday = Object.keys(records).some((key) => key.startsWith(formatDate(new Date())));
    if (markedToday) { localStorage.setItem(dayKey, "done"); return; }
    const reminder = () => {
      if ("Notification" in window && Notification.permission === "granted") {
        new Notification("AURA Campus", { body: "Remember to mark today's attendance!", icon: "/favicon.ico" });
      } else {
        setPage("dashboard");
        window.alert("AURA Campus reminder: Remember to mark today’s attendance.");
      }
      localStorage.setItem(dayKey, "done");
    };
    const timer = setTimeout(reminder, 1500);
    return () => clearTimeout(timer);
  }, [session.roll]);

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

          onClick={() => setShowLogoutConfirm(true)}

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

          <button type="button" onClick={() => { setPage("reports"); setMenuOpen(false); }}><BookOpen size={17}/> Reports</button>
          <button type="button" onClick={() => { setPage("announcements"); setMenuOpen(false); }}><Users size={17}/> Announcements</button>
          <button type="button" onClick={() => { setPage("tickets"); setMenuOpen(false); }}><ShieldCheck size={17}/> My support requests</button>
          <button type="button" onClick={() => { setPage("help"); setMenuOpen(false); }}>
            <ShieldCheck size={17} /> Help & support
          </button>

          <button type="button" onClick={() => setShowLogoutConfirm(true)}>
            <LogOut size={17} /> Logout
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

        {page === "profile" && <ProfilePage session={session} settings={settings} setSession={setSession} />}
        {page === "reports" && <AttendanceReports records={records} />}
        {page === "announcements" && <AnnouncementsPage />}
        {page === "tickets" && <SupportTicketsPage session={session} />}
        {page === "help" && <HelpRequestPage session={session} />}

      </main>

      {/* Floating Help & Support launcher: visible throughout the student app */}
      <style>{`
        @keyframes auraHelpFloat { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-7px); } }
        @keyframes auraHelpPulse { 0%,100% { box-shadow: 0 0 16px rgba(52,211,153,.28), 0 0 28px rgba(168,85,247,.16); } 50% { box-shadow: 0 0 25px rgba(52,211,153,.48), 0 0 42px rgba(168,85,247,.30); } }
        @keyframes auraHelpRing { 0% { transform: scale(.88); opacity:.65; } 100% { transform:scale(1.45); opacity:0; } }
        .aura-floating-help { position:fixed; right:22px; bottom:24px; z-index:9998; width:66px; height:66px; border-radius:50%; border:1px solid rgba(167,243,208,.65); background:linear-gradient(135deg,rgba(16,185,129,.95),rgba(109,40,217,.96)); color:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; gap:1px; cursor:pointer; animation:auraHelpFloat 3s ease-in-out infinite, auraHelpPulse 2.6s ease-in-out infinite; backdrop-filter:blur(12px); -webkit-backdrop-filter:blur(12px); }
        .aura-floating-help:before { content:''; position:absolute; inset:-7px; border-radius:50%; border:1px solid rgba(110,231,183,.6); animation:auraHelpRing 2.4s ease-out infinite; pointer-events:none; }
        .aura-floating-help span { font-size:11px; font-weight:700; letter-spacing:.3px; line-height:1; }
        .aura-floating-help:hover { transform:scale(1.06); }
        @media(max-width:600px) { .aura-floating-help { width:58px;height:58px;right:16px;bottom:82px; } }
      `}</style>
      <button className="aura-floating-help" type="button" title="Help & Support" aria-label="Open Help and Support" onClick={() => setPage("help")}>
        <Headphones size={25} strokeWidth={2.2} />
        <span>Help ?</span>
      </button>

      {showLogoutConfirm && (
        <div className="aura-confirm-overlay" onClick={() => setShowLogoutConfirm(false)} style={{position:"fixed",inset:0,zIndex:100000,display:"flex",alignItems:"center",justifyContent:"center",padding:20,background:"rgba(3,8,7,.78)",backdropFilter:"blur(8px)"}}>
          <div className="aura-confirm-card" role="dialog" aria-modal="true" aria-labelledby="aura-logout-title" onClick={e=>e.stopPropagation()} style={{width:"min(420px,100%)",padding:28,borderRadius:24,background:"#101a16",border:"1px solid rgba(130,200,160,.3)",boxShadow:"0 24px 80px rgba(0,0,0,.55)",color:"#e5eee8",textAlign:"center"}}>
            <div className="aura-confirm-logo" style={{margin:"0 auto 16px",width:52,height:52,display:"grid",placeItems:"center",borderRadius:16,background:"linear-gradient(135deg,#83c99a,#5ab585)",color:"#092015",fontWeight:800,fontSize:24}}>A</div>
            <h2 id="aura-logout-title">Log out of AURA?</h2><p style={{color:"#aab9b0",lineHeight:1.6}}>Your attendance dashboard will close and you'll need to sign in again.</p>
            <div className="aura-confirm-actions" style={{display:"flex",gap:12,justifyContent:"center",marginTop:24}}><button type="button" onClick={()=>setShowLogoutConfirm(false)} style={{padding:"12px 18px",borderRadius:12,cursor:"pointer"}}>Stay logged in</button><button type="button" className="danger" onClick={onLogout} style={{padding:"12px 18px",borderRadius:12,cursor:"pointer",background:"#a83d48",color:"white",border:0}}>Log out</button></div>
          </div>
        </div>
      )}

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

function ProfilePage({ session, settings, setSession }) {
  const [name, setName] = useState(session.name || "");
  const [email, setEmail] = useState(session.email || "");
  const [saved, setSaved] = useState(false);
  const saveProfile = async () => {
    if (!supabase || !session.id) { setSaved(false); return; }
    const updates = { full_name: name.trim(), email: email.trim().toLowerCase() };
    const { error } = await supabase.from("student_profiles").update({ full_name: updates.full_name }).eq("user_id", session.id);
    if (!error) {
      setSession((current) => current ? { ...current, name: updates.full_name } : current);
      setSaved(true);
    } else {
      setSaved(false);
    }
  };
  return (
    <section className="profile-page">
      <div className="profile-avatar">{getInitials(name || session.name)}</div>
      <p className="eyebrow">STUDENT PROFILE</p><h1>{name || session.name}</h1>
      <div className="info-grid">
        <div className="info-card"><span>Roll number</span><strong>{session.roll}</strong></div>
        <div className="info-card"><span>Section</span><strong>{session.section || "—"}</strong></div>
        <div className="info-card"><span>Year</span><strong>{settings.year}</strong></div>
        <div className="info-card"><span>Department</span><strong>{settings.department}</strong></div>
        <div className="info-card"><span>University</span><strong>{settings.college}</strong></div>
        <div className="info-card"><span>Campus</span><strong>{settings.campus}</strong></div>
      </div>
      <div className="info-grid" style={{marginTop:20}}>
        <label className="aura-field"><span className="aura-label">Display name</span><input className="aura-input" value={name} onChange={(e)=>{setName(e.target.value);setSaved(false)}} /></label>
        <label className="aura-field"><span className="aura-label">Email (display)</span><input className="aura-input" value={email} disabled /></label>
      </div>
      <button className="aura-primary" type="button" onClick={saveProfile}>Save profile name</button>
      {saved && <p role="status">Profile updated.</p>}
      <small>Roll number and section cannot be edited here.</small>
    </section>
  );
}

function HelpRequestPage({ session }) {
  const [requestKind, setRequestKind] = useState("Update request");
  const [type, setType] = useState("Attendance");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [sent, setSent] = useState(false);
  const submit = (e) => {
    e.preventDefault();
    if (!subject.trim() || !message.trim()) return;
    const key = "aura_support_requests";
    const requests = JSON.parse(localStorage.getItem(key) || "[]");
    requests.unshift({id:`REQ-${Date.now()}`,kind:requestKind,roll:session.roll,name:session.name,email:session.email||"",type,subject:subject.trim(),message:message.trim(),createdAt:new Date().toISOString(),status:"Open"});
    localStorage.setItem(key, JSON.stringify(requests));
    setSent(true); setSubject(""); setMessage("");
  };
  return (
    <section className="profile-page">
      <p className="eyebrow">CUSTOMER SERVICE</p><h1>Help &amp; support</h1>
      <p>Send an update request or raise a complaint. Track submissions from My Support Requests.</p>
      <form className="aura-form" onSubmit={submit}>
        <label className="aura-field"><span className="aura-label">Request option</span>
          <select className="aura-input" value={requestKind} onChange={e=>{setRequestKind(e.target.value);setSent(false);}}>
            <option>Update request</option><option>Raise complaint</option>
          </select>
        </label>
        <label className="aura-field"><span className="aura-label">Type</span>
          <select className="aura-input" value={type} onChange={e=>setType(e.target.value)}>
            {[
              "Attendance","Login / OTP","Profile","Schedule / Timetable","Account / Registration","Technical issue","UI / Feature update","Other"
            ].map(v=><option key={v}>{v}</option>)}
          </select>
        </label>
        <label className="aura-field"><span className="aura-label">Subject</span><input className="aura-input" value={subject} onChange={e=>setSubject(e.target.value)} placeholder="Enter a short subject" required /></label>
        <label className="aura-field"><span className="aura-label">Message</span><textarea className="aura-input" rows={6} value={message} onChange={e=>setMessage(e.target.value)} placeholder={requestKind === "Raise complaint" ? "Describe your complaint and the details..." : "Describe the update you are requesting..."} required /></label>
        <button className="aura-primary" type="submit">Submit {requestKind.toLowerCase()}</button>
        {sent && <p role="status" style={{marginTop:12}}>Request submitted and saved.</p>}
      </form>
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

          <button type="button" className={page === "announcements" ? "active" : ""} onClick={() => setPage("announcements")}><Users size={17}/> Announcements</button>
          <button type="button" className={page === "support" ? "active" : ""} onClick={() => setPage("support")}><ShieldCheck size={17}/> Support inbox</button>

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

          {page === "announcements" && <HostAnnouncementsPage />}
          {page === "support" && <HostSupportRequestsPage />}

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
