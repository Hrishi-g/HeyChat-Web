import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./Home.css";
import api from "../../api/api";
import Profile from "../profile/Profile";
import ChatContainer from "../chat/ChatContainer";
import Sidebar from "../sidebar/Sidebar";

function Home() {
    const navigate = useNavigate();
    const [currentView, setCurrentView] = useState("chats");
    const [userProfile, setUserProfile] = useState(null);
    const [loading, setLoading] = useState(true);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);
    const [autoOpenChatUser, setAutoOpenChatUser] = useState(null);
    const [theme, setTheme] = useState(() => {
        const saved = localStorage.getItem("theme");
        return saved === "light" ? "light" : "dark";
    });

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        if (theme === "light") {
            localStorage.setItem("theme", "light");
        } else {
            localStorage.removeItem("theme");
        }
    }, [theme]);

    const toggleTheme = () => {
        setTheme((prev) => (prev === "dark" ? "light" : "dark"));
    };

    const handleOpenSelfChat = (mblNo) => {
        setAutoOpenChatUser(mblNo || userProfile?.mblNo);
        setCurrentView("chats");
    };

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await api.get("/user/profile");
                setUserProfile(res.data);
            } catch (authErr) {
                console.error("User not authenticated, redirecting to login:", authErr);
                setUserProfile(null);
                localStorage.removeItem("token");
                navigate("/", { replace: true });
            } finally {
                setLoading(false);
            }
        };
        fetchProfile();
    }, [navigate]);

    const handleProfileClick = () => {
        setCurrentView("profile");
    };

    const handleLogout = () => {
        setShowLogoutConfirm(true);
    };

    const executeLogout = async () => {
        try {
            await api.post("/auth/logout");
        } catch (err) {
            console.error("Logout failed:", err);
        } finally {
            // Clear cookies and token on client side
            document.cookie = "XSRF-TOKEN=; path=/; max-age=0; SameSite=None; Secure";
            document.cookie = "jwt=; path=/; max-age=0; SameSite=None; Secure";
            localStorage.removeItem("token");
            setShowLogoutConfirm(false);
            navigate("/", { replace: true });
        }
    };

    if (loading) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column', gap: '16px', background: 'var(--bg-main)' }}>
                <div style={{ width: '40px', height: '40px', border: '4px solid var(--border-color)', borderTop: '4px solid var(--accent)', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
                <p style={{ color: 'var(--text-secondary)', fontFamily: 'inherit', fontSize: '15px' }}>Loading your chats...</p>
                <style>{`@keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }`}</style>
            </div>
        );
    }

    if (!userProfile) {
        return (
            <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh', flexDirection: 'column', gap: '16px', background: 'var(--bg-main)' }}>
                <p style={{ color: 'var(--error)', fontFamily: 'inherit', fontSize: '15px' }}>Session expired or unauthenticated. Redirecting to login...</p>
            </div>
        );
    }

    return (
        <div className={`home-container ${isChatOpen && currentView === "chats" ? "chat-open" : ""}`}>
            <Sidebar 
                userProfile={userProfile}
                currentView={currentView}
                setCurrentView={setCurrentView}
                onProfileClick={handleProfileClick}
                onLogout={handleLogout}
                theme={theme}
                onToggleTheme={toggleTheme}
            />

            {showLogoutConfirm && (
                <div className="logout-overlay" onClick={() => setShowLogoutConfirm(false)}>
                    <div className="logout-card" onClick={(e) => e.stopPropagation()}>
                        <div className="logout-icon-header">
                            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#FF4D4F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                                <polyline points="16 17 21 12 16 7"/>
                                <line x1="21" y1="12" x2="9" y2="12"/>
                            </svg>
                        </div>
                        <h3>Confirm Logout</h3>
                        <p>Are you sure you want to log out of your account?</p>
                        <div className="logout-card-actions">
                            <button className="confirm-btn" onClick={executeLogout}>Log Out</button>
                            <button className="cancel-btn" onClick={() => setShowLogoutConfirm(false)}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}

            <ChatContainer 
                isVisible={currentView === "chats"}
                myMobileNo={userProfile.mblNo}
                myName={userProfile.name}
                autoOpenChatUser={autoOpenChatUser}
                setAutoOpenChatUser={setAutoOpenChatUser}
                onChatOpenChange={setIsChatOpen}
                onLogout={handleLogout}
            />

            {currentView === "profile" && (
                <Profile 
                    userProfile={userProfile} 
                    setUserProfile={setUserProfile} 
                    setCurrentView={setCurrentView}
                    onOpenSelfChat={handleOpenSelfChat}
                    onLogout={handleLogout}
                    theme={theme}
                    onToggleTheme={toggleTheme}
                />
            )}
        </div>
    );
}

export default Home;