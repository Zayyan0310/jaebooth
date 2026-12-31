
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "../../services/supabase";

export default function AdminLoginPage() {
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        setLoading(true);
        setError("");

        try {
            const { data, error: loginError } =
                await supabase.auth.signInWithPassword({
                    email,
                    password,
                });

            if (loginError) {
                throw loginError;
            }

            if (!data.user) {
                throw new Error("User tidak ditemukan.");
            }

            const { data: isAdmin, error: roleError } =
                await supabase.rpc("is_admin");

            if (roleError) {
                await supabase.auth.signOut();
                throw roleError;
            }

            if (!isAdmin) {
                await supabase.auth.signOut();
                throw new Error("Akun ini tidak memiliki akses administrator.");
            }

            navigate("/admin", { replace: true });
        } catch (err) {
            setError(
                err instanceof Error
                    ? err.message
                    : "Login gagal. Silakan coba lagi.",
            );
        } finally {
            setLoading(false);
        }
    }

    return (
        <main className="flex min-h-screen items-center justify-center bg-ivory px-5 py-12 text-charcoal">
            <div className="w-full max-w-md border border-charcoal/15 bg-cream p-8 shadow-xl sm:p-10">
                <div className="mb-8 text-center">
                    <p className="font-mono text-xs tracking-[0.3em] text-tomato">
                        JAÉBOOTH / CONTROL ROOM
                    </p>

                    <h1 className="mt-4 font-display text-4xl">
                        ADMIN LOGIN
                    </h1>

                    <p className="mt-3 text-sm text-charcoal-muted">
                        Sign in to manage your photobooth templates.
                    </p>
                </div>

                <form onSubmit={handleLogin} className="space-y-5">
                    <div>
                        <label
                            htmlFor="admin-email"
                            className="mb-2 block font-mono text-xs tracking-wider"
                        >
                            EMAIL ADDRESS
                        </label>

                        <input
                            id="admin-email"
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            autoComplete="username"
                            required
                            className="w-full border border-charcoal/20 bg-ivory px-4 py-3 text-sm outline-none focus:border-tomato"
                            placeholder="admin@example.com"
                        />
                    </div>

                    <div>
                        <label
                            htmlFor="admin-password"
                            className="mb-2 block font-mono text-xs tracking-wider"
                        >
                            PASSWORD
                        </label>

                        <input
                            id="admin-password"
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            autoComplete="current-password"
                            required
                            className="w-full border border-charcoal/20 bg-ivory px-4 py-3 text-sm outline-none focus:border-tomato"
                            placeholder="Enter your password"
                        />
                    </div>

                    {error && (
                        <p className="border border-red-300 bg-red-50 p-3 text-sm text-red-700">
                            {error}
                        </p>
                    )}

                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full bg-charcoal px-5 py-4 font-mono text-xs tracking-[0.2em] text-ivory transition-colors hover:bg-tomato disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {loading ? "SIGNING IN..." : "ENTER CONTROL ROOM"}
                    </button>
                </form>

                <div className="mt-8 border-t border-charcoal/10 pt-5 text-center">
                    <button
                        type="button"
                        onClick={() => navigate("/")}
                        className="text-xs text-charcoal-muted underline underline-offset-4 hover:text-tomato"
                    >
                        Back to JAÉBOOTH
                    </button>
                </div>
            </div>
        </main>
    );
}
