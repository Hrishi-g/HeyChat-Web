import React, { useState, useEffect } from 'react';
import { 
  Camera,
  Check,
  Pencil
} from 'lucide-react';
import './Profile.css';
import api from '../../api/api';
import axios from 'axios';
import imageCompression from 'browser-image-compression';
import DatePicker from './DatePicker';

function Profile({ userProfile, setUserProfile, setCurrentView, onLogout }) {
    const [isEditingProfile, setIsEditingProfile] = useState(false);
    const [editProfileData, setEditProfileData] = useState({
        name: userProfile?.name || "",
        dob: userProfile?.dob || "",
        gender: userProfile?.gender || "",
        imgUrl: userProfile?.imgUrl || ""
    });
    const [showConfirmSave, setShowConfirmSave] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [showImageModal, setShowImageModal] = useState(false);
    const [isGenderOpen, setIsGenderOpen] = useState(false);
    const fileInputRef = React.useRef(null);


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
            setIsEditingProfile(false); // Back to read-only after saving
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

            setEditProfileData({ ...editProfileData, imgUrl: filePublicUrl });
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
            {/* Header Navigation */}
            <div className="profile-app-header">
                <h2>Profile</h2>
                <div className="profile-header-actions">
                    {!isEditingProfile ? (
                        <button className="header-edit-btn" onClick={() => setIsEditingProfile(true)} title="Edit Profile">
                            <Pencil className="w-4 h-4 text-slate-700" />
                        </button>
                    ) : (
                        <div style={{ height: 40 }} />
                    )}
                    <button className="header-logout-btn" onClick={onLogout} title="Log Out">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ width: 18, height: 18 }}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                    </button>
                </div>
            </div>

            {/* Profile Avatar Card */}
            <div className="profile-header-summary">
                <div 
                    className="avatar-ring"
                    onClick={() => {
                        if (isEditingProfile) {
                            fileInputRef.current?.click();
                        } else if (userProfile.imgUrl) {
                            setShowImageModal(true);
                        }
                    }}
                >
                    {isUploading ? (
                        <div className="avatar-loading text-xs">Uploading...</div>
                    ) : editProfileData.imgUrl && isEditingProfile ? (
                        <img src={editProfileData.imgUrl} alt="" className="avatar-img" />
                    ) : userProfile.imgUrl && !isEditingProfile ? (
                        <img src={userProfile.imgUrl} alt="" className="avatar-img" />
                    ) : (
                        <span className="avatar-initial">{(userProfile.name || "U").charAt(0).toUpperCase()}</span>
                    )}

                    {isEditingProfile ? (
                        <div className="avatar-badge-edit">
                            <Camera className="w-3.5 h-3.5 text-white" />
                        </div>
                    ) : (
                        <div className="avatar-badge-verified">
                            <Check className="w-3 h-3 text-white" />
                        </div>
                    )}
                </div>

                <input 
                    type="file" 
                    accept="image/*" 
                    hidden 
                    ref={fileInputRef} 
                    onChange={handleImageUpload} 
                />

                <h1 className="profile-user-name">{userProfile.name}</h1>
                <p className="profile-user-detail">{userProfile.mblNo}</p>
            </div>

            {/* Edit Form Container */}
            <div className="profile-content-body">
                <div className="profile-form-container">
                    <div className="profile-form-grid">
                        <div className="profile-field">
                            <label>Name</label>
                            <input 
                                type="text" 
                                value={isEditingProfile ? editProfileData.name : userProfile.name} 
                                disabled={!isEditingProfile}
                                onChange={(e) => setEditProfileData({...editProfileData, name: e.target.value})} 
                            />
                        </div>

                        <div className="profile-field">
                            <label>Date of Birth</label>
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
                                    placeholder="Select your birth date" 
                                    disabled={false}
                                />
                            ) : (
                                <input 
                                    type="text" 
                                    value={
                                        userProfile.dob 
                                            ? (() => {
                                                const parts = userProfile.dob.split('-');
                                                if (parts.length === 3) {
                                                    const d = new Date(parts[0], parts[1] - 1, parts[2]);
                                                    return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
                                                }
                                                return userProfile.dob;
                                            })()
                                            : "Not Specified"
                                    } 
                                    disabled 
                                />
                            )}
                        </div>

                        <div className="profile-field">
                            <label>Gender</label>
                            {isEditingProfile ? (
                                <div className="custom-dropdown-container">
                                    <div 
                                        className={`custom-dropdown-header ${isGenderOpen ? 'active' : ''}`} 
                                        onClick={() => setIsGenderOpen(!isGenderOpen)}
                                    >
                                        <span>{editProfileData.gender || "Select Gender"}</span>
                                        <svg className={`dropdown-chevron ${isGenderOpen ? 'open' : ''}`} xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="6 9 12 15 18 9"/></svg>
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
                                <input 
                                    type="text" 
                                    value={userProfile.gender || "Not Specified"} 
                                    disabled 
                                />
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
                                setIsEditingProfile(false); // Back to read-only view
                            }}>Cancel</button>
                        </div>
                    )}
                </div>
            </div>

            {/* Save Confirmation Modal */}
            {showConfirmSave && (
                <div className="logout-overlay" onClick={() => setShowConfirmSave(false)}>
                    <div className="logout-card" onClick={(e) => e.stopPropagation()}>
                        <div className="logout-icon-header" style={{backgroundColor: '#E6F4EA', color: '#34A853'}}>
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><polyline points="17 21 17 13 7 13 7 21"/><polyline points="7 3 7 8 15 8"/></svg>
                        </div>
                        <h3>Save Changes?</h3>
                        <p>Are you sure you want to update your profile?</p>
                        <div className="logout-card-actions">
                            <button className="confirm-btn" style={{backgroundColor: '#FF6C37', boxShadow: '0 4px 12px rgba(255, 108, 55, 0.2)'}} onClick={handleSaveProfile}>Confirm Save</button>
                            <button className="cancel-btn" onClick={() => setShowConfirmSave(false)}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}

            {/* Avatar Viewer Modal */}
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
                            <svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                        </button>
                        <img 
                            src={userProfile.imgUrl} 
                            alt="Full Profile" 
                            style={{
                                maxWidth: '100%', maxHeight: '80vh', objectFit: 'contain', 
                                borderRadius: '8px', boxShadow: '0 10px 40px rgba(0,0,0,0.5)'
                            }} 
                        />
                    </div>
                </div>
            )}
        </div>
    );
}

export default Profile;
