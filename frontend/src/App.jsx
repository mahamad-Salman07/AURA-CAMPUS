import React, { useEffect, useMemo, useState } from "react";
import "./auth/AuthPremium.css";
import "./auth/Auth.css";
import "./host-refinements.css";
import "./schedule-skeuomorphic.css";
import "./aura-dashboard-schedule-overrides.css";
import OpeningAnimation from "./auth/OpeningAnimation.jsx";

import Dashboard from "./Dashboard.jsx";
import { supabase } from "./lib/supabase.js";
import {
  sendStudentOtp,
  verifyStudentOtp,
  sendPasswordRecoveryOtp,
  verifyPasswordRecoveryOtp,
  updateRecoveredStudentPassword,
} from "./services/studentService.js";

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
  Trash2,
  X,

} from "lucide-react";

import { SECTION_A, SECTION_B, START_DATE, END_DATE, HOLIDAYS } from "./data/timetable";

const STORAGE_KEYS = {

  session: "aura_session",

  students: "aura_students",

  attendance: "aura_attendance",

  timetable: "aura_timetable",
  timetableWeeks: "aura_timetable_weeks",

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

  dataEndDate: END_DATE,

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

const TIMETABLE_VERSION = "2026-12-02-v6";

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
  const [timetableWeeks, setTimetableWeeks] = useState(() => readStorage(STORAGE_KEYS.timetableWeeks, {}));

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
    writeStorage(STORAGE_KEYS.timetableWeeks, timetableWeeks);
  }, [timetableWeeks]);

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

        timetableWeeks={timetableWeeks}
        setTimetableWeeks={setTimetableWeeks}

        attendance={attendance}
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
      timetableWeeks={timetableWeeks}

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
  const [isHostLogin, setIsHostLogin] = useState(false);
  const [hostUsername, setHostUsername] = useState("host");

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
  const [rememberMe, setRememberMe] = useState(() => localStorage.getItem("aura_remember_me") === "true");
  const [recoveryRoll, setRecoveryRoll] = useState("");
  const [recoveryEmail, setRecoveryEmail] = useState("");
  const [recoveryOpen, setRecoveryOpen] = useState(false);
  const [recoveryBusy, setRecoveryBusy] = useState(false);
  const [recoveryOtpSent, setRecoveryOtpSent] = useState(false);
  const [recoveryOtp, setRecoveryOtp] = useState("");
  const [recoveryVerified, setRecoveryVerified] = useState(false);
  const [recoveryToken, setRecoveryToken] = useState("");
  const [recoveryNewPassword, setRecoveryNewPassword] = useState("");
  const [recoveryConfirmPassword, setRecoveryConfirmPassword] = useState("");
  const [showRecoveryPassword, setShowRecoveryPassword] = useState(false);

  useEffect(() => {
    const savedRoll = localStorage.getItem("aura_remembered_roll") || "";
    if (savedRoll) setRoll(savedRoll);
  }, []);

  // Password recovery is handled by the existing Google Apps Script webhook.
  const sendPasswordReset = async () => {
    setError("");
    const normalizedRoll = recoveryRoll.trim().toUpperCase();
    const normalizedEmail = recoveryEmail.trim().toLowerCase();

    if (!isValidRollNumber(normalizedRoll)) {
      setError("Enter your valid student roll number (24AFAID001–24AFAID114).");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Enter the email address registered with your student account.");
      return;
    }

    setRecoveryBusy(true);
    try {
      const result = await sendPasswordRecoveryOtp(normalizedRoll, normalizedEmail);
      if (!result?.success) {
        throw new Error(result?.message || "Could not send the verification code.");
      }

      setRecoveryRoll(normalizedRoll);
      setRecoveryEmail(normalizedEmail);
      setRecoveryOtpSent(true);
      setRecoveryOtp("");
      setRecoveryVerified(false);
      setRecoveryToken("");
      setError("A six-digit verification code has been sent to your registered email. Check your inbox and spam folder.");
    } catch (err) {
      setError(err?.message || "Password recovery service is unavailable. Please try again.");
    } finally {
      setRecoveryBusy(false);
    }
  };

  const verifyRecoveryOtp = async () => {
    setError("");
    if (!/^\d{6}$/.test(recoveryOtp.trim())) {
      setError("Enter the six-digit verification code.");
      return;
    }

    setRecoveryBusy(true);
    try {
      const result = await verifyPasswordRecoveryOtp(
        recoveryRoll.trim().toUpperCase(),
        recoveryEmail.trim().toLowerCase(),
        recoveryOtp.trim()
      );

      if (!result?.verified || !result?.recoveryToken) {
        throw new Error(result?.message || "Incorrect or expired OTP. Request a new code.");
      }

      setRecoveryVerified(true);
      setRecoveryToken(result.recoveryToken);
      setError("Email verified. You can now create a new password.");
    } catch (err) {
      setError(err?.message || "OTP verification failed. Please try again.");
    } finally {
      setRecoveryBusy(false);
    }
  };

  const updateRecoveredPassword = async () => {
    setError("");

    if (recoveryNewPassword.length < 8) {
      setError("Your new password must contain at least 8 characters.");
      return;
    }

    if (recoveryNewPassword !== recoveryConfirmPassword) {
      setError("The new passwords do not match.");
      return;
    }

    if (!recoveryToken) {
      setError("Your verification has expired. Please request a new OTP.");
      return;
    }

    setRecoveryBusy(true);
    try {
      const result = await updateRecoveredStudentPassword(
        recoveryRoll.trim().toUpperCase(),
        recoveryEmail.trim().toLowerCase(),
        recoveryToken,
        recoveryNewPassword
      );

      if (!result?.success) {
        throw new Error(result?.message || "Could not update the password.");
      }

      const completedRoll = recoveryRoll.trim().toUpperCase();
      setRecoveryOpen(false);
      setRecoveryOtpSent(false);
      setRecoveryOtp("");
      setRecoveryVerified(false);
      setRecoveryToken("");
      setRecoveryNewPassword("");
      setRecoveryConfirmPassword("");
      setRecoveryEmail("");
      setPassword("");
      setRoll(completedRoll);
      setError("Your password has been updated successfully. Please sign in with your new password.");
    } catch (err) {
      setError(err?.message || "Could not update the password. Please try again.");
    } finally {
      setRecoveryBusy(false);
    }
  };

  const submit = async (event) => {
    event.preventDefault();
    setError("");

    const username = isHostLogin ? hostUsername.trim().toLowerCase() : roll.trim().toLowerCase();
    if (isHostLogin && username !== "host") {
      setError("Enter the Host username: host.");
      return;
    }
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
          setPassword("");
          setError("Incorrect Host username or password. Please try again.");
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

    if (!isRegister) {
      localStorage.setItem("aura_remember_me", rememberMe ? "true" : "false");
      if (rememberMe) localStorage.setItem("aura_remembered_roll", normalizedRoll);
      else localStorage.removeItem("aura_remembered_roll");
    }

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

        const serverMessage = String(payload?.error || functionError?.message || "").toLowerCase();
        const invalidCredentials = functionError?.context?.status === 401 ||
          functionError?.context?.status === 400 ||
          /invalid.*(password|credential)|incorrect.*password|wrong.*password|unauthorized/.test(serverMessage) ||
          payload?.code === "INVALID_CREDENTIALS";
        setPassword("");
        setError(invalidCredentials
          ? "Incorrect roll number or password. Please check your details and try again."
          : "We couldn't sign you in right now. Please try again in a moment.");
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
      const message = String(err?.message || "").toLowerCase();
      if (!isRegister && /invalid.*(password|credential)|incorrect.*password|wrong.*password|unauthorized/.test(message)) {
        setPassword("");
        setError("Incorrect roll number or password. Please check your details and try again.");
      } else {
        setError(isRegister
          ? (err?.message || "Registration could not be completed. Please try again.")
          : "We couldn't sign you in right now. Please check your connection and try again.");
      }
    } finally {
      setIsSubmitting(false);
    }

  };

  return (
    <main className="aura-simple-auth">
      <style>{`
        .aura-simple-auth {
          min-height:100vh; display:flex; align-items:center; justify-content:center;
          padding:36px 24px; background:
            radial-gradient(ellipse at 12% 12%,rgba(83,143,111,.18),transparent 36%),
            radial-gradient(ellipse at 90% 88%,rgba(66,103,148,.14),transparent 34%),#080d12;
          color:#e8edf3; font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif;
        }
        .aura-auth-layout {
          width:100%; max-width:1120px; min-height:690px; display:grid;
          grid-template-columns:1fr 1fr; overflow:hidden; border:1px solid #26343b;
          border-radius:24px; background:rgba(16,24,32,.78); backdrop-filter:blur(22px) saturate(145%);
          -webkit-backdrop-filter:blur(22px) saturate(145%); box-shadow:0 28px 90px #0009,inset 0 1px 0 rgba(255,255,255,.07);
        }
        .aura-auth-hero {
          display:flex; flex-direction:column; justify-content:center; padding:54px 52px;
          background:linear-gradient(145deg,#102b1e 0%,#102319 55%,#0d1b16 100%);
          border-right:1px solid rgba(255,255,255,.07);
        }
        .aura-auth-hero .hero-kicker {
          display:inline-flex; align-items:center; gap:9px; width:max-content; margin:0 0 30px;
          padding:9px 14px; border:1px solid rgba(125,207,157,.28); border-radius:30px;
          background:rgba(103,177,128,.10); color:#a8e8c0; font-size:10px;
          font-weight:800; letter-spacing:1.6px;
        }
        .aura-auth-hero .hero-dot { width:7px;height:7px;border-radius:50%;background:#63d99b;box-shadow:0 0 12px #63d99b; }
        .aura-auth-hero h2 { max-width:470px; margin:0; color:#f0f5f1; font-size:clamp(34px,4vw,48px);
          line-height:1.18; letter-spacing:-1.7px; }
        .aura-auth-hero h2 span { color:#83c99a; }
        .aura-auth-hero .hero-copy { max-width:420px; margin:18px 0 30px; color:#b3c5b9; font-size:15px; line-height:1.8; }
        .aura-auth-feature {
          display:flex; align-items:center; gap:14px; margin-top:13px; padding:16px;
          border:1px solid rgba(255,255,255,.10); border-radius:15px;
          background:rgba(255,255,255,.055); backdrop-filter:blur(12px);-webkit-backdrop-filter:blur(12px);
          color:#e1eee5; box-shadow:inset 0 1px 0 rgba(255,255,255,.05);
        }
        .aura-auth-feature-icon { width:40px;height:40px;display:grid;place-items:center;flex:none;
          border-radius:12px;background:rgba(119,159,220,.15);color:#a9c8ff; }
        .aura-auth-feature:nth-of-type(2) .aura-auth-feature-icon { background:rgba(44,190,184,.14);color:#70e1d9; }
        .aura-auth-feature strong { display:block;font-size:13px; }
        .aura-auth-feature small { display:block;margin-top:4px;color:#9db0a4;font-size:11px; }
        .aura-simple-card {
          width:100%; max-width:none; padding:48px 54px; border:0; border-radius:0;
          background:rgba(16,24,32,.62); backdrop-filter:blur(24px) saturate(150%);
          -webkit-backdrop-filter:blur(24px) saturate(150%); box-shadow:inset 0 1px 0 rgba(255,255,255,.055); align-self:center;
        }
        .aura-simple-brand { display:flex; align-items:center; gap:11px; margin-bottom:30px; }
        .aura-simple-logo { width:42px;height:42px;display:grid;place-items:center;border-radius:12px;
          background:linear-gradient(135deg,#8bd7a5,#5c9c79);color:#07130c;font-weight:900;font-size:23px; }
        .aura-simple-brand strong { display:block;letter-spacing:3px;font-size:17px; }
        .aura-simple-brand small { display:block;color:#91a39a;letter-spacing:3px;font-size:9px;margin-top:2px; }
        .aura-simple-heading { margin-bottom:24px; }
        .aura-simple-heading .eyebrow { color:#8fc9a2;font-size:11px;font-weight:700;letter-spacing:2px;margin:0 0 9px; }
        .aura-simple-heading h1 { margin:0;font-size:29px;line-height:1.2;letter-spacing:-.8px; }
        .aura-simple-heading p { color:#9ba9b5;margin:9px 0 0;font-size:14px; }
        .aura-simple-tabs { display:flex;gap:5px;padding:4px;background:#0b1117;border:1px solid #29363e;border-radius:11px;margin-bottom:23px; }
        .aura-simple-tabs button { flex:1;border:0;border-radius:8px;padding:11px;background:transparent;color:#aab6c0;font-weight:600;cursor:pointer; }
        .aura-simple-tabs button.active { background:#263b31;color:#d9f5e2;box-shadow:inset 0 0 0 1px #41664f; }
        .aura-simple-form { display:grid;gap:16px; }
        .aura-simple-field { display:grid;gap:7px;color:#d5dde4;font-size:13px;font-weight:600; }
        .aura-simple-input { min-height:48px;display:flex;align-items:center;gap:9px;padding:0 13px;
          border:1px solid #34424b;border-radius:10px;background:#0b1218; }
        .aura-simple-input:focus-within { border-color:#78b98e;box-shadow:0 0 0 3px #78b98e20; }
        .aura-simple-input input { min-width:0;width:100%;border:0;outline:0;background:transparent;color:#f2f5f7;font:inherit;font-size:14px; }
        .aura-simple-input input::placeholder { color:#687783; }
        .aura-simple-prefix { color:#a9d8b8;font-weight:700;white-space:nowrap;letter-spacing:.3px; }
        .aura-simple-input button { border:0;background:transparent;color:#a9d8b8;font-weight:600;cursor:pointer; }
        .aura-simple-hint { color:#82919d;font-size:11px;font-weight:400; }
        .aura-simple-options { display:flex;align-items:center;justify-content:space-between;gap:12px;font-size:13px; }
        .aura-simple-remember { display:flex;align-items:center;gap:8px;color:#c2cbd2;cursor:pointer; }
        .aura-simple-remember input { accent-color:#79bd91;width:15px;height:15px; }
        .aura-simple-link { border:0;background:none;padding:4px 0;color:#9bd3ad;font:inherit;font-weight:600;cursor:pointer; }
        .aura-simple-recovery { display:grid;gap:12px;padding:15px;border:1px solid #34483b;border-radius:11px;background:#0c1511; }
        .aura-simple-verify { padding:14px;border:1px solid #34483b;border-radius:11px;background:#0c1511; }
        .aura-simple-verify b { display:block;font-size:13px;margin-bottom:5px; }
        .aura-simple-verify p { margin:0;color:#9ba9b5;font-size:12px;line-height:1.5; }
        .aura-simple-primary { width:100%;min-height:49px;border:0;border-radius:10px;background:linear-gradient(100deg,#8bd4a3,#65ad7d);
          color:#07140b;font-size:14px;font-weight:800;cursor:pointer;display:flex;align-items:center;justify-content:center;gap:9px; }
        .aura-simple-primary:disabled { opacity:.55;cursor:not-allowed; }
        .aura-simple-secondary { width:100%;min-height:45px;border:1px solid #46614f;border-radius:9px;background:#1a2b21;color:#c9f0d4;font-weight:700;cursor:pointer; }
        .aura-simple-alert { padding:11px 13px;border:1px solid #705b37;border-radius:9px;background:#211b11;color:#f2d7a5;font-size:12px;line-height:1.5; }
        .aura-simple-alert.success { border-color:#3b7250;background:#102218;color:#bce8c8; }
        .aura-simple-alert[role="alert"] { border-color:rgba(255,105,105,.42);background:rgba(104,28,28,.22);color:#ffb9b9; }
        .aura-simple-recovery { backdrop-filter:blur(18px) saturate(145%);-webkit-backdrop-filter:blur(18px) saturate(145%);background:rgba(12,21,17,.72);box-shadow:inset 0 1px 0 rgba(255,255,255,.06),0 12px 34px rgba(0,0,0,.16); }
        .aura-simple-bottom { margin-top:22px;text-align:center;color:#9ba9b5;font-size:13px; }
        .aura-simple-bottom button { border:0;background:none;color:#a6dbb5;font-weight:700;cursor:pointer;margin-left:4px; }
        .aura-simple-foot { margin-top:22px;padding-top:17px;border-top:1px solid #26343b;text-align:center;color:#71818d;font-size:11px; }
        @media(max-width:850px){
          .aura-auth-layout{max-width:540px;min-height:0;grid-template-columns:1fr}
          .aura-auth-hero{padding:30px 32px 26px;border-right:0;border-bottom:1px solid rgba(255,255,255,.07)}
          .aura-auth-hero h2{font-size:30px}
          .aura-auth-hero .hero-kicker{margin-bottom:18px}
          .aura-auth-hero .hero-copy{margin:12px 0 16px}
          .aura-auth-feature{margin-top:9px;padding:11px 13px}
          .aura-auth-hero>div:last-child{display:none}
          .aura-simple-card{padding:30px 32px}
        }
        .aura-account-mode{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:-10px 0 20px;padding:5px;border:1px solid rgba(130,170,148,.22);border-radius:13px;background:rgba(4,15,12,.45)}
        .aura-account-mode button{border:1px solid transparent;border-radius:9px;padding:10px 12px;background:transparent;color:#a9b8b0;font-weight:700;cursor:pointer}
        .aura-account-mode button.selected{background:linear-gradient(145deg,#234c39,#183728);border-color:rgba(127,211,158,.45);color:#c9f4d8;box-shadow:inset 0 1px rgba(255,255,255,.1),0 3px 8px rgba(0,0,0,.2)}
        .aura-account-mode button:focus-visible{outline:2px solid #80d6a0;outline-offset:2px}
        @media(max-width:520px){
          .aura-simple-auth{padding:14px}
          .aura-auth-layout{border-radius:18px}
          .aura-auth-hero{padding:23px 22px}
          .aura-auth-hero h2{font-size:27px}
          .aura-simple-card{padding:25px 20px}
          .aura-simple-heading h1{font-size:26px}
        }
      `}</style>

      <div className="aura-auth-layout">
        <aside className="aura-auth-hero">
          <div className="aura-simple-brand">
            <div className="aura-simple-logo">A</div>
            <div><strong>AURA</strong><small>CAMPUS</small></div>
          </div>
          <p className="hero-kicker"><span className="hero-dot" /> SMART CAMPUS · ATTENDANCE</p>
          <h2>{isRegister ? <>Your campus life,<br /><span>connected.</span></> : <>Welcome to a<br /><span>smarter campus.</span></>}</h2>
          <p className="hero-copy">
            {isRegister
              ? "Create your student account and make every class count. Your attendance journey starts here."
              : "One secure space to track your classes, understand your attendance, and stay ahead."}
          </p>
          <div className="aura-auth-feature">
            <div className="aura-auth-feature-icon"><ShieldCheck size={21} /></div>
            <div><strong>Secure student access</strong><small>Email OTP verification</small></div>
            <Check size={17} color="#79d9a1" style={{ marginLeft:"auto" }} />
          </div>
          <div className="aura-auth-feature">
            <div className="aura-auth-feature-icon"><CalendarDays size={21} /></div>
            <div><strong>Attendance at a glance</strong><small>Classes, percentages &amp; targets</small></div>
            <Check size={17} color="#79d9a1" style={{ marginLeft:"auto" }} />
          </div>
          <div style={{ marginTop:"auto",paddingTop:34,color:"#789486",fontSize:10,letterSpacing:1.5,fontWeight:700 }}>
            ● BUILT FOR YOUR ACADEMIC JOURNEY
          </div>
        </aside>
        <section className="aura-simple-card">
        <div className="aura-simple-brand">
          <div className="aura-simple-logo">A</div>
          <div><strong>AURA</strong><small>CAMPUS</small></div>
        </div>

        <header className="aura-simple-heading">
          <p className="eyebrow">{isRegister ? "STUDENT REGISTRATION" : isHostLogin ? "HOST ADMINISTRATION" : "STUDENT PORTAL"}</p>
          <h1>{isRegister ? "Create your account" : isHostLogin ? "Host sign in" : "Welcome back"}</h1>
          <p>{isRegister ? "Enter your details to register for AURA Campus." : isHostLogin ? "Sign in to manage students, attendance settings and campus data." : "Sign in to view your attendance and class schedule."}</p>
        </header>

        <div className="aura-simple-tabs" role="tablist" aria-label="Account action">
          <button type="button" role="tab" aria-selected={!isRegister} className={!isRegister ? "active" : ""}
            onClick={() => { setIsRegister(false); setIsHostLogin(false); setError(""); setOtp(""); setOtpSent(false); setEmailVerified(false); setRecoveryOpen(false); }}>
            Sign in
          </button>
          <button type="button" role="tab" aria-selected={isRegister} className={isRegister ? "active" : ""}
            onClick={() => { setIsRegister(true); setIsHostLogin(false); setError(""); setOtp(""); setOtpSent(false); setEmailVerified(false); setRecoveryOpen(false); }}>
            Create account
          </button>
        </div>

        {!isRegister && !recoveryOpen && (
          <div className="aura-account-mode" aria-label="Choose account type">
            <button type="button" className={!isHostLogin ? "selected" : ""} onClick={() => { setIsHostLogin(false); setHostUsername("host"); setError(""); setPassword(""); }}>Student login</button>
            <button type="button" className={isHostLogin ? "selected" : ""} onClick={() => { setIsHostLogin(true); setError(""); setPassword(""); }}>Host login</button>
          </div>
        )}

                  {recoveryOpen && !isRegister && <section className="aura-simple-recovery aura-glass-panel" aria-label="Forgot password verification">
            <div className="aura-recovery-heading">
              <span className="aura-recovery-icon"><ShieldCheck size={20} /></span>
              <div><strong>Reset your password</strong><small>Verify your student roll number and registered email using a six-digit OTP.</small></div>
            </div>
            <label className="aura-simple-field">Student roll number
              <div className="aura-simple-input">
                <span className="aura-simple-prefix">24AFAID</span>
                <input value={recoveryRoll.replace(/^24AFAID/i, "")} onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, "").slice(0, 3);
                  setRecoveryRoll(digits ? `24AFAID${digits}` : "");
                  setRecoveryOtpSent(false); setRecoveryVerified(false); setRecoveryOtp(""); setRecoveryToken("");
                }} placeholder="Enter 3-digit number" inputMode="numeric" maxLength={3} disabled={recoveryVerified} />
              </div>
            </label>
            <label className="aura-simple-field">Registered email address
              <div className="aura-simple-input">
                <input type="email" value={recoveryEmail} onChange={(event) => {
                  setRecoveryEmail(event.target.value);
                  setRecoveryOtpSent(false); setRecoveryVerified(false); setRecoveryOtp(""); setRecoveryToken("");
                }} placeholder="Enter your registered email address" autoComplete="email" disabled={recoveryVerified} />
              </div>
              <small className="aura-simple-hint">Use the email address already registered with AURA.</small>
            </label>
            {!recoveryOtpSent && <button type="button" className="aura-simple-secondary" disabled={recoveryBusy} onClick={sendPasswordReset}>
              {recoveryBusy ? "Sending code…" : "Send verification code"}
            </button>}
            {recoveryOtpSent && !recoveryVerified && <>
              <label className="aura-simple-field">Six-digit verification code
                <div className="aura-simple-input">
                  <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6}
                    value={recoveryOtp} onChange={(event) => setRecoveryOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="Enter the OTP" />
                </div>
              </label>
              <div className="aura-recovery-actions">
                <button type="button" className="aura-simple-secondary" disabled={recoveryBusy} onClick={verifyRecoveryOtp}>
                  {recoveryBusy ? "Verifying…" : "Verify OTP"}
                </button>
                <button type="button" className="aura-simple-link" disabled={recoveryBusy} onClick={sendPasswordReset}>Resend code</button>
              </div>
            </>}
            {recoveryVerified && <>
              <label className="aura-simple-field">New password
                <div className="aura-simple-input">
                  <input type={showRecoveryPassword ? "text" : "password"} value={recoveryNewPassword}
                    onChange={(event) => setRecoveryNewPassword(event.target.value)}
                    placeholder="Enter new password" autoComplete="new-password" />
                  <button type="button" onClick={() => setShowRecoveryPassword((value) => !value)}>{showRecoveryPassword ? "Hide" : "Show"}</button>
                </div>
              </label>
              <label className="aura-simple-field">Confirm new password
                <div className="aura-simple-input">
                  <input type={showRecoveryPassword ? "text" : "password"} value={recoveryConfirmPassword}
                    onChange={(event) => setRecoveryConfirmPassword(event.target.value)}
                    placeholder="Re-enter new password" autoComplete="new-password" />
                </div>
              </label>
              <button type="button" className="aura-simple-secondary" disabled={recoveryBusy} onClick={updateRecoveredPassword}>
                {recoveryBusy ? "Updating password…" : "Save new password"}
              </button>
            </>}
            {error && <div className={`aura-simple-alert${error.toLowerCase().includes("verified") || error.toLowerCase().includes("sent") ? " success" : ""}`} role="status">{error}</div>}
            <button type="button" className="aura-simple-link aura-recovery-back" onClick={() => {
              setRecoveryOpen(false); setRecoveryOtpSent(false); setRecoveryVerified(false);
              setRecoveryOtp(""); setRecoveryToken(""); setRecoveryNewPassword(""); setRecoveryConfirmPassword(""); setError("");
            }}>Back to sign in</button>
          </section>}

        {!recoveryOpen && <form className="aura-simple-form" onSubmit={submit}>
          {isHostLogin ? (
            <label className="aura-simple-field">Host username
              <div className="aura-simple-input">
                <input value={hostUsername} onChange={(event) => { setHostUsername(event.target.value); setError(""); }} placeholder="Enter Host username" autoComplete="username" aria-label="Host username" />
              </div>
              <small className="aura-simple-hint">Use the Host account configured by the application administrator.</small>
            </label>
          ) : (
            <label className="aura-simple-field">Student roll number
              <div className="aura-simple-input">
                <span className="aura-simple-prefix">24AFAID</span>
                <input value={roll.replace(/^24AFAID/i, "")} onChange={(event) => {
                  const digits = event.target.value.replace(/\D/g, "").slice(0, 3);
                  setRoll(digits ? `24AFAID${digits}` : ""); setError(""); setOtpSent(false); setEmailVerified(false); setOtp("");
                }} placeholder="Enter 3-digit number" inputMode="numeric" maxLength={3} autoComplete="username" aria-label="Three digit student roll number" />
              </div>
              <small className="aura-simple-hint">Valid student numbers: 001–114</small>
            </label>
          )}

          {isRegister && <>
            <label className="aura-simple-field">Full name
              <div className="aura-simple-input">
                <input value={name} onChange={(event) => setName(event.target.value)} placeholder="Enter your full name" autoComplete="name" />
              </div>
            </label>
            <label className="aura-simple-field">Email address
              <div className="aura-simple-input">
                <input type="email" value={email} onChange={(event) => { setEmail(event.target.value); setOtpSent(false); setEmailVerified(false); setOtp(""); }} placeholder="Enter your email address" autoComplete="email" />
              </div>
            </label>

            <div className={`aura-simple-verify${emailVerified ? " success" : ""}`}>
              <b>{emailVerified ? "✓ Email verified" : otpSent ? "Verification code sent" : "Verify your email"}</b>
              <p>{emailVerified ? "Your email is verified. You can now create your account." : otpSent ? `Enter the six-digit code sent to ${email.trim()}.` : "We will send a one-time code to confirm your email address."}</p>
            </div>

            {otpSent && !emailVerified && <label className="aura-simple-field">Six-digit verification code
              <div className="aura-simple-input">
                <input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={otp}
                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))} placeholder="Enter OTP" />
              </div>
            </label>}
          </>}

          <label className="aura-simple-field">Password
            <div className="aura-simple-input">
              <input type={showPassword ? "text" : "password"} value={password}
                onChange={(event) => { setPassword(event.target.value); if (error) setError(""); }}
                placeholder={isRegister ? "Create a password (at least 6 characters)" : "Enter your password"}
                autoComplete={isRegister ? "new-password" : "current-password"} />
              <button type="button" onClick={() => setShowPassword((value) => !value)}>{showPassword ? "Hide" : "Show"}</button>
            </div>
            {isRegister && <small className="aura-simple-hint">Use at least 6 characters.</small>}
          </label>

          {!isRegister && !isHostLogin && <div className="aura-simple-options">
            <label className="aura-simple-remember">
              <input type="checkbox" checked={rememberMe} onChange={(event) => setRememberMe(event.target.checked)} />
              Remember me
            </label>
            <button type="button" className="aura-simple-link" onClick={() => {
              setRecoveryRoll(roll || ""); setRecoveryEmail(email || ""); setRecoveryOpen(true); setRecoveryOtpSent(false);
              setRecoveryVerified(false); setRecoveryOtp(""); setRecoveryToken(""); setError("");
            }}>Forgot password?</button>
          </div>}



          {isRegister && !emailVerified && <button className="aura-simple-secondary" type="button"
            disabled={isSubmitting || !roll.trim() || !email.trim()}
            onClick={async () => {
              setError("");
              const normalizedRoll = roll.trim().toUpperCase();
              if (!isValidRollNumber(normalizedRoll)) { setError("Enter a valid student roll number from 24AFAID001 to 24AFAID114."); return; }
              if (!name.trim()) { setError("Enter your full name."); return; }
              if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) { setError("Enter a valid email address."); return; }
              if (!supabase) { setError("Supabase is not configured. Check your frontend .env settings."); return; }
              setIsSubmitting(true);
              try {
                if (!otpSent) {
                  const result = await sendStudentOtp(email.trim(), normalizedRoll);
                  if (!result?.success) { setError(result?.message || "Could not send verification code."); return; }
                  setOtpSent(true); setOtp(""); setError("Verification code sent. Check your inbox and spam folder."); return;
                }
                if (!/^\d{6}$/.test(otp.trim())) { setError("Enter the six-digit verification code."); return; }
                const result = await verifyStudentOtp(email.trim(), normalizedRoll, otp.trim());
                if (!result?.verified) { setError(result?.message || "Verification failed. Check your code and try again."); return; }
                setEmailVerified(true); setError("Email verified successfully. Click Create student account to finish.");
              } catch (err) {
                setError(err?.message || "Email verification failed. Please try again.");
              } finally { setIsSubmitting(false); }
            }}>
            {isSubmitting ? "Please wait…" : otpSent ? "Verify email code" : "Send verification code"}
          </button>}

          {error && <div className={`aura-simple-alert${emailVerified && error.toLowerCase().includes("verified") ? " success" : ""}`} role="alert">{error}</div>}

          {(!isRegister || emailVerified) && <button className="aura-simple-primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? "Please wait…" : isRegister ? "Create student account" : "Sign in"}
          </button>}
        </form>}

        <div className="aura-simple-bottom">
          {isRegister ? "Already have an account?" : "New to AURA Campus?"}
          <button type="button" onClick={() => {
            setIsRegister((value) => !value); setError(""); setOtp(""); setOtpSent(false);
            setEmailVerified(false); setRecoveryOpen(false);
          }}>{isRegister ? "Sign in" : "Create an account"}</button>
        </div>
        <footer className="aura-simple-foot">
          <ShieldCheck size={13} style={{ verticalAlign: "middle", marginRight: 5 }} />
          Secure student access · {settings.department || "AI & Data Science"}
        </footer>
        </section>
      </div>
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
  timetableWeeks = {},

  holidays,

  settings,

}) {

  const [page, setPage] = useState("dashboard");

  const [date, setDate] = useState(formatDate(new Date()));

  const [menuOpen, setMenuOpen] = useState(false);
  const [showStudentLogoutConfirm, setShowStudentLogoutConfirm] = useState(false);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarMonth, setCalendarMonth] = useState(() => {
    const current = parseDate(formatDate(new Date()));
    return new Date(current.getFullYear(), current.getMonth(), 1);
  });

  const effectiveSection =

    getSectionFromRoll(session.roll) ||

    session.section ||

    "A";

  const getWeekKeyForDate = (dateValue) => {
    const value = parseDate(dateValue);
    const day = value.getDay();
    value.setDate(value.getDate() - ((day + 6) % 7));
    return formatDate(value);
  };

  const getPeriodsForDate = (dateValue, dayNameValue) => {
    const weekKey = getWeekKeyForDate(dateValue);
    const week = timetableWeeks?.[weekKey];
    const override = week?.[effectiveSection]?.[dayNameValue];
    return Array.isArray(override) ? override : (timetable?.[effectiveSection]?.[dayNameValue] || []);
  };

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
      const customHoliday = (holidays || []).some((holiday) =>
        typeof holiday === "string" ? holiday === dateValue : holiday?.date === dateValue
      );
      return dayName === "Sunday" || Boolean(HOLIDAYS?.[dateValue]) || customHoliday;
    };

    if (firstFutureDate <= END_DATE) {
      const cursor = parseDate(firstFutureDate);
      const end = parseDate(END_DATE);
      while (cursor <= end) {
        const dateValue = formatDate(cursor);
        const dayNameValue = getDayName(dateValue);
        if (!isHolidayDate(dateValue, dayNameValue)) {
          const periods = getPeriodsForDate(formatDate(cursor), dayNameValue)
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
  }, [records, timetable, timetableWeeks, effectiveSection, holidays]);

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

  const fixedHolidayName = HOLIDAYS?.[date] || "";

  const customHolidayName = holidays.find((holiday) =>

    typeof holiday === "object" && holiday?.date === date

  )?.name || "";

  const holidayName = fixedHolidayName || customHolidayName;

  const isHoliday = isCustomHoliday || Boolean(fixedHolidayName) || dayName === "Sunday";

  const isOutsideDataRange = date < START_DATE || date > END_DATE;

  const classes = isOutsideDataRange ? [] : getPeriodsForDate(date, dayName);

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

          onClick={() => setShowStudentLogoutConfirm(true)}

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

          <button type="button" onClick={() => { setShowStudentLogoutConfirm(true); setMenuOpen(false); }}>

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

      {showStudentLogoutConfirm && (
        <div className="aura-confirm-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowStudentLogoutConfirm(false); }}>
          <section className="aura-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="student-logout-title" aria-describedby="student-logout-description">
            <div className="aura-confirm-icon"><LogOut size={23} /></div>
            <h2 id="student-logout-title">Log out of AURA?</h2>
            <p id="student-logout-description">You will need to sign in again to access your attendance and schedule.</p>
            <div className="aura-confirm-actions">
              <button className="secondary-btn" type="button" onClick={() => setShowStudentLogoutConfirm(false)}>Stay signed in</button>
              <button className="danger-btn" type="button" onClick={onLogout}>Log out</button>
            </div>
          </section>
        </div>
      )}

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
  timetableWeeks = {},
  setTimetableWeeks = () => {},
  attendance = {},

  holidays,

  setHolidays,

  settings,

  setSettings,

}) {

  const [page, setPage] = useState("dashboard");
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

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

          onClick={() => setShowLogoutConfirm(true)}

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
              timetableWeeks={timetableWeeks}
              setTimetableWeeks={setTimetableWeeks}
            />

          )}

          {page === "students" && (

            <HostStudents
              students={students}
              setStudents={setStudents}
              attendance={attendance}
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
      {showLogoutConfirm && <div className="aura-confirm-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setShowLogoutConfirm(false); }}><section className="aura-confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="host-logout-title" aria-describedby="host-logout-description"><div className="aura-confirm-icon"><LogOut size={23}/></div><h2 id="host-logout-title">Log out of AURA?</h2><p id="host-logout-description">Your host session will end. You can sign in again at any time.</p><div className="aura-confirm-actions"><button className="secondary-btn" type="button" onClick={() => setShowLogoutConfirm(false)}>Stay signed in</button><button className="danger-btn" type="button" onClick={onLogout}>Log out</button></div></section></div>}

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
  timetableWeeks = {},
  setTimetableWeeks = () => {},
}) {

  const [section, setSection] = useState("A");

  const [day, setDay] = useState("Monday");

  const [start, setStart] = useState("09:00");

  const [end, setEnd] = useState("10:00");

  const [subject, setSubject] = useState("");

  const [type, setType] = useState("Class");
  const [sourceWeek, setSourceWeek] = useState("");
  const [targetWeek, setTargetWeek] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  const mondayKey = (value) => {
    const date = parseDate(value);
    date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
    return formatDate(date);
  };
  const editingWeekKey = targetWeek ? mondayKey(targetWeek) : "";
  const periods = (editingWeekKey && timetableWeeks?.[editingWeekKey]?.[section]?.[day]) || timetable?.[section]?.[day] || [];
  const subjectOptions = useMemo(() => {
    const values = new Set();
    Object.values(timetable || {}).forEach((sectionDays) => Object.values(sectionDays || {}).forEach((items) => (items || []).forEach((item) => {
      const name = String(item?.[2] || "").trim();
      if (name && !["break", "holiday"].includes(String(item?.[3] || "").toLowerCase()) && !["break", "holiday"].includes(name.toLowerCase())) values.add(name);
    })));
    return [...values].sort((a,b) => a.localeCompare(b));
  }, [timetable]);

  const copyPreviousWeek = () => {
    if (!sourceWeek || !targetWeek) { setCopyMessage("Choose both the previous week and the week to update."); return; }
    const source = mondayKey(sourceWeek);
    const target = mondayKey(targetWeek);
    if (source === target) { setCopyMessage("Choose two different weeks."); return; }
    const sourceData = timetableWeeks?.[source] || {
      A: Object.fromEntries(Object.keys(DEFAULT_TIMETABLE.A).map((d) => [d, timetable?.A?.[d] || []])),
      B: Object.fromEntries(Object.keys(DEFAULT_TIMETABLE.B).map((d) => [d, timetable?.B?.[d] || []])),
    };
    const clone = (value) => JSON.parse(JSON.stringify(value));
    setTimetableWeeks((current) => ({ ...current, [target]: clone(sourceData) }));
    setCopyMessage(`Copied ${source} timetable into the week starting ${target}. You can now edit that week independently.`);
  };

  const addPeriod = (event) => {

    event.preventDefault();

    if (!subject.trim()) return;

    const newPeriod = [

      start,

      end,

      subject.trim(),

      type,

    ];

    if (editingWeekKey) {
      setTimetableWeeks((current) => {
        const existingWeek = current?.[editingWeekKey] || {
          A: Object.fromEntries(Object.keys(DEFAULT_TIMETABLE.A).map((d) => [d, timetable?.A?.[d] || []])),
          B: Object.fromEntries(Object.keys(DEFAULT_TIMETABLE.B).map((d) => [d, timetable?.B?.[d] || []])),
        };
        return { ...current, [editingWeekKey]: { ...existingWeek, [section]: { ...(existingWeek?.[section] || {}), [day]: [...(existingWeek?.[section]?.[day] || timetable?.[section]?.[day] || []), newPeriod] } } };
      });
    } else {
      setTimetable((current) => ({ ...current, [section]: { ...current[section], [day]: [...(current[section]?.[day] || []), newPeriod] } }));
    }

    setSubject("");

  };

  const deletePeriod = (index) => {

    if (editingWeekKey) {
      setTimetableWeeks((current) => {
        const existingWeek = current?.[editingWeekKey] || {
          A: Object.fromEntries(Object.keys(DEFAULT_TIMETABLE.A).map((d) => [d, timetable?.A?.[d] || []])),
          B: Object.fromEntries(Object.keys(DEFAULT_TIMETABLE.B).map((d) => [d, timetable?.B?.[d] || []])),
        };
        const dayItems = existingWeek?.[section]?.[day] || timetable?.[section]?.[day] || [];
        return { ...current, [editingWeekKey]: { ...existingWeek, [section]: { ...(existingWeek?.[section] || {}), [day]: dayItems.filter((_, itemIndex) => itemIndex !== index) } } };
      });
    } else {
      setTimetable((current) => ({ ...current, [section]: { ...current[section], [day]: (current?.[section]?.[day] || []).filter((_, itemIndex) => itemIndex !== index) } }));
    }

  };

  return (

    <>

      <div className="aura-host-schedule-heading"><p className="eyebrow">TIMETABLE MANAGEMENT</p><span className="aura-host-schedule-tag">SCHEDULE EDITOR</span></div>

      <h1>Classes</h1>

      <p className="muted">

        Add or remove classes and breaks for each section.

      </p>

      <div className="host-panel aura-host-schedule-panel">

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

            <select value={subject} onChange={(event) => {
              setSubject(event.target.value);
              if (event.target.value === "Break") setType("Break");
              else if (event.target.value === "Holiday") setType("Holiday");
              else if (type === "Break" || type === "Holiday") setType("Class");
            }}>
              <option value="">Choose a subject</option>
              {subjectOptions.map((item) => <option key={item} value={item}>{item}</option>)}
              <option value="Break">Break</option>
              <option value="Holiday">Holiday</option>
            </select>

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

      <div className="host-panel aura-host-schedule-periods">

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

      <section className="host-panel host-week-copy aura-host-schedule-copy">
        <div className="panel-heading">
          <span className="eyebrow">WEEKLY TIMETABLE</span>
          <h2>Same as last week</h2>
          <p className="muted">Copy the complete Monday–Sunday timetable to another week. Then choose the target week below; timetable edits will apply only to that week.</p>
        </div>
        <div className="host-week-copy-grid">
          <label>Previous week (any date)<input type="date" value={sourceWeek} onChange={(e) => setSourceWeek(e.target.value)} /></label>
          <label>Week to update (any date)<input type="date" value={targetWeek} onChange={(e) => setTargetWeek(e.target.value)} /></label>
        </div>
        <button className="primary-btn" type="button" onClick={copyPreviousWeek}> <CalendarDays size={17}/> Copy full previous week </button>
        {copyMessage && <p className="host-copy-message" role="status">{copyMessage}</p>}
        {editingWeekKey && <p className="host-copy-message">Week-specific editing is active for week starting {editingWeekKey}. Clear the target date to edit the recurring timetable.</p>}
      </section>

    </>

  );

}

