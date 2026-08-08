import React from "react";
import "./Sidebar.css";

function Sidebar({ userProfile, currentView, setCurrentView }) {
    if (!userProfile) return null;

    return (
        <div className="app-sidebar">
            <div className="sidebar-nav-container">
                <div 
                    className={`sidebar-icon-wrapper ${currentView === 'chats' ? 'active' : ''}`} 
                    onClick={() => setCurrentView("chats")}
                    title="Chats"
                >
                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                    </svg>
                    <span className="sidebar-icon-label">Chats</span>
                </div>

                <div 
                    className={`sidebar-icon-wrapper ${currentView === 'profile' ? 'active' : ''}`} 
                    onClick={() => setCurrentView("profile")}
                    title="Profile"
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
                </div>
            </div>
        </div>
    );
}

export default Sidebar;
