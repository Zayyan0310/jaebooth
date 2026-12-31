import { createClient } from "@supabase/supabase-js";

const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const BEARER_REGEX = /^Bearer\s+(.+)$/i;

function resolveCorsOrigin(
  req: Request,
  supabaseUrl: string,
): string | null {
  const isLocalEnv = !Deno.env.get("DENO_DEPLOYMENT_ID") &&
    isLocalSupabaseUrl(supabaseUrl);

  const configuredOrigin = Deno.env.get("ALLOWED_ORIGIN")?.trim();

  if (configuredOrigin) {
    if (
      configuredOrigin === "*" ||
      !/^https?:\/\/[^/\s]+$/i.test(configuredOrigin)
    ) {
      return null;
    }

    return configuredOrigin.replace(/\/+$/, "");
  }

  if (!isLocalEnv) {
    return null;
  }

  const requestOrigin = req.headers.get("origin")?.trim();

  if (
    requestOrigin &&
    /^https?:\/\/[^/\s]+$/i.test(requestOrigin) &&
    isLocalHostname(requestOrigin)
  ) {
    return requestOrigin.replace(/\/+$/, "");
  }

  return "http://localhost:5173";
}

function buildCorsHeaders(
  allowedOrigin: string,
): Record<string, string> {
  return {
    "Access-Control-Allow-Origin": allowedOrigin,
    "Access-Control-Allow-Headers":
      "authorization, x-client-info, apikey, content-type",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
}

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
  corsHeaders: Record<string, string>,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function isLocalSupabaseUrl(supabaseUrl: string): boolean {
  try {
    const parsed = new URL(supabaseUrl);

    return (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "kong" ||
      parsed.hostname === "host.docker.internal"
    );
  } catch {
    return false;
  }
}

function isLocalHostname(urlValue: string): boolean {
  try {
    const parsed = new URL(urlValue);

    return (
      parsed.hostname === "localhost" ||
      parsed.hostname === "127.0.0.1" ||
      parsed.hostname === "::1"
    );
  } catch {
    return false;
  }
}

function resolveAppUrl(supabaseUrl: string): string | null {
  const isLocalEnv = !Deno.env.get("DENO_DEPLOYMENT_ID") &&
    isLocalSupabaseUrl(supabaseUrl);

  const envUrl = Deno.env.get("APP_URL")?.trim();

  if (envUrl) {
    if (!/^https?:\/\/[^/\s]+/i.test(envUrl)) {
      return null;
    }

    return envUrl.replace(/\/+$/, "");
  }

  return isLocalEnv ? "http://localhost:5173" : null;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(input),
  );

  return toHex(new Uint8Array(digest));
}

