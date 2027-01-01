
import { useEffect, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { Routes, Route, useNavigate } from 'react-router-dom';

import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { ModeSelectionSection } from './components/ModeSelectionSection';
import { HowItWorksSection } from './components/HowItWorksSection';
import { TemplateShowcaseSection } from './components/TemplateShowcaseSection';
import { ClosingSection } from './components/ClosingSection';
import { Footer } from './components/Footer';

import InvitePage from './pages/InvitePage';
import StudioPage from './pages/StudioPage';
import SingleStudioPage from './pages/SingleStudioPage';
import LDRSetupPage from './pages/LDRSetupPage';

import AdminLoginPage from "./pages/admin/AdminLoginPage";
import AdminRoute from "./pages/admin/AdminRoute";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminTemplateListPage from "./pages/admin/AdminTemplateListPage";
import AdminTemplateEditorPage from "./pages/admin/AdminTemplateEditorPage";

import { getActiveTemplates } from './services/templateService';
import type { PhotoboothTemplate } from './types/template';

function LandingPage() {
    const navigate = useNavigate();

    const [templates, setTemplates] = useState<PhotoboothTemplate[]>([]);
    const [selectedTemplate, setSelectedTemplate] =
        useState<PhotoboothTemplate | null>(null);

    const [isTemplatesLoading, setIsTemplatesLoading] = useState(true);
    const [templatesError, setTemplatesError] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;

        async function loadTemplates() {
            try {
                setIsTemplatesLoading(true);
                setTemplatesError(null);

                const result = await getActiveTemplates();

                if (!isMounted) return;

                setTemplates(result);
                setSelectedTemplate(result[0] ?? null);
            } catch (error) {
                if (!isMounted) return;

                setTemplatesError(
                    error instanceof Error
                        ? error.message
                        : 'Unable to load templates.',
                );
            } finally {
                if (isMounted) {
                    setIsTemplatesLoading(false);
                }
            }
        }

        void loadTemplates();

        return () => {
            isMounted = false;
        };
    }, []);

    const handleOpenLdr = () => {
        navigate('/setup');
    };

    const handleOpenSingle = () => {
        navigate('/single', {
            state: { startNewSession: true },
        });
    };

    return (
        <div className="min-h-screen bg-ivory text-charcoal">
            <Navbar onStartBooth={handleOpenLdr} />

            <main>
                {/* 01 / Hero */}
                <HeroSection onStartBooth={handleOpenLdr} />

                {/* 02 / Choose your experience */}
                <ModeSelectionSection
                    onStartSingle={handleOpenSingle}
                    onStartLdr={handleOpenLdr}
                />

                {/* 03 / The ritual */}
                <HowItWorksSection />

                {/* 04 / Template showcase */}
                <TemplateShowcaseSection
                    templates={templates}
                    selectedTemplate={selectedTemplate}
                    onSelectTemplate={setSelectedTemplate}
                    onStartWithTemplate={handleOpenLdr}
                    isLoading={isTemplatesLoading}
                    error={templatesError}
                />

                {/* 05 / Closing */}
                <ClosingSection onStartBooth={handleOpenLdr} />
            </main>

            <Footer />
        </div>
    );
}

export function App() {
    return (
        <MotionConfig reducedMotion="user">
            <Routes>
                <Route path="/" element={<LandingPage />} />

                <Route path="/single" element={<SingleStudioPage />} />

                <Route path="/invite/:token" element={<InvitePage />} />

                <Route
                    path="/studio/:sessionId"
                    element={<StudioPage />}
                />

                <Route path="/setup" element={<LDRSetupPage />} />

                {/* Route lama dipertahankan sementara */}
                <Route
                    path="/setup/:sessionId"
                    element={<LDRSetupPage />}
                />

                {/* ADMIN */}
                <Route
                    path="/admin/login"
                    element={<AdminLoginPage />}
                />

                <Route
                    path="/admin"
                    element={
                        <AdminRoute>
                            <AdminDashboardPage />
                        </AdminRoute>
                    }
                />

                <Route
                    path="/admin/templates"
                    element={
                        <AdminRoute>
                            <AdminTemplateListPage />
                        </AdminRoute>
                    }
                />

                <Route
                    path="/admin/templates/new"
                    element={
                        <AdminRoute>
                            <AdminTemplateEditorPage />
                        </AdminRoute>
                    }
                />

                <Route
                    path="/admin/templates/:id"
                    element={
                        <AdminRoute>
                            <AdminTemplateEditorPage />
                        </AdminRoute>
                    }
                />

                <Route
                    path="*"
                    element={
                        <main className="flex min-h-screen items-center justify-center bg-ivory text-charcoal">
                            <div className="text-center">
                                <h1 className="mb-3 font-serif text-3xl">
                                    Page not found
                                </h1>

                                <a href="/" className="text-sm underline">
                                    Back to home
                                </a>
                            </div>
                        </main>
                    }
                />
            </Routes>
        </MotionConfig>
    );
}

export default App;
