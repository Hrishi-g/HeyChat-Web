import { useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck, Lock, Zap, Image as ImageIcon, Sun, Moon } from "lucide-react";
import "./AuthLayout.css";

function AuthLayout() {
    const location = useLocation();
    const navigate = useNavigate();
    const isSignup = location.pathname === "/signup";

    const [theme, setTheme] = useState(() => {
        return localStorage.getItem("theme") === "light" ? "light" : "dark";
    });

    const toggleTheme = () => {
        const next = theme === "dark" ? "light" : "dark";
        setTheme(next);
        document.documentElement.setAttribute("data-theme", next);
        if (next === "light") {
            localStorage.setItem("theme", "light");
        } else {
            localStorage.removeItem("theme");
        }
    };

    return (
        <div className="auth-split-shell">
            {/* Static Left Showcase Panel (62%) */}
            <section className="auth-left-showcase" aria-label="About HeyChat">
                <div className="auth-showcase-inner">
                    <div className="auth-brand-pill">
                        <Lock size={14} />
                        <span>End-to-End Protected Messaging</span>
                    </div>

                    <h1 className="auth-showcase-title">
                        Private, fast conversations built for everyday clarity.
                    </h1>
                    <p className="auth-showcase-subtitle">
                        HeyChat keeps your messages encrypted at rest with AES-256, verifies every sign-in with email OTP, and delivers media in real time.
                    </p>

                    {/* Clean Custom Vector Illustration */}
                    <div className="auth-illustration-card" aria-hidden="true">
                        <svg viewBox="0 0 460 210" fill="none" xmlns="http://www.w3.org/2000/svg" className="auth-hero-svg">
                            <rect x="12" y="10" width="436" height="190" rx="18" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.14)" />
                            {/* Shield */}
                            <path d="M96 60L134 44L172 60V98C172 126 155 148 134 158C113 148 96 126 96 98V60Z" fill="rgba(96,165,250,0.18)" stroke="#60A5FA" strokeWidth="2.5" />
                            <rect x="121" y="94" width="26" height="22" rx="5" fill="#60A5FA" />
                            <path d="M126 94V86C126 81.5817 129.582 78 134 78C138.418 78 142 81.5817 142 86V94" stroke="#93C5FD" strokeWidth="2.5" strokeLinecap="round" />
                            {/* Encrypted chat bubbles */}
                            <rect x="206" y="44" width="206" height="42" rx="12" fill="rgba(255,255,255,0.09)" stroke="rgba(255,255,255,0.14)" />
                            <circle cx="228" cy="65" r="9" fill="#2563EB" />
                            <rect x="246" y="58" width="112" height="7" rx="3.5" fill="rgba(255,255,255,0.72)" />
                            <rect x="246" y="70" width="74" height="5" rx="2.5" fill="rgba(255,255,255,0.38)" />

                            <rect x="228" y="102" width="184" height="42" rx="12" fill="#2563EB" />
                            <rect x="246" y="115" width="120" height="7" rx="3.5" fill="#FFFFFF" />
                            <rect x="246" y="128" width="84" height="5" rx="2.5" fill="rgba(255,255,255,0.65)" />

                            {/* Encryption hash bar */}
                            <rect x="206" y="158" width="206" height="24" rx="8" fill="rgba(34,197,94,0.14)" stroke="rgba(74,222,128,0.35)" />
                            <circle cx="222" cy="170" r="4" fill="#4ADE80" />
                            <rect x="234" y="167" width="146" height="6" rx="3" fill="rgba(255,255,255,0.6)" />
                        </svg>
                    </div>

                    <div className="auth-feature-grid">
                        <div className="auth-feature-item">
                            <ShieldCheck size={17} className="auth-feature-icon" />
                            <div>
                                <h3>AES-256 Encrypted</h3>
                                <p>Messages are encrypted in PostgreSQL at rest.</p>
                            </div>
                        </div>
                        <div className="auth-feature-item">
                            <Zap size={17} className="auth-feature-icon" />
                            <div>
                                <h3>Real-Time WebSockets</h3>
                                <p>Instant delivery, read receipts, edit &amp; delete sync.</p>
                            </div>
                        </div>
                        <div className="auth-feature-item">
                            <ImageIcon size={17} className="auth-feature-icon" />
                            <div>
                                <h3>Secure Media</h3>
                                <p>Compressed image sharing via Cloudflare R2 presigned URLs.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* Dynamic Right Auth Panel (38%) */}
            <main className="auth-right-panel">
                <div className="auth-right-inner">
                    <div className="auth-right-topbar">
                        <div className={`auth-mode-switcher ${isSignup ? "is-signup" : "is-login"}`} role="tablist" aria-label="Authentication mode">
                            <button
                                type="button"
                                role="tab"
                                aria-selected={!isSignup}
                                className={`auth-mode-btn ${!isSignup ? "active" : ""}`}
                                onClick={() => navigate("/")}
                            >
                                Log In
                            </button>
                            <button
                                type="button"
                                role="tab"
                                aria-selected={isSignup}
                                className={`auth-mode-btn ${isSignup ? "active" : ""}`}
                                onClick={() => navigate("/signup")}
                            >
                                Sign Up
                            </button>
                        </div>
                        <button
                            type="button"
                            className="auth-theme-toggle"
                            onClick={toggleTheme}
                            title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                            aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                        >
                            {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
                        </button>
                    </div>

                    <div key={location.pathname} className="auth-outlet-wrapper auth-form-transition">
                        <Outlet />
                    </div>
                </div>
            </main>
        </div>
    );
}

export default AuthLayout;
