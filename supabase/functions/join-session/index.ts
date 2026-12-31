import { createClient } from "@supabase/supabase-js";

const TOKEN_HEX_REGEX = /^[0-9a-f]{64}$/i;
const BEARER_REGEX = /^Bearer\s+(.+)$/i;
const MAX_DISPLAY_NAME_LENGTH = 100;

interface JoinRpcResult {
  ok?: boolean;
  success?: boolean;
  code?: string;
  message?: string;
  session_id?: string;
  participant_id?: string;
  participant_role?: string;
  display_name?: string;
  status?: string;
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

    // Gunakan origin yang dikonfigurasi secara eksplisit.
    // Ini juga mengizinkan localhost untuk pengujian lokal.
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

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");
}

async function sha256Hex(input: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(input),
  );

  return toHex(new Uint8Array(digest));
}

function mapRpcErrorStatus(code?: string): number {
  switch (code) {
    case "UNAUTHORIZED":
      return 401;

    case "INVALID_TOKEN_FORMAT":
    case "INVALID_DISPLAY_NAME":
      return 400;

    case "SELF_JOIN_FORBIDDEN":
      return 403;

    case "INVITATION_NOT_FOUND":
    case "SESSION_NOT_FOUND":
      return 404;

    case "INVITATION_REVOKED":
    case "INVITATION_USED":
    case "INVITATION_EXPIRED":
      return 410;

    case "SESSION_UNAVAILABLE":
    case "ALREADY_PARTICIPANT":
    case "PARTNER_SLOT_OCCUPIED":
      return 409;

    default:
      return 400;
  }
}

Deno.serve(async (req: Request) => {
  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const anonKey = Deno.env.get("SUPABASE_ANON_KEY");

  if (!supabaseUrl || !anonKey) {
    return jsonResponse(
      { error: "Server configuration missing" },
      500,
      {},
    );
  }

  const allowedOrigin = resolveCorsOrigin(req, supabaseUrl);

  if (!allowedOrigin) {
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

  // 1. Validate Authorization header.
  const authHeader = req.headers.get("Authorization") ?? "";
  const bearerMatch = authHeader.match(BEARER_REGEX);
  const jwt = bearerMatch?.[1]?.trim();

  if (!jwt) {
    return jsonResponse(
      { error: "Unauthorized" },
      401,
      corsHeaders,
    );
  }

  // 2. Create user-scoped Supabase client.
  // Authorization header preserves auth.uid() inside PostgreSQL RPC.
  const userClient = createClient(
    supabaseUrl,
    anonKey,
    {
      global: {
        headers: {
          Authorization: `Bearer ${jwt}`,
        },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    },
  );

  // 3. Verify authenticated user.
  const {
    data: userData,
    error: userError,
  } = await userClient.auth.getUser(jwt);

  if (userError || !userData.user) {
    console.error("User verification failed:", userError?.message);

    return jsonResponse(
      { error: "Invalid user" },
      401,
      corsHeaders,
    );
  }

  // 4. Parse request body.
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
    Array.isArray(payload)
  ) {
    return jsonResponse(
      { error: "Invalid request payload" },
      400,
      corsHeaders,
    );
  }

  const {
    invitation_token,
    display_name,
  } = payload as Record<string, unknown>;

  // 5. Validate invitation token.
  if (typeof invitation_token !== "string") {
    return jsonResponse(
      { error: "invitation_token is required" },
      400,
      corsHeaders,
    );
  }

  const rawToken = invitation_token.trim().toLowerCase();

  if (!TOKEN_HEX_REGEX.test(rawToken)) {
    return jsonResponse(
      { error: "Invalid invitation token format" },
      400,
      corsHeaders,
    );
  }

  // 6. Validate display name.
  let cleanDisplayName = "Person B";

  if (display_name !== undefined && display_name !== null) {
    if (typeof display_name !== "string") {
      return jsonResponse(
        { error: "display_name must be a string" },
        400,
        corsHeaders,
      );
    }

    const trimmed = display_name.trim();

    if (trimmed.length > MAX_DISPLAY_NAME_LENGTH) {
      return jsonResponse(
        {
          error:
            `display_name must be ${MAX_DISPLAY_NAME_LENGTH} characters or fewer`,
        },
        400,
        corsHeaders,
      );
    }

    if (trimmed.length > 0) {
      cleanDisplayName = trimmed;
    }
  }

  // 7. Hash raw invitation token.
  const tokenHash = await sha256Hex(rawToken);

  // 8. Join session through transactional PostgreSQL RPC.
  const {
    data: rpcData,
    error: rpcError,
  } = await userClient.rpc(
    "join_photobooth_session",
    {
      p_token_hash: tokenHash,
      p_display_name: cleanDisplayName,
    },
  );

  if (rpcError) {
    console.error("Join session RPC failed:", {
      message: rpcError.message,
      code: rpcError.code,
      details: rpcError.details,
      hint: rpcError.hint,
    });

    return jsonResponse(
      {
        error: "Could not join session",
        code: "JOIN_FAILED",
      },
      500,
      corsHeaders,
    );
  }

  // 9. Validate RPC response.
  const result = rpcData as JoinRpcResult | null;

  if (!result || typeof result !== "object") {
    return jsonResponse(
      {
        error: "Unexpected response from join_photobooth_session",
      },
      500,
      corsHeaders,
    );
  }

  // Support both RPC response conventions.
  const isSuccessful = result.ok === true || result.success === true;

  if (!isSuccessful) {
    return jsonResponse(
      {
        error: result.message ?? "Could not join session",
        code: result.code ?? "JOIN_FAILED",
      },
      mapRpcErrorStatus(result.code),
      corsHeaders,
    );
  }

  if (
    !result.session_id ||
    !result.participant_id ||
    !result.participant_role
  ) {
    console.error("Incomplete RPC success response:", result);

    return jsonResponse(
      {
        error: "Incomplete session response",
      },
      500,
      corsHeaders,
    );
  }

  // 10. Return successful join response.
  return jsonResponse(
    {
      success: true,
      session_id: result.session_id,
      participant_id: result.participant_id,
      participant_role: result.participant_role,
      display_name: result.display_name ?? cleanDisplayName,
      status: result.status ?? "in_progress",
    },
    200,
    corsHeaders,
  );
});
