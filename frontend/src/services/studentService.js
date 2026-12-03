
import { supabase } from "../lib/supabase.js";

/* =========================================================
   AURA CAMPUS — STUDENT SERVICE
   Supabase Auth + student_profiles + Email OTP + Google Sheets
   ========================================================= */

const GOOGLE_SHEET_WEBHOOK = import.meta.env.VITE_GOOGLE_SHEET_WEBHOOK || "";
const STUDENTS_TABLE = "student_profiles";

function requireSupabase() {
  if (!supabase) throw new Error("Supabase is not configured. Check your environment variables.");
}

function normalizeEmail(email) {
  return String(email || "").trim().toLowerCase();
}

export function normalizeRollNumber(rollNumber) {
  return String(rollNumber || "").trim().toUpperCase();
}

function validateRollNumber(rollNumber) {
  const roll = normalizeRollNumber(rollNumber);
  if (!/^24AFAID(?:00[1-9]|0[1-9]\d|1(?:0\d|1[0-4]))$/.test(roll)) {
    throw new Error("Enter a valid roll number from 24AFAID001 to 24AFAID114.");
  }
  return roll;
}

function validateEmail(email) {
  const normalized = normalizeEmail(email);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized)) {
    throw new Error("Enter a valid email address.");
  }
  return normalized;
}

export function getSectionFromRoll(rollNumber) {
  const match = normalizeRollNumber(rollNumber).match(/(\d+)$/);
  if (!match) return "A";
  const number = Number(match[1]);
  return number >= 59 && number <= 114 ? "B" : "A";
}

export function validateStudentData(data = {}) {
  const errors = {};

  if (!String(data.name || data.full_name || "").trim()) {
    errors.name = "Enter your full name.";
  }

  try {
    validateRollNumber(data.roll || data.roll_number);
  } catch (error) {
    errors.roll = error.message;
  }

  try {
    validateEmail(data.email);
  } catch (error) {
    errors.email = error.message;
  }

  return errors;
}

export async function getCurrentUser() {
  requireSupabase();
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data?.user || null;
}

export async function getCurrentSession() {
  requireSupabase();
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data?.session || null;
}