/* =========================================================

   HOST STUDENTS

\\========================================================= */

function HostStudents({
  students,
  setStudents,
  attendance = {},
}) {

  const [search, setSearch] = useState("");
  const [pendingDelete, setPendingDelete] = useState(null);
  const [deleteError, setDeleteError] = useState("");
  const [deleting, setDeleting] = useState(false);

  const filtered = students.filter((student) =>

    `${student.roll} ${student.name} ${student.email}`

      .toLowerCase()

      .includes(search.toLowerCase())

  );

  const deleteStudent = async () => {
    if (!pendingDelete) return;
    setDeleting(true);
    setDeleteError("");
    try {
      const { data, error } = await supabase.functions.invoke("delete-student-account", { body: { userId: pendingDelete.id } });
      if (error) throw error;
      if (!data?.success) throw new Error(data?.error || "The server did not confirm account deletion.");
      setStudents((current) => current.filter((student) => student.id !== pendingDelete.id));
      setPendingDelete(null);
    } catch (error) {
      setDeleteError(error?.message || "Unable to delete this login account. Deploy the secure Supabase function first.");
    } finally { setDeleting(false); }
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

          filtered.map((student) => {
            const records = attendance?.[student.roll] || {};
            const present = Object.values(records).filter((value) => value === "present").length;
            const absent = Object.values(records).filter((value) => value === "absent").length;
            const total = present + absent;
            const percent = total ? Math.round((present / total) * 100) : 0;
            return (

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
                <div className="host-student-attendance-summary">
                  <strong>{percent}%</strong>
                  <span>Overall attendance</span>
                  <small>{present} present · {absent} absent</small>
                </div>

              </div>

              <button

                type="button"

                onClick={() => { setPendingDelete(student); setDeleteError(""); }}

                aria-label={`Delete ${student.roll}`}

              >

                <X size={17} />

              </button>

            </div>

          ); })

        )}

      </div>
      {pendingDelete && <div className="aura-confirm-overlay" role="presentation"><section className="aura-confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-student-title"><div className="aura-confirm-icon"><Trash2 size={23}/></div><span className="eyebrow">ACCOUNT REMOVAL</span><h2 id="delete-student-title">Delete student login?</h2><p>This permanently removes <strong>{pendingDelete.name}</strong> ({pendingDelete.roll}) from Supabase Authentication and deletes their student profile. This cannot be undone.</p>{deleteError && <div className="aura-confirm-error">{deleteError}</div>}<div className="aura-confirm-actions"><button type="button" className="secondary-btn" onClick={() => setPendingDelete(null)} disabled={deleting}>Cancel</button><button type="button" className="danger-btn" onClick={deleteStudent} disabled={deleting}>{deleting ? "Deleting…" : "Delete login account"}</button></div></section></div>}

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
