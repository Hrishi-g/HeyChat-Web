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
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
    const [isChatOpen, setIsChatOpen] = useState(false);

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const res = await api.get("/user/profile");
                setUserProfile(res.data);
            } catch (authErr) {
                console.error("User not authenticated, redirecting to login:", authErr);
                navigate("/");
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
            // Clear XSRF-TOKEN cookie (non-HttpOnly)
            document.cookie = "XSRF-TOKEN=; path=/; max-age=0; SameSite=None; Secure";
            navigate("/");
        }
    };

    if (!userProfile) return null; // Wait until profile is loaded

    return (
        <div className={`home-container ${isChatOpen && currentView === "chats" ? "chat-open" : ""}`}>
            <div className="mesh-bg-container">
                <div className="mesh-blob mesh-blob-1"></div>
                <div className="mesh-blob mesh-blob-2"></div>
                <div className="mesh-blob mesh-blob-3"></div>
            </div>
            <Sidebar 
                userProfile={userProfile}
                currentView={currentView}
                setCurrentView={setCurrentView}
                onProfileClick={handleProfileClick}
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
                onChatOpenChange={setIsChatOpen}
                onLogout={handleLogout}
            />

            {currentView === "profile" && (
                <Profile 
                    userProfile={userProfile} 
                    setUserProfile={setUserProfile} 
                    setCurrentView={setCurrentView}
                    onLogout={handleLogout}
                />
            )}
        </div>
    );
}

export default Home;