export async function getStudentByRoll(rollNumber) {
  requireSupabase();
  const roll = validateRollNumber(rollNumber);

  const { data, error } = await supabase
    .from(STUDENTS_TABLE)
    .select("*")
    .eq("roll_number", roll)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function getStudentByUserId(userId) {
  requireSupabase();
  if (!userId) return null;

  const { data, error } = await supabase
    .from(STUDENTS_TABLE)
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data;
}

export async function getAllStudents() {
  requireSupabase();

  const { data, error } = await supabase
    .from(STUDENTS_TABLE)
    .select("*")
    .order("roll_number", { ascending: true });

  if (error) throw error;
  return Array.isArray(data) ? data : [];
}

async function requestGoogleSheets(payload) {
  if (!GOOGLE_SHEET_WEBHOOK) {
    throw new Error(
      "Email OTP service is not configured. Add VITE_GOOGLE_SHEET_WEBHOOK to frontend/.env."
    );
  }

  let response;

  try {
    response = await fetch(GOOGLE_SHEET_WEBHOOK, {
      method: "POST",
      headers: { "Content-Type": "text/plain;charset=UTF-8" },
      body: JSON.stringify(payload),
    });
  } catch {
    throw new Error(
      "Could not connect to the email service. Check your internet connection and Apps Script deployment."
    );
  }

  let result;

  try {
    result = await response.json();
  } catch {
    result = null;
  }

  if (!response.ok) {
    throw new Error(`Email service request failed with HTTP ${response.status}.`);
  }

  if (result?.success === false) {
    throw new Error(result.message || "The email service returned an error.");
  }

  return result;
}

function validateOtpIdentity(email, rollNumber) {
  return {
    email: validateEmail(email),
    rollNumber: validateRollNumber(rollNumber),
  };
}

/* =========================================================
   REGISTRATION EMAIL OTP
   ========================================================= */

export async function sendStudentOtp(email, rollNumber) {
  const identity = validateOtpIdentity(email, rollNumber);

  const result = await requestGoogleSheets({
    action: "sendOtp",
    ...identity,
  });

  if (!result?.success) {
    throw new Error(result?.message || "Unable to send OTP. Please try again.");
  }

  return result;
}

export async function verifyStudentOtp(email, rollNumber, otp) {
  const identity = validateOtpIdentity(email, rollNumber);
  const code = String(otp || "").trim();

  if (!/^\d{6}$/.test(code)) {
    throw new Error("Enter the valid six-digit OTP.");
  }

  const result = await requestGoogleSheets({
    action: "verifyOtp",
    ...identity,
    otp: code,
  });

  if (!result?.verified) {
    throw new Error(result?.message || "Incorrect or expired OTP. Please try again.");
  }

  return result;
}

/* =========================================================
   PASSWORD RECOVERY
   Uses the EXISTING Google Apps Script webhook.
   ========================================================= */

export async function validateRecoveryIdentity(rollNumber, email) {
  requireSupabase();

  const roll = validateRollNumber(rollNumber);
  const normalizedEmail = validateEmail(email);

  const student = await getStudentByRoll(roll);

  if (!student) {
    throw new Error("This roll number is not registered with AURA.");
  }

  if (normalizeEmail(student.email) !== normalizedEmail) {
    throw new Error(
      "This email address does not match the registered email for this roll number."
    );
  }

  if (!student.user_id) {
    throw new Error(
      "This student profile is not linked to a login account. Please contact the Host."
    );
  }

  return {
    rollNumber: roll,
    email: normalizedEmail,
  };
}

export async function sendPasswordRecoveryOtp(rollNumber, email) {
  const identity = await validateRecoveryIdentity(rollNumber, email);

  const result = await requestGoogleSheets({
    action: "sendRecoveryOtp",
    ...identity,
  });

  if (!result?.success) {
    throw new Error(result?.message || "Unable to send recovery OTP.");
  }

  return result;
}

export async function verifyPasswordRecoveryOtp(rollNumber, email, otp) {
  const identity = await validateRecoveryIdentity(rollNumber, email);
  const code = String(otp || "").trim();

  if (!/^\d{6}$/.test(code)) {
    throw new Error("Enter the six-digit verification code.");
  }

  const result = await requestGoogleSheets({
    action: "verifyRecoveryOtp",
    ...identity,
    otp: code,
  });

  if (!result?.verified || !result?.recoveryToken) {
    throw new Error(result?.message || "Incorrect or expired verification code.");
  }

  return result;
}

export async function updateRecoveredStudentPassword(
  rollNumber,
  email,
  recoveryToken,
  newPassword
) {
  const identity = await validateRecoveryIdentity(rollNumber, email);

  if (!recoveryToken) {
    throw new Error("Verify your email OTP before changing the password.");
  }

  if (String(newPassword || "").length < 6) {
    throw new Error("Password must contain at least six characters.");
  }

  const result = await requestGoogleSheets({
    action: "completePasswordRecovery",
    ...identity,
    recoveryToken,
    newPassword: String(newPassword),
  });

  if (!result?.success) {
    throw new Error(result?.message || "Could not update the password.");
  }

  return result;
}

/* =========================================================
   STUDENT PROFILE MANAGEMENT
   ========================================================= */

export async function createStudentProfile({
  userId,
  name,
  full_name,
  roll,
  roll_number,
  email,
  section,
}) {
  requireSupabase();

  const normalizedRoll = validateRollNumber(roll || roll_number);
  const normalizedEmail = validateEmail(email);
  const normalizedName = String(name || full_name || "").trim();

  if (!normalizedName) {
    throw new Error("Enter your full name.");
  }

  const payload = {
    user_id: userId || null,
    roll_number: normalizedRoll,
    full_name: normalizedName,
    email: normalizedEmail,
    section: section || getSectionFromRoll(normalizedRoll),
  };

  const { data, error } = await supabase
    .from(STUDENTS_TABLE)
    .insert(payload)
    .select()
    .single();

  if (error) throw error;

  try {
    await syncStudentToGoogleSheet({ action: "register", ...data });
  } catch (syncError) {
    console.warn(
      "[AURA] Student profile saved, but Google Sheets sync failed:",
      syncError.message
    );
  }

  return data;
}

export async function updateStudentProfile(studentId, updates = {}) {
  requireSupabase();

  if (!studentId) throw new Error("Student ID is required.");

  const payload = { ...updates };

  delete payload.password;
  delete payload.otp;
  delete payload.access_token;
  delete payload.refresh_token;
  delete payload.role;

  if (payload.roll || payload.roll_number) {
    payload.roll_number = validateRollNumber(payload.roll || payload.roll_number);
    delete payload.roll;
  }

  if (payload.email) {
    payload.email = validateEmail(payload.email);
  }

  if (payload.name !== undefined) {
    payload.full_name = String(payload.name || "").trim();
    delete payload.name;

    if (!payload.full_name) {
      throw new Error("Student name cannot be empty.");
    }
  }

  if (payload.full_name !== undefined) {
    payload.full_name = String(payload.full_name || "").trim();

    if (!payload.full_name) {
      throw new Error("Student name cannot be empty.");
    }
  }

  const { data, error } = await supabase
    .from(STUDENTS_TABLE)
    .update(payload)
    .eq("id", studentId)
    .select()
    .single();

  if (error) throw error;

  try {
    await syncStudentToGoogleSheet({ action: "update", ...data });
  } catch (syncError) {
    console.warn(
      "[AURA] Profile updated, but Google Sheets sync failed:",
      syncError.message
    );
  }

  return data;
}

export async function deleteStudentProfile(studentId) {
  requireSupabase();

  if (!studentId) throw new Error("Student ID is required.");

  const { data: student, error: lookupError } = await supabase
    .from(STUDENTS_TABLE)
    .select("*")
    .eq("id", studentId)
    .maybeSingle();

  if (lookupError) throw lookupError;

  const { error } = await supabase
    .from(STUDENTS_TABLE)
    .delete()
    .eq("id", studentId);

  if (error) throw error;

  if (student) {
    try {
      await syncStudentToGoogleSheet({ action: "delete", ...student });
    } catch (syncError) {
      console.warn(
        "[AURA] Student deleted, but Google Sheets sync failed:",
        syncError.message
      );
    }
  }

  return true;
}

/* =========================================================
   AUTHENTICATION
   ========================================================= */

export async function registerWithEmail({
  name,
  full_name,
  roll,
  roll_number,
  email,
  password,
  section,
}) {
  requireSupabase();

  const normalizedName = String(name || full_name || "").trim();
  const normalizedRoll = validateRollNumber(roll || roll_number);
  const normalizedEmail = validateEmail(email);

  if (!normalizedName) throw new Error("Enter your full name.");

  if (!password || String(password).length < 6) {
    throw new Error("Password must contain at least six characters.");
  }

  const existing = await getStudentByRoll(normalizedRoll);

  if (existing) {
    throw new Error("This roll number is already registered.");
  }

  const { data, error } = await supabase.auth.signUp({
    email: normalizedEmail,
    password,
    options: {
      data: {
        full_name: normalizedName,
        name: normalizedName,
        roll_number: normalizedRoll,
        section: section || getSectionFromRoll(normalizedRoll),
        role: "student",
      },
    },
  });

  if (error) throw error;

  if (!data?.user) {
    throw new Error("Supabase did not return a user account.");
  }

  if (!data.session) {
    return {
      user: data.user,
      session: null,
      profile: null,
      needsEmailConfirmation: true,
      message:
        "Account created. Complete Supabase email confirmation before signing in.",
    };
  }

  const profile = await createStudentProfile({
    userId: data.user.id,
    name: normalizedName,
    roll: normalizedRoll,
    email: normalizedEmail,
    section: section || getSectionFromRoll(normalizedRoll),
  });

  return {
    user: data.user,
    session: data.session,
    profile,
    needsEmailConfirmation: false,
  };
}

export async function loginWithEmail(email, password) {
  requireSupabase();

  const normalizedEmail = validateEmail(email);

  if (!password) throw new Error("Enter your password.");

  const { data, error } = await supabase.auth.signInWithPassword({
    email: normalizedEmail,
    password,
  });

  if (error) throw error;

  const user = data?.user || null;
  const profile = user?.id ? await getStudentByUserId(user.id) : null;

  return {
    user,
    session: data?.session || null,
    profile,
  };
}

export async function loginWithGoogle() {
  requireSupabase();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo: `${window.location.origin}/`,
      queryParams: {
        access_type: "offline",
        prompt: "select_account",
      },
    },
  });

  if (error) throw error;
  return data;
}

