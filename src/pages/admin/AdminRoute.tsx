
import { useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { supabase } from "../../services/supabase";

interface AdminRouteProps {
    children: ReactNode;
}

type AccessStatus = "checking" | "allowed" | "denied";

export default function AdminRoute({ children }: AdminRouteProps) {
    const [status, setStatus] = useState<AccessStatus>("checking");

    useEffect(() => {
        let isMounted = true;
        let requestId = 0;

        async function verifyAdmin(userId: string | null) {
            const currentRequest = ++requestId;

            if (!userId) {
                if (isMounted) {
                    setStatus("denied");
                }
                return;
            }

            setStatus("checking");

            const { data, error } = await supabase.rpc("is_admin");

            if (!isMounted || currentRequest !== requestId) {
                return;
            }

            setStatus(!error && data === true ? "allowed" : "denied");
        }

        async function checkSession() {
            const { data, error } = await supabase.auth.getSession();

            if (!isMounted) return;

            if (error || !data.session) {
                void verifyAdmin(null);
                return;
            }

            void verifyAdmin(data.session.user.id);
        }

        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((_event, session) => {
            // Jalankan pemeriksaan setelah callback Auth selesai.
            window.setTimeout(() => {
                if (isMounted) {
                    void verifyAdmin(session?.user.id ?? null);
                }
            }, 0);
        });

        void checkSession();

        return () => {
            isMounted = false;
            requestId++;
            subscription.unsubscribe();
        };
    }, []);

    if (status === "checking") {
        return (
            <main className="flex min-h-screen items-center justify-center bg-ivory text-charcoal">
                <div className="text-center">
                    <div className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-2 border-charcoal/20 border-t-tomato" />

                    <p className="font-mono text-xs tracking-[0.2em]">
                        VERIFYING ADMIN ACCESS...
                    </p>
                </div>
            </main>
        );
    }

    if (status === "denied") {
        return <Navigate to="/admin/login" replace />;
    }

    return <>{children}</>;
}
