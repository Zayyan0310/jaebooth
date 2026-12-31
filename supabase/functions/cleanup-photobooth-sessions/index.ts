import { createClient } from "@supabase/supabase-js";

const BUCKET_NAME = "photobooth-photos";

function jsonResponse(
  body: Record<string, unknown>,
  status: number,
): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json",
    },
  });
}

function safeCompare(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const aBytes = encoder.encode(a);
  const bBytes = encoder.encode(b);

  if (aBytes.length !== bBytes.length) {
    return false;
  }

  let difference = 0;

  for (let i = 0; i < aBytes.length; i++) {
    difference |= aBytes[i] ^ bBytes[i];
  }

  return difference === 0;
}

Deno.serve(async (req: Request) => {
  try {
    if (req.method !== "POST") {
      return jsonResponse(
        { error: "Method not allowed" },
        405,
      );
    }

    const cronSecret = Deno.env.get("CRON_SECRET");
    const requestSecret = req.headers.get("x-cron-secret") ?? "";

    if (!cronSecret || !safeCompare(requestSecret, cronSecret)) {
      return jsonResponse(
        { error: "Unauthorized" },
        401,
      );
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");

    let secretKey: string | undefined;

    try {
      const secretKeysRaw = Deno.env.get("SUPABASE_SECRET_KEYS");

      if (secretKeysRaw) {
        const secretKeys = JSON.parse(secretKeysRaw) as Record<
          string,
          string
        >;

        secretKey = secretKeys.default;
      }
    } catch (error) {
      console.error("Failed to read Supabase secret keys:", error);
    }

    const serviceKey = secretKey ?? Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !serviceKey) {
      console.error("Missing Supabase server configuration");

      return jsonResponse(
        { error: "Server configuration missing" },
        500,
      );
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const cleanupNow = new Date().toISOString();

    let cleanedSessions = 0;
    let deletedObjects = 0;
    const errors: string[] = [];

    // 1. Tandai sesi terbengkalai secara atomik melalui SQL.
    const { data: expiredCount, error: expireError } = await admin.rpc(
      "expire_abandoned_photobooth_sessions",
    );

    if (expireError) {
      console.error(
        "Abandoned session expiry failed:",
        expireError.message,
      );

      return jsonResponse(
        { error: "Could not expire abandoned sessions" },
        500,
      );
    }

    const markedAbandoned = expiredCount ?? 0;

    // 2. Ambil hanya sesi yang sudah melewati jadwal cleanup.
    const { data: cleanupSessions, error: cleanupQueryError } = await admin
      .from("photobooth_sessions")
      .select("id, final_storage_path")
      .in("status", ["completed", "expired"])
      .not("cleanup_after", "is", null)
      .lte("cleanup_after", cleanupNow);

    if (cleanupQueryError) {
      console.error(
        "Cleanup session query failed:",
        cleanupQueryError.message,
      );

      return jsonResponse(
        { error: "Could not retrieve cleanup sessions" },
        500,
      );
    }

    // 4. Hapus foto dari Storage dan metadata.
    for (const session of cleanupSessions ?? []) {
      try {
        const { data: photos, error: photosError } = await admin
          .from("photobooth_photos")
          .select("id, storage_path")
          .eq("session_id", session.id);

        if (photosError) {
          throw new Error("Could not retrieve source photos");
        }

        const photoIds = (photos ?? []).map((photo) => photo.id);

        let editedPaths: string[] = [];

        if (photoIds.length > 0) {
          const { data: edits, error: editsError } = await admin
            .from("photobooth_photo_edits")
            .select("edited_storage_path")
            .in("photo_id", photoIds);

          if (editsError) {
            throw new Error("Could not retrieve edited photos");
          }

          editedPaths = (edits ?? [])
            .map((edit) => edit.edited_storage_path)
            .filter((path): path is string => Boolean(path));
        }

        const storagePaths = [
          ...(photos ?? [])
            .map((photo) => photo.storage_path)
            .filter((path): path is string => Boolean(path)),
          ...editedPaths,
          session.final_storage_path,
        ].filter((path): path is string => Boolean(path));

        const uniquePaths = [...new Set(storagePaths)];

        // Jangan hapus metadata jika penghapusan Storage gagal.
        if (uniquePaths.length > 0) {
          const { error: storageError } = await admin.storage
            .from(BUCKET_NAME)
            .remove(uniquePaths);

          if (storageError) {
            throw new Error(
              `Storage deletion failed: ${storageError.message}`,
            );
          }
        }

        // 5. Bersihkan metadata setelah Storage berhasil.
        if (photoIds.length > 0) {
          const { error: deleteEditsError } = await admin
            .from("photobooth_photo_edits")
            .delete()
            .in("photo_id", photoIds);

          if (deleteEditsError) {
            throw new Error("Could not delete photo edit metadata");
          }

          const { error: deletePhotosError } = await admin
            .from("photobooth_photos")
            .delete()
            .eq("session_id", session.id);

          if (deletePhotosError) {
            throw new Error("Could not delete photo metadata");
          }
        }

        const { error: clearFinalError } = await admin
          .from("photobooth_sessions")
          .update({
            final_storage_path: null,
            final_created_at: null,
            cleanup_after: null,
          })
          .eq("id", session.id)
          .in("status", ["completed", "expired"]);

        if (clearFinalError) {
          throw new Error("Could not clear final photo metadata");
        }

        cleanedSessions++;
        deletedObjects += uniquePaths.length;
      } catch (error) {
        console.error("Session cleanup failed:", {
          sessionId: session.id,
          message: error instanceof Error ? error.message : String(error),
        });

        errors.push(`Cleanup failed: ${session.id}`);
      }
    }

    console.log("Photobooth cleanup finished", {
      markedAbandoned,
      cleanedSessions,
      deletedObjects,
      errorCount: errors.length,
    });

    return jsonResponse(
      {
        success: errors.length === 0,
        marked_abandoned: markedAbandoned,
        cleaned_sessions: cleanedSessions,
        deleted_objects: deletedObjects,
        errors,
      },
      200,
    );
  } catch (error) {
    console.error("Unexpected cleanup error:", {
      message: error instanceof Error ? error.message : String(error),
    });

    return jsonResponse(
      { error: "Internal server error" },
      500,
    );
  }
});
