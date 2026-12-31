
import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { joinPhotoboothSession } from "../services/sessionService";

export default function InvitePage() {
    const { token } = useParams<{ token: string }>();
    const navigate = useNavigate();

    const [displayName, setDisplayName] = useState("");
    const [isJoining, setIsJoining] = useState(false);
    const [error, setError] = useState<string | null>(null);

    async function handleJoin(event: React.FormEvent<HTMLFormElement>) {
        event.preventDefault();

        if (!token) {
            setError("Invitation link is invalid.");
            return;
        }

        if (!displayName.trim()) {
            setError("Please enter your name.");
            return;
        }

        try {
            setIsJoining(true);
            setError(null);

            const result = await joinPhotoboothSession(
                token,
                displayName,
            );

            navigate(`/studio/${result.session_id}`, {
                state: {
                    participantId: result.participant_id,
                    participantRole: result.participant_role,
                    displayName: result.display_name,
                },
            });
        } catch (err) {
            console.error("Join session failed:", err);

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to join this session. Please try again.",
            );
        } finally {
            setIsJoining(false);
        }
    }

    return (
        <main className="min-h-screen bg-ivory text-charcoal flex items-center justify-center px-6 py-12">
            <div className="w-full max-w-md">
                <div className="text-center mb-10">
                    <p className="text-xs uppercase tracking-[0.3em] text-charcoal/50 mb-4">
                        TWOFRAME
                    </p>

                    <h1 className="font-serif text-4xl mb-4">
                        You've been invited.
                    </h1>

                    <p className="text-sm text-charcoal/60 leading-relaxed">
                        Someone special is waiting to create
                        a photobooth memory with you.
                    </p>
                </div>

                <form
                    onSubmit={handleJoin}
                    className="bg-white border border-charcoal/10 p-7 md:p-9"
                >
                    <label
                        htmlFor="displayName"
                        className="block text-sm mb-2"
                    >
                        What should we call you?
                    </label>

                    <input
                        id="displayName"
                        type="text"
                        value={displayName}
                        onChange={(event) =>
                            setDisplayName(event.target.value)
                        }
                        placeholder="Enter your name"
                        maxLength={100}
                        required
                        disabled={isJoining}
                        className="w-full border border-charcoal/20 bg-transparent px-4 py-3 text-sm outline-none focus:border-charcoal transition-colors"
                    />

                    {error && (
                        <p
                            role="alert"
                            className="mt-4 text-sm text-red-600"
                        >
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={isJoining || !token}
                        className="w-full mt-6 bg-charcoal text-white py-3.5 text-sm tracking-wide hover:bg-charcoal/85 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                    >
                        {isJoining
                            ? "Joining session..."
                            : "Join the photobooth"}
                    </button>

                    <p className="text-xs text-charcoal/40 text-center mt-5">
                        Your shared memory starts here.
                    </p>
                </form>
            </div>
        </main>
    );
}