export async function logoutFromSupabase() {
  if (!supabase) return;

  const { error } = await supabase.auth.signOut();
  if (error) throw error;
}

/* =========================================================
   GOOGLE SHEETS SYNC
   ========================================================= */

export async function syncStudentToGoogleSheet(student = {}) {
  if (!GOOGLE_SHEET_WEBHOOK) return { skipped: true };

  const safeStudent = {
    action: student.action || "sync",
    id: student.id || "",
    user_id: student.user_id || "",
    name: String(student.full_name || student.name || "").trim(),
    roll: normalizeRollNumber(student.roll_number || student.roll || ""),
    email: normalizeEmail(student.email || ""),
    section: student.section || "",
    role: "student",
  };

  return requestGoogleSheets(safeStudent);
}

export function buildStudentSession(user, profile) {
  return {
    role: "student",
    userId: user?.id || null,
    authId: user?.id || null,
    email: user?.email || profile?.email || "",
    name:
      profile?.full_name ||
      profile?.name ||
      user?.user_metadata?.full_name ||
      user?.user_metadata?.name ||
      "",
    roll:
      profile?.roll_number ||
      profile?.roll ||
      user?.user_metadata?.roll_number ||
      user?.user_metadata?.roll ||
      "",
    section: profile?.section || user?.user_metadata?.section || "A",
  };
}
