
import { createClient } from "npm:@supabase/supabase-js@2";

// CORS configuration
// Restrict this to your actual frontend origin before production.
const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

// Standard JSON response
function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

// Supabase Edge Function
Deno.serve(async (req: Request) => {
  // Handle browser preflight requests
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  // Only POST requests are allowed
  if (req.method !== "POST") {
    return jsonResponse(
      { error: "Method not allowed" },
      405
    );
  }

  try {
    // Get Supabase environment variables
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceRoleKey = Deno.env.get(
      "SUPABASE_SERVICE_ROLE_KEY"
    );

    if (!supabaseUrl || !anonKey || !serviceRoleKey) {
      console.error(
        "Student login: Missing Supabase environment configuration."
      );

      return jsonResponse(
        { error: "Server configuration error" },
        500
      );
    }

    // Read request body
    const body = await req.json();

    const normalizedRoll = String(
      body?.rollNumber ?? ""
    )
      .trim()
      .toUpperCase();

    const password = body?.password;

    // Validate roll number: 24AFAID001 to 24AFAID114
    const rollNumber = Number(normalizedRoll.slice(-3));

    const validRoll =
      /^24AFAID\d{3}$/.test(normalizedRoll) &&
      rollNumber >= 1 &&
      rollNumber <= 114;

    if (
      !validRoll ||
      typeof password !== "string" ||
      password.length === 0
    ) {
      return jsonResponse(
        { error: "Invalid roll number or password" },
        400
      );
    }

    // Admin client:
    // Used only on the server to read the student profile.
    const adminClient = createClient(
      supabaseUrl,
      serviceRoleKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Authentication client:
    // Verifies the student's actual Supabase password.
    const authClient = createClient(
      supabaseUrl,
      anonKey,
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Find student using roll number
    const {
      data: profile,
      error: profileError,
    } = await adminClient
      .from("student_profiles")
      .select(
        "user_id, roll_number, full_name, email, section"
      )
      .eq("roll_number", normalizedRoll)
      .maybeSingle();

    // Safe diagnostic log
    console.log("Student profile lookup:", {
      rollNumber: normalizedRoll,
      found: Boolean(profile),
      error: profileError?.message ?? null,
    });

    if (profileError) {
      console.error(
        "Student profile database error:",
        profileError.message
      );

      return jsonResponse(
        { error: "Unable to verify student account" },
        500
      );
    }

    if (
      !profile ||
      !profile.user_id ||
      !profile.email
    ) {
      return jsonResponse(
        { error: "Invalid roll number or password" },
        401
      );
    }

    // Normalize registered email
    const studentEmail = String(profile.email)
      .trim()
      .toLowerCase();

    // Verify password through Supabase Auth
    const {
      data: authData,
      error: authError,
    } = await authClient.auth.signInWithPassword({
      email: studentEmail,
      password,
    });

    // Never log passwords or authentication tokens
    console.log("Student authentication result:", {
      success: Boolean(authData?.user),
      error: authError?.message ?? null,
      errorCode: authError?.code ?? null,
    });

    // Check profile ID against authenticated user ID
    const userIdMatches =
      Boolean(authData?.user) &&
      authData.user.id === profile.user_id;

    console.log("Student ID comparison:", {
      profileUserId: profile.user_id,
      authUserId: authData?.user?.id ?? null,
      matches: userIdMatches,
    });

    // Reject invalid credentials or mismatched accounts
    if (
      authError ||
      !authData?.user ||
      !authData?.session ||
      !userIdMatches
    ) {
      return jsonResponse(
        { error: "Invalid roll number or password" },
        401
      );
    }

    // Build the student profile
    const studentProfile = {
      user_id: profile.user_id,
      id: profile.user_id,
      roll_number: profile.roll_number,
      roll: profile.roll_number,
      full_name: profile.full_name,
      name: profile.full_name,
      email: profile.email,
      section: profile.section,
    };

    console.log(
      "Student login successful:",
      normalizedRoll
    );

    // Return BOTH profile and student for frontend compatibility
    return jsonResponse({
      success: true,

      session: {
        access_token: authData.session.access_token,
        refresh_token: authData.session.refresh_token,
      },

      profile: studentProfile,
      student: studentProfile,
    });

  } catch (error) {
    console.error(
      "Student login unexpected error:",
      error instanceof Error
        ? error.message
        : "Unknown error"
    );

    return jsonResponse(
      { error: "Unable to complete login" },
      500
    );
  }
});
