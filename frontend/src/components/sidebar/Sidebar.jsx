import { Sun, Moon } from "lucide-react";
import "./Sidebar.css";

function Sidebar({ userProfile, currentView, setCurrentView, onLogout, theme, onToggleTheme }) {
    if (!userProfile) return null;

    return (
        <aside className="app-sidebar" aria-label="Main Navigation">
            <div className="sidebar-nav-container">
                <button
                    type="button"
                    className={`sidebar-icon-wrapper ${currentView === 'chats' ? 'active' : ''}`}
                    onClick={() => setCurrentView("chats")}
                    title="Chats"
                    aria-label="Chats"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    </svg>
                    <span className="sidebar-icon-label">Chats</span>
                </button>

                <button
                    type="button"
                    className={`sidebar-icon-wrapper ${currentView === 'profile' ? 'active' : ''}`}
                    onClick={() => setCurrentView("profile")}
                    title="Profile"
                    aria-label="Profile"
                >
                    <div className="sidebar-profile-avatar-wrapper">
                        {userProfile.imgUrl ? (
                            <img src={userProfile.imgUrl} alt="profile" className="sidebar-profile-img" />
                        ) : (
                            <span className="sidebar-avatar-initial">{(userProfile.name || "U").charAt(0).toUpperCase()}</span>
                        )}
                        <div className="online-dot-sidebar"></div>
                    </div>
                    <span className="sidebar-icon-label">Profile</span>
                </button>

                <button
                    type="button"
                    className="sidebar-icon-wrapper theme-toggle-item"
                    onClick={onToggleTheme}
                    title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                    aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
                >
                    {theme === "dark" ? <Sun size={22} /> : <Moon size={22} />}
                    <span className="sidebar-icon-label">{theme === "dark" ? "Light" : "Dark"}</span>
                </button>

                <button
                    type="button"
                    className="sidebar-icon-wrapper logout-item"
                    onClick={onLogout}
                    title="Logout"
                    aria-label="Logout"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                        <polyline points="16 17 21 12 16 7"/>
                        <line x1="21" y1="12" x2="9" y2="12"/>
                    </svg>
                    <span className="sidebar-icon-label">Logout</span>
                </button>
            </div>
        </aside>
    );
}

export default Sidebar;
