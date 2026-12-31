
import { useNavigate } from "react-router-dom";
import { supabase } from "../../services/supabase";

export default function AdminDashboardPage() {
    const navigate = useNavigate();

    async function handleLogout() {
        const { error } = await supabase.auth.signOut();

        if (error) {
            console.error("Admin logout failed:", error.message);
            return;
        }

        navigate("/admin/login", { replace: true });
    }

    return (
        <main className="min-h-screen bg-ivory text-charcoal">
            <header className="border-b border-charcoal/15 bg-cream px-6 py-5 md:px-10">
                <div className="mx-auto flex max-w-7xl items-center justify-between gap-4">
                    <div>
                        <p className="font-mono text-[10px] tracking-[0.3em] text-tomato">
                            JAÉBOOTH / ADMINISTRATION
                        </p>

                        <h1 className="mt-1 font-display text-2xl tracking-wide md:text-3xl">
                            CONTROL ROOM
                        </h1>
                    </div>

                    <button
                        type="button"
                        onClick={handleLogout}
                        className="border border-charcoal/20 px-4 py-2 font-mono text-[10px] tracking-wider transition-colors hover:border-tomato hover:bg-tomato hover:text-ivory"
                    >
                        SIGN OUT
                    </button>
                </div>
            </header>

            <div className="mx-auto max-w-7xl px-6 py-12 md:px-10">
                <section className="mb-12">
                    <p className="font-mono text-xs tracking-[0.25em] text-tomato">
                        WELCOME TO THE DARKROOM
                    </p>

                    <h2 className="mt-4 max-w-2xl font-display text-4xl leading-tight md:text-6xl">
                        Create something worth remembering.
                    </h2>

                    <p className="mt-5 max-w-xl text-sm leading-7 text-charcoal-muted">
                        Manage your photobooth collections, create new
                        visual templates, and arrange every photo frame
                        with precision.
                    </p>
                </section>

                <section className="grid gap-5 md:grid-cols-2">
                    <article className="border border-charcoal/15 bg-cream p-7 md:p-9">
                        <div className="mb-8 flex items-center justify-between">
                            <span className="font-mono text-xs tracking-widest text-tomato">
                                01 / COLLECTION
                            </span>

                            <span className="text-3xl">▤</span>
                        </div>

                        <h3 className="font-display text-2xl">
                            TEMPLATE COLLECTION
                        </h3>

                        <p className="mt-3 min-h-12 text-sm leading-6 text-charcoal-muted">
                            View and manage all photobooth templates
                            available in JAÉBOOTH.
                        </p>

                        <button
                            type="button"
                            onClick={() => navigate("/admin/templates")}
                            className="mt-7 w-full bg-charcoal px-5 py-4 font-mono text-xs tracking-widest text-ivory transition-colors hover:bg-tomato"
                        >
                            MANAGE TEMPLATES →
                        </button>
                    </article>

                    <article className="border border-charcoal/15 bg-[#E8BB52]/15 p-7 md:p-9">
                        <div className="mb-8 flex items-center justify-between">
                            <span className="font-mono text-xs tracking-widest text-tomato">
                                02 / CREATIVE STUDIO
                            </span>

                            <span className="text-3xl">✳</span>
                        </div>

                        <h3 className="font-display text-2xl">
                            TEMPLATE STUDIO
                        </h3>

                        <p className="mt-3 min-h-12 text-sm leading-6 text-charcoal-muted">
                            Design hybrid templates, upload artwork,
                            and arrange photo frames visually.
                        </p>

                        <button
                            type="button"
                            onClick={() => navigate("/admin/templates/new")}
                            className="mt-7 w-full bg-charcoal px-5 py-4 font-mono text-xs tracking-widest text-ivory transition-colors hover:bg-tomato"
                        >
                            OPEN TEMPLATE STUDIO →
                        </button>
                    </article>
                </section>

                <footer className="mt-16 border-t border-charcoal/15 pt-6">
                    <p className="font-mono text-[10px] tracking-widest text-charcoal-muted">
                        JAÉBOOTH ADMIN SYSTEM / CREATIVE CONTROL ROOM
                    </p>
                </footer>
            </div>
        </main>
    );
}
