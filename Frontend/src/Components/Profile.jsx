import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '../Context/authContext';
import { FaArrowLeft, FaEdit, FaKey, FaTrash, FaSave, FaTimes, FaEnvelope, FaUser, FaCalendar } from 'react-icons/fa';
import { toast } from 'react-toastify';

const Profile = () => {
    const { id } = useParams();
    const navigate = useNavigate();
    const { authUser } = useAuth();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [uploadingImage, setUploadingImage] = useState(false);
    
    // Edit mode states
    const [isEditing, setIsEditing] = useState(false);
    const [editData, setEditData] = useState({
        fullname: '',
        email: '',
        bio: '',
        profilepic: ''
    });
    
    // Password change states
    const [isChangingPassword, setIsChangingPassword] = useState(false);
    const [passwordData, setPasswordData] = useState({
        password: '',
        newPassword: '',
        cnfPassword: ''
    });

    // Check if viewing own profile
    const isOwnProfile = authUser && authUser._id === id;

    useEffect(() => {
        const fetchProfile = async () => {
            try {
                const endpoint = isOwnProfile 
                    ? '/api/profile/myprofile' 
                    : `/api/profile/${id}`;
                
                const response = await fetch(endpoint, {
                    credentials: 'include'
                });
                
                if (!response.ok) {
                    throw new Error('Failed to fetch profile');
                }
                
                const data = await response.json();
                setUser(data);
                setEditData({
                    fullname: data.fullname,
                    email: data.email,
                    bio: data.bio || '',
                    profilepic: data.profilepic
                });
            } catch (err) {
                setError(err.message);
            } finally {
                setLoading(false);
            }
        };

        fetchProfile();
    }, [id, isOwnProfile]);

    const handleUpdateProfile = async (e) => {
        e.preventDefault();
        try {
            const response = await fetch('/api/profile/myprofile/update', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(editData)
            });
            
            const data = await response.json();
            if (data.success) {
                setUser(data.user);
                setIsEditing(false);
                toast.success('Profile updated successfully!');
            } else {
                toast.error(data.message);
            }
        } catch (err) {
            toast.error('Error updating profile: ' + err.message);
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        
        if (passwordData.newPassword !== passwordData.cnfPassword) {
            toast.error('New passwords do not match!');
            return;
        }
        
        try {
            const response = await fetch('/api/profile/myprofile/update/password', {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'include',
                body: JSON.stringify(passwordData)
            });
            
            const data = await response.json();
            if (data.success) {
                toast.success('Password changed successfully! Please login again.');
                setTimeout(() => navigate('/login'), 2000);
            } else {
                toast.error(data.message);
            }
        } catch (err) {
            toast.error('Error changing password: ' + err.message);
        }
    };

    const handleDeleteAccount = async () => {
        const confirmation = window.prompt('Type "DELETE" to confirm account deletion:');
        if (confirmation !== 'DELETE') {
            toast.info('Account deletion cancelled');
            return;
        }
        
        try {
            const response = await fetch('/api/profile/myprofile/deleteprofile', {
                method: 'DELETE',
                credentials: 'include'
            });
            
            const data = await response.json();
            if (data.success) {
                toast.success('Account deleted successfully!');
                setTimeout(() => navigate('/login'), 2000);
            } else {
                toast.error(data.message);
            }
        } catch (err) {
            toast.error('Error deleting account: ' + err.message);
        }
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        if (file.size > 5 * 1024 * 1024) {
            toast.error('Image size should be less than 5MB');
            return;
        }

        setUploadingImage(true);
        const formData = new FormData();
        formData.append('profilepic', file);

        try {
            const response = await fetch('/api/profile/myprofile/upload-picture', {
                method: 'POST',
                credentials: 'include',
                body: formData
            });

            const data = await response.json();
            if (data.success) {
                setUser({ ...user, profilepic: data.profilepic });
                toast.success('Profile picture updated successfully!');
            } else {
                toast.error(data.message);
            }
        } catch (err) {
            toast.error('Error uploading image: ' + err.message);
        } finally {
            setUploadingImage(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
                <div className="flex flex-col items-center gap-4">
                    <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent"></div>
                    <p className="text-gray-400 text-lg">Loading profile...</p>
                </div>
            </div>
        );
    }
    
    if (error) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
                <div className="text-center space-y-4">
                    <div className="text-6xl">⚠️</div>
                    <p className="text-red-400 text-xl">Error: {error}</p>
                    <button 
                        onClick={() => navigate('/')}
                        className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }
    
    if (!user) {
        return (
            <div className="flex items-center justify-center min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900">
                <div className="text-center space-y-4">
                    <div className="text-6xl">👤</div>
                    <p className="text-gray-400 text-xl">User not found</p>
                    <button 
                        onClick={() => navigate('/')}
                        className="px-6 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition"
                    >
                        Go Back
                    </button>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4">
            <div className="max-w-4xl mx-auto">
                {/* Back Button */}
                <button 
                    onClick={() => navigate('/')}
                    className="flex items-center gap-2 px-4 py-2 mb-6 bg-white/10 hover:bg-white/20 backdrop-blur-sm text-white rounded-lg transition border border-white/20"
                >
                    <FaArrowLeft /> Back to Home
                </button>
                
                {/* Profile Header */}
                <div className="bg-white/10 backdrop-blur-md rounded-2xl shadow-2xl border border-white/20 overflow-hidden">
                    {/* Cover Section */}
                    <div className="h-32 bg-gradient-to-r from-blue-500 to-purple-600"></div>
                    
                    {/* Profile Info */}
                    <div className="px-8 pb-8">
                        <div className="flex flex-col md:flex-row gap-6 -mt-16">
                            {/* Profile Picture */}
                            <div className="flex-shrink-0 relative group">
                                <img 
                                    src={user.profilepic} 
                                    alt={user.username}
                                    className="w-32 h-32 rounded-full border-4 border-gray-900 shadow-xl object-cover"
                                />
                                {isOwnProfile && (
                                    <label className="absolute inset-0 w-32 h-32 rounded-full bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer flex items-center justify-center">
                                        <div className="text-center text-white">
                                            {uploadingImage ? (
                                                <div className="animate-spin rounded-full h-8 w-8 border-2 border-white border-t-transparent mx-auto"></div>
                                            ) : (
                                                <>
                                                    <span className="text-2xl">📷</span>
                                                    <p className="text-xs mt-1">Change</p>
                                                </>
                                            )}
                                        </div>
                                        <input 
                                            type="file" 
                                            accept="image/*"
                                            onChange={handleImageUpload}
                                            className="hidden"
                                            disabled={uploadingImage}
                                        />
                                    </label>
                                )}
                            </div>
                            
                            {/* User Details */}
                            <div className="flex-1 mt-16 md:mt-4">
                                <h1 className="text-3xl font-bold text-white mb-2">{user.fullname}</h1>
                                <p className="text-gray-400 text-lg mb-4">@{user.username}</p>
                                
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                                    <div className="flex items-center gap-2 text-gray-300">
                                        <FaEnvelope className="text-blue-400" />
                                        <span>{user.email}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-gray-300">
                                        <FaUser className="text-purple-400" />
                                        <span className="capitalize">{user.gender}</span>
                                    </div>
                                    <div className="flex items-center gap-2 text-gray-300">
                                        <FaCalendar className="text-green-400" />
                                        <span>Joined {new Date(user.createdAt).toLocaleDateString()}</span>
                                    </div>
                                </div>
                                
                                {user.bio && (
                                    <div className="bg-white/5 rounded-lg p-4 border border-white/10">
                                        <p className="text-gray-300">{user.bio}</p>
                                    </div>
                                )}
                            </div>
                        </div>
                    </div>
                </div>

                {/* Own Profile Controls */}
                {isOwnProfile && (
                    <div className="mt-6 space-y-4">
                        {/* Edit Profile Section */}
                        <div className="bg-white/10 backdrop-blur-md rounded-2xl shadow-xl border border-white/20 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                                    <FaEdit className="text-blue-400" /> Edit Profile
                                </h2>
                                <button 
                                    onClick={() => setIsEditing(!isEditing)}
                                    className="px-4 py-2 bg-blue-500 hover:bg-blue-600 text-white rounded-lg transition flex items-center gap-2"
                                >
                                    {isEditing ? <><FaTimes /> Cancel</> : <><FaEdit /> Edit</>}
                                </button>
                            </div>
                            
                            {isEditing && (
                                <form onSubmit={handleUpdateProfile} className="space-y-4">
                                    <div>
                                        <label className="block text-white font-medium mb-2">Full Name</label>
                                        <input 
                                            type="text" 
                                            value={editData.fullname}
                                            onChange={(e) => setEditData({...editData, fullname: e.target.value})}
                                            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-white font-medium mb-2">Email</label>
                                        <input 
                                            type="email" 
                                            value={editData.email}
                                            onChange={(e) => setEditData({...editData, email: e.target.value})}
                                            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-white font-medium mb-2">Bio</label>
                                        <textarea 
                                            value={editData.bio}
                                            onChange={(e) => setEditData({...editData, bio: e.target.value})}
                                            rows="3"
                                            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition resize-none"
                                            placeholder="Tell us about yourself..."
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-white font-medium mb-2">Profile Picture URL</label>
                                        <input 
                                            type="text" 
                                            value={editData.profilepic}
                                            onChange={(e) => setEditData({...editData, profilepic: e.target.value})}
                                            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                                        />
                                    </div>
                                    <button 
                                        type="submit" 
                                        className="w-full px-6 py-3 bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
                                    >
                                        <FaSave /> Save Changes
                                    </button>
                                </form>
                            )}
                        </div>

                        {/* Change Password Section */}
                        <div className="bg-white/10 backdrop-blur-md rounded-2xl shadow-xl border border-white/20 p-6">
                            <div className="flex items-center justify-between mb-4">
                                <h2 className="text-2xl font-bold text-white flex items-center gap-2">
                                    <FaKey className="text-yellow-400" /> Change Password
                                </h2>
                                <button 
                                    onClick={() => setIsChangingPassword(!isChangingPassword)}
                                    className="px-4 py-2 bg-yellow-500 hover:bg-yellow-600 text-white rounded-lg transition flex items-center gap-2"
                                >
                                    {isChangingPassword ? <><FaTimes /> Cancel</> : <><FaKey /> Change</>}
                                </button>
                            </div>
                            
                            {isChangingPassword && (
                                <form onSubmit={handleChangePassword} className="space-y-4">
                                    <div>
                                        <label className="block text-white font-medium mb-2">Current Password</label>
                                        <input 
                                            type="password" 
                                            value={passwordData.password}
                                            onChange={(e) => setPasswordData({...passwordData, password: e.target.value})}
                                            required
                                            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-white font-medium mb-2">New Password</label>
                                        <input 
                                            type="password" 
                                            value={passwordData.newPassword}
                                            onChange={(e) => setPasswordData({...passwordData, newPassword: e.target.value})}
                                            required
                                            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition"
                                        />
                                    </div>
                                    <div>
                                        <label className="block text-white font-medium mb-2">Confirm New Password</label>
                                        <input 
                                            type="password" 
                                            value={passwordData.cnfPassword}
                                            onChange={(e) => setPasswordData({...passwordData, cnfPassword: e.target.value})}
                                            required
                                            className="w-full px-4 py-3 bg-white/10 border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-yellow-500 transition"
                                        />
                                    </div>
                                    <button 
                                        type="submit" 
                                        className="w-full px-6 py-3 bg-gradient-to-r from-yellow-500 to-yellow-600 hover:from-yellow-600 hover:to-yellow-700 text-white font-semibold rounded-lg transition flex items-center justify-center gap-2"
                                    >
                                        <FaKey /> Change Password
                                    </button>
                                </form>
                            )}
                        </div>

                        {/* Delete Account Section */}
                        <div className="bg-red-500/10 backdrop-blur-md rounded-2xl shadow-xl border border-red-500/30 p-6">
                            <h2 className="text-2xl font-bold text-red-400 flex items-center gap-2 mb-3">
                                <FaTrash /> Danger Zone
                            </h2>
                            <p className="text-gray-300 mb-4">
                                Once you delete your account, there is no going back. Please be certain.
                            </p>
                            <button 
                                onClick={handleDeleteAccount}
                                className="px-6 py-3 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition flex items-center gap-2"
                            >
                                <FaTrash /> Delete Account
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Profile;