Deno.serve(async (req: Request) => {
  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceKey) {
      console.error("Missing Supabase server configuration");

      return jsonResponse(
        { error: "Server configuration missing" },
        500,
        {},
      );
    }

    const allowedOrigin = resolveCorsOrigin(req, supabaseUrl);

    if (!allowedOrigin) {
      console.error("Invalid ALLOWED_ORIGIN configuration");

      return jsonResponse(
        {
          error: "Server configuration error: valid ALLOWED_ORIGIN is required",
        },
        500,
        {},
      );
    }

    const corsHeaders = buildCorsHeaders(allowedOrigin);

    if (req.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders,
      });
    }

    if (req.method !== "POST") {
      return jsonResponse(
        { error: "Method not allowed" },
        405,
        corsHeaders,
      );
    }

    const appUrl = resolveAppUrl(supabaseUrl);

    if (!appUrl) {
      console.error("Invalid APP_URL configuration");

      return jsonResponse(
        { error: "Server configuration error: valid APP_URL is required" },
        500,
        corsHeaders,
      );
    }

    const authHeader = req.headers.get("Authorization") ?? "";
    const bearerMatch = authHeader.match(BEARER_REGEX);
    const jwt = bearerMatch?.[1]?.trim();

    if (!jwt) {
      console.error("Missing or invalid Bearer authorization header");

      return jsonResponse(
        { error: "Unauthorized" },
        401,
        corsHeaders,
      );
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // 1. Verifikasi identitas pengguna.
    console.log("Starting user verification");

    const { data: userData, error: userError } = await admin.auth.getUser(jwt);

    if (userError) {
      console.error("Supabase Auth verification error:", {
        message: userError.message,
        status: userError.status,
        name: userError.name,
      });

      return jsonResponse(
        { error: "Invalid user" },
        401,
        corsHeaders,
      );
    }

    if (!userData.user) {
      console.error("Auth verification returned no user");

      return jsonResponse(
        { error: "Invalid user" },
        401,
        corsHeaders,
      );
    }

    console.log("User verification successful", {
      userId: userData.user.id,
    });

    // 2. Validasi JSON body.
    let payload: unknown;

    try {
      payload = await req.json();
    } catch {
      return jsonResponse(
        { error: "Invalid JSON body" },
        400,
        corsHeaders,
      );
    }

    if (
      !payload ||
      typeof payload !== "object" ||
      Array.isArray(payload) ||
      typeof (payload as Record<string, unknown>).session_id !== "string"
    ) {
      return jsonResponse(
        { error: "session_id is required" },
        400,
        corsHeaders,
      );
    }

    const sessionId = (
      payload as { session_id: string }
    ).session_id.trim();

    if (!UUID_REGEX.test(sessionId)) {
      return jsonResponse(
        { error: "session_id must be a valid UUID" },
        400,
        corsHeaders,
      );
    }

    // 3. Ambil sesi dan verifikasi kepemilikan.
    console.log("Checking session", { sessionId });

    const {
      data: session,
      error: sessionError,
    } = await admin
      .from("photobooth_sessions")
      .select(`
        id,
        created_by,
        status,
        expires_at,
        completed_at,
        template_id,
        configuration_completed_at
      `)
      .eq("id", sessionId)
      .maybeSingle();

    if (sessionError) {
      console.error("Session query failed:", {
        message: sessionError.message,
        code: sessionError.code,
        details: sessionError.details,
        hint: sessionError.hint,
      });

      return jsonResponse(
        { error: "Could not verify session" },
        500,
        corsHeaders,
      );
    }

    if (!session) {
      console.error("Session not found", { sessionId });

      return jsonResponse(
        { error: "Session not found" },
        404,
        corsHeaders,
      );
    }

    if (session.created_by !== userData.user.id) {
      console.error("Session ownership mismatch", {
        sessionId,
        userId: userData.user.id,
      });

      return jsonResponse(
        { error: "Forbidden" },
        403,
        corsHeaders,
      );
    }

    // 4. Verifikasi status dan masa berlaku sesi.
    if (
      session.status !== "waiting" ||
      session.completed_at !== null ||
      new Date(session.expires_at).getTime() <= Date.now()
    ) {
      console.error("Session is unavailable", {
        sessionId,
        status: session.status,
        completed: session.completed_at !== null,
        expired: new Date(session.expires_at).getTime() <= Date.now(),
      });

      return jsonResponse(
        { error: "Session unavailable" },
        409,
        corsHeaders,
      );
    }

    // 5. Pastikan konfigurasi room sudah selesai.
    if (
      !session.template_id ||
      !session.configuration_completed_at
    ) {
      console.error("Session configuration is incomplete", {
        sessionId,
        hasTemplate: Boolean(session.template_id),
        configurationCompleted: Boolean(session.configuration_completed_at),
      });

      return jsonResponse(
        {
          error:
            "Room configuration must be completed before inviting Person B",
          code: "CONFIGURATION_INCOMPLETE",
        },
        409,
        corsHeaders,
      );
    }

    // 6. Periksa peserta A dan slot peserta B.
    console.log("Checking session participants", { sessionId });

    const {
      data: participants,
      error: participantsError,
    } = await admin
      .from("photobooth_participants")
      .select("id, user_id, participant_role")
      .eq("session_id", sessionId);

    if (participantsError) {
      console.error("Participants query failed:", {
        message: participantsError.message,
        code: participantsError.code,
        details: participantsError.details,
        hint: participantsError.hint,
      });

      return jsonResponse(
        { error: "Could not verify participants" },
        500,
        corsHeaders,
      );
    }

    const isPersonA = participants?.some(
      (participant) =>
        participant.user_id === userData.user.id &&
        participant.participant_role === "A",
    );

    if (!isPersonA) {
      console.error("Person A participant not found", {
        sessionId,
        userId: userData.user.id,
      });

      return jsonResponse(
        { error: "Forbidden" },
        403,
        corsHeaders,
      );
    }

    const hasPersonB = participants?.some(
      (participant) => participant.participant_role === "B",
    );

    if (hasPersonB) {
      return jsonResponse(
        { error: "Partner slot already occupied" },
        409,
        corsHeaders,
      );
    }

    // 7. Buat token undangan acak 256-bit.
    const rawBytes = crypto.getRandomValues(
      new Uint8Array(32),
    );

    const rawToken = toHex(rawBytes);
    const tokenHash = await sha256Hex(rawToken);

    // 8. Simpan hash token ke database.
    const { error: insertError } = await admin
      .from("photobooth_invitations")
      .insert({
        session_id: sessionId,
        token_hash: tokenHash,
        created_by: userData.user.id,
        expires_at: session.expires_at,
      });

    if (insertError) {
      console.error("Invitation insert failed:", {
        message: insertError.message,
        code: insertError.code,
        details: insertError.details,
        hint: insertError.hint,
      });

      return jsonResponse(
        { error: "Could not create invitation" },
        500,
        corsHeaders,
      );
    }

    console.log("Invitation created successfully", {
      sessionId,
    });

    return jsonResponse(
      {
        invitation_url: `${appUrl}/invite/${rawToken}`,
        expires_at: session.expires_at,
      },
      200,
      corsHeaders,
    );
  } catch (error) {
    console.error("Unexpected create-invitation error:", {
      message: error instanceof Error ? error.message : String(error),
      name: error instanceof Error ? error.name : "UnknownError",
    });

    return jsonResponse(
      { error: "Internal server error" },
      500,
      {},
    );
  }
});
