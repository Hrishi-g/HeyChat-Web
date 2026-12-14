import { useState, useRef } from 'react';
import { 
  Camera, 
  Check, 
  Pencil, 
  ArrowLeft, 
  User, 
  Phone, 
  Calendar, 
  ChevronRight,
  MessageSquare,
  MoreVertical,
  Sun,
  Moon,
  LogOut
} from 'lucide-react';
import './Profile.css';
import api from '../../api/api';
import axios from 'axios';
import imageCompression from 'browser-image-compression';
import DatePicker from './DatePicker';

function Profile({ userProfile, setUserProfile, setCurrentView, onOpenSelfChat, onLogout, theme, onToggleTheme }) {
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [showMobileMenu, setShowMobileMenu] = useState(false);
    const [editProfileData, setEditProfileData] = useState({
        name: userProfile?.name || "",
        dob: userProfile?.dob || "",
        gender: userProfile?.gender || "Male",
        imgUrl: userProfile?.imgUrl || ""
    });
    const [showConfirmSave, setShowConfirmSave] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [showImageModal, setShowImageModal] = useState(false);
    const [isGenderOpen, setIsGenderOpen] = useState(false);
    const fileInputRef = useRef(null);

    const isProfileDirty = () => {
        if (!userProfile) return false;
        return (
            editProfileData.name !== (userProfile.name || "") ||
            editProfileData.dob !== (userProfile.dob || "") ||
            editProfileData.gender !== (userProfile.gender || "") ||
            editProfileData.imgUrl !== (userProfile.imgUrl || "")
        );
    };

    const handleSaveProfile = async () => {
        try {
            const res = await api.post("/user/profile/update", editProfileData);
            setUserProfile(res.data);
            setShowConfirmSave(false);
            setIsEditingProfile(false);
        } catch (err) {
            console.error("Failed to update profile:", err);
        }
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        setIsUploading(true);
        try {
            const options = {
                maxSizeMB: 0.3,
                maxWidthOrHeight: 1920,
                useWebWorker: true,
                fileType: 'image/webp'
            };
            const compressedFile = await imageCompression(file, options);
            const fileExtension = compressedFile.name.split('.').pop() || 'webp';

            const res = await api.get(`/user/presigned-url?fileExtension=${fileExtension}`);
            const { uploadUrl, filePublicUrl } = res.data;

            await axios.put(uploadUrl, compressedFile, {
                headers: {
                    'Content-Type': `image/${fileExtension}`
                }
            });

            const updatedPayload = { ...editProfileData, imgUrl: filePublicUrl };
            setEditProfileData(updatedPayload);

            const saveRes = await api.post("/user/profile/update", { imgUrl: filePublicUrl });
            setUserProfile(saveRes.data);
        } catch (err) {
            console.error("Image upload failed:", err);
            alert("Failed to upload image. Please try again.");
        } finally {
            setIsUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = "";
        }
    };

    if (!userProfile) return null;

    return (
        <div className="profile-page-wrapper">
            <div className="profile-card-container">
                {/* Header Row */}
                <div className="profile-app-header">
                    <button type="button" className="profile-back-btn" onClick={() => setCurrentView("chats")} aria-label="Back to chats">
                        <ArrowLeft size={18} />
                    </button>
                    <h2>Profile</h2>
                    <div className="profile-header-actions">
                        {isProfileDirty() ? (
                            <button type="button" className="profile-check-save-btn" onClick={() => setShowConfirmSave(true)} title="Save Profile" aria-label="Save Profile">
                                <Check size={18} />
                            </button>
                        ) : !isEditingProfile ? (
                            <button type="button" className="profile-pencil-edit-btn" onClick={() => setIsEditingProfile(true)} title="Edit Profile" aria-label="Edit Profile">
                                <Pencil size={16} />
                            </button>
                        ) : (
                            <button type="button" className="profile-check-save-btn" onClick={() => setIsEditingProfile(false)} title="Done Editing" aria-label="Done Editing">
                                <Check size={18} />
                            </button>
                        )}
                        <div className="profile-mobile-menu-anchor">
                            <button
                                type="button"
                                className="profile-mobile-more-btn"
                                onClick={() => setShowMobileMenu((prev) => !prev)}
                                title="More options"
                                aria-label="More options"
                            >
                                <MoreVertical size={18} />
                            </button>
                            {showMobileMenu && (
                                <>
                                    <div className="dropdown-backdrop" onClick={() => setShowMobileMenu(false)} />
                                    <div className="profile-mobile-dropdown" role="menu">
                                        <button
                                            type="button"
                                            className="profile-mobile-menu-item"
                                            role="menuitem"
                                            onClick={() => {
                                                onToggleTheme?.();
                                                setShowMobileMenu(false);
                                            }}
                                        >
                                            {theme === "dark" ? <Sun size={16} /> : <Moon size={16} />}
                                            <span>{theme === "dark" ? "Light Mode" : "Dark Mode"}</span>
                                        </button>
                                        <button
                                            type="button"
                                            className="profile-mobile-menu-item danger"
                                            role="menuitem"
                                            onClick={() => {
                                                setShowMobileMenu(false);
                                                onLogout?.();
                                            }}
                                        >
                                            <LogOut size={16} />
                                            <span>Logout</span>
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* Avatar & Change Photo Section (Matching Image) */}
                <div className="profile-header-summary">
                    <div 
                        className="avatar-ring"
                        onClick={() => {
                            if (isEditingProfile) {
                                fileInputRef.current?.click();
                            } else if (userProfile.imgUrl) {
                                setShowImageModal(true);
                            } else {
                                fileInputRef.current?.click();
                            }
                        }}
                    >
                        {isUploading ? (
                            <div className="avatar-loading text-xs">Uploading...</div>
                        ) : editProfileData.imgUrl ? (
                            <img src={editProfileData.imgUrl} alt="Avatar" className="avatar-img" />
                        ) : userProfile.imgUrl ? (
                            <img src={userProfile.imgUrl} alt="Avatar" className="avatar-img" />
                        ) : (
                            <span className="avatar-initial">{(userProfile.name || "U").charAt(0).toUpperCase()}</span>
                        )}

                        <div className="avatar-badge-camera" onClick={(e) => { e.stopPropagation(); fileInputRef.current?.click(); }}>
                            <Camera size={14} />
                        </div>
                    </div>

                    <input 
                        type="file" 
                        accept="image/*" 
                        hidden 
                        ref={fileInputRef} 
                        onChange={handleImageUpload} 
                    />

                    <button className="change-photo-btn" onClick={() => fileInputRef.current?.click()}>
                        <Pencil className="w-3.5 h-3.5" />
                        <span>Change Photo</span>
                    </button>

                    <h1 className="profile-user-name">{userProfile.name}</h1>
                    <p className="profile-user-detail">{userProfile.mblNo}</p>
                </div>

                {/* Personal Information Bento Card (2-Column Grid) */}
                <div className="personal-info-card">
                    <h3 className="card-section-title">Personal Information</h3>

                    <div className="profile-form-grid-2col">
                        {/* Name Field */}
                        <div className="profile-input-group">
                            <label className="field-floating-label">Name</label>
                            <div className="app-profile-input-field">
                                <span className="input-field-icon">
                                    <User size={16} />
                                </span>
                                <input 
                                    type="text" 
                                    placeholder="Your Name"
                                    value={isEditingProfile ? editProfileData.name : userProfile.name} 
                                    disabled={!isEditingProfile}
                                    onChange={(e) => setEditProfileData({...editProfileData, name: e.target.value})} 
                                />
                            </div>
                        </div>

                        {/* Phone Number Field */}
                        <div className="profile-input-group">
                            <label className="field-floating-label">Phone Number</label>
                            <div className="app-profile-input-field disabled-field">
                                <span className="input-field-icon">
                                    <Phone size={16} />
                                </span>
                                <input 
                                    type="text" 
                                    value={userProfile.mblNo} 
                                    disabled 
                                />
                            </div>
                            <span className="field-helper-text">Phone number is linked to your account</span>
                        </div>

                        {/* Gender Field */}
                        <div className="profile-input-group">
                            <label className="field-floating-label">Gender</label>
                            {isEditingProfile ? (
                                <div className="custom-dropdown-container">
                                    <div 
                                        className={`app-profile-input-field custom-dropdown-header ${isGenderOpen ? 'active' : ''}`} 
                                        onClick={() => setIsGenderOpen(!isGenderOpen)}
                                    >
                                        <span className="input-field-icon">
                                            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="3" y1="12" x2="21" y2="12"/></svg>
                                        </span>
                                        <span className="dropdown-label-text">{editProfileData.gender || "Male"}</span>
                                        <svg className={`dropdown-chevron ${isGenderOpen ? 'open' : ''}`} xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="6 9 12 15 18 9"/></svg>
                                    </div>
                                    {isGenderOpen && (
                                        <>
                                            <div className="dropdown-backdrop" onClick={() => setIsGenderOpen(false)} />
                                            <div className="custom-dropdown-options">
                                                {["Male", "Female", "Other"].map((g) => (
                                                    <div 
                                                        key={g} 
                                                        className={`dropdown-option ${editProfileData.gender === g ? 'selected' : ''}`}
                                                        onClick={() => {
                                                            setEditProfileData({...editProfileData, gender: g});
                                                            setIsGenderOpen(false);
                                                        }}
                                                    >
                                                        {g}
                                                    </div>
                                                ))}
                                            </div>
                                        </>
                                    )}
                                </div>
                            ) : (
                                <div className="app-profile-input-field disabled-field">
                                    <span className="input-field-icon">
                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="9"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="3" y1="12" x2="21" y2="12"/></svg>
                                    </span>
                                    <input 
                                        type="text" 
                                        value={userProfile.gender || "Male"} 
                                        disabled 
                                    />
                                </div>
                            )}
                        </div>

                        {/* Date of Birth Field */}
                        <div className="profile-input-group">
                            <label className="field-floating-label">Date of Birth</label>
                            {isEditingProfile ? (
                                <DatePicker 
                                    value={editProfileData.dob} 
                                    onChange={(newDate) => {
                                        if (newDate) {
                                            const yr = newDate.getFullYear();
                                            const mo = String(newDate.getMonth() + 1).padStart(2, '0');
                                            const dy = String(newDate.getDate()).padStart(2, '0');
                                            setEditProfileData(prev => ({ ...prev, dob: `${yr}-${mo}-${dy}` }));
                                        } else {
                                            setEditProfileData(prev => ({ ...prev, dob: "" }));
                                        }
                                    }} 
                                    placeholder="Select birth date" 
                                    disabled={false}
                                />
                            ) : (
                                <div className="app-profile-input-field disabled-field">
                                    <span className="input-field-icon">
                                        <Calendar size={16} />
                                    </span>
                                    <input 
                                        type="text" 
                                        value={userProfile.dob || "2000-01-01"} 
                                        disabled 
                                    />
                                </div>
                            )}
                        </div>
                    </div>

                    {isEditingProfile && (
                        <div className="profile-form-actions">
                            <button className="save-profile-btn" disabled={!isProfileDirty()} onClick={() => setShowConfirmSave(true)}>Save Changes</button>
                            <button className="cancel-profile-btn" onClick={() => {
                                setEditProfileData({
                                    name: userProfile.name || "",
                                    dob: userProfile.dob || "",
                                    gender: userProfile.gender || "",
                                    imgUrl: userProfile.imgUrl || ""
                                });
                                setIsGenderOpen(false);
                                setIsEditingProfile(false);
                            }}>Cancel</button>
                        </div>
                    )}
                </div>

                {/* Message Yourself Card (Matching Image) */}
                <div 
                    className="message-notes-card"
                    onClick={() => {
                        if (onOpenSelfChat) {
                            onOpenSelfChat(userProfile.mblNo);
                        } else {
                            setCurrentView("chats");
                        }
                    }}
                >
                    <div className="notes-card-left">
                        <div className="notes-icon-badge">
                            <MessageSquare size={20} />
                        </div>
                        <div className="notes-details">
                            <h4>Message Yourself (Notes)</h4>
                            <p>Send notes, links, and media to save for later</p>
                        </div>
                    </div>
                    <ChevronRight size={18} style={{ color: "var(--text-secondary)" }} />
                </div>
            </div>

            {/* Save Confirmation Modal */}
            {showConfirmSave && (
                <div className="logout-overlay" onClick={() => setShowConfirmSave(false)}>
                    <div className="logout-card" onClick={(e) => e.stopPropagation()}>
                        <div className="logout-icon-header" style={{ backgroundColor: "var(--accent-soft)", color: "var(--accent)" }}>
                            <Check size={28} />
                        </div>
                        <h3>Save Changes?</h3>
                        <p>Are you sure you want to update your profile information?</p>
                        <div className="logout-card-actions">
                            <button className="confirm-btn" style={{ backgroundColor: "var(--accent)", color: "#FFFFFF" }} onClick={handleSaveProfile}>Confirm Save</button>
                            <button className="cancel-btn" onClick={() => setShowConfirmSave(false)}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Avatar Full Preview Modal */}
            {showImageModal && (
                <div className="logout-overlay" onClick={() => setShowImageModal(false)} style={{zIndex: 2000}}>
                    <div style={{position: 'relative', maxWidth: '90%', maxHeight: '90%'}} onClick={(e) => e.stopPropagation()}>
                        <button 
                            onClick={() => setShowImageModal(false)}
                            style={{
                                position: 'absolute', top: '-40px', right: '0', background: 'none', border: 'none', 
                                color: 'white', cursor: 'pointer', padding: '8px'
                            }}
                        >
                            ✕
                        </button>
                        <img 
                            src={userProfile.imgUrl} 
                            alt="Full Profile" 
                            style={{
                                maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain', 
                                borderRadius: '16px', boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
                            }} 
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

export default Profile;
