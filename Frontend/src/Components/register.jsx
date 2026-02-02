import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios';
import { toast } from 'react-toastify';
import { useAuth } from '../Context/authContext.jsx';

const Register = () => {
    const navigate = useNavigate();
    const {setAuthUser} = useAuth();
    const [userInput, setUserInput] = useState({
        fullname: '',
        username: '',
        email: '',
        password: '',
        confirmPassword: '',
        gender: ''
    });
    const [profileImage, setProfileImage] = useState(null);
    const [imagePreview, setImagePreview] = useState(null);
    const [loading, setLoading] = useState(false);
    
    const handleInput = (e) => {
        setUserInput({
            ...userInput,
            [e.target.id]: e.target.value
        })
    }

    const handleGenderChange = (selectedGender) => {
        setUserInput({
            ...userInput,
            gender: selectedGender
        })
    }

    const handleImageChange = (e) => {
        const file = e.target.files[0];
        if (file) {
            if (file.size > 5 * 1024 * 1024) { // 5MB limit
                toast.error("Image size should be less than 5MB");
                return;
            }
            setProfileImage(file);
            setImagePreview(URL.createObjectURL(file));
        }
    }

    const handleRemoveImage = () => {
        setProfileImage(null);
        setImagePreview(null);
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        
        if (userInput.password !== userInput.confirmPassword) {
            toast.error("Passwords do not match");
            return;
        }

        setLoading(true);
        try {
            // Create FormData to handle both text and file data
            const formData = new FormData();
            formData.append('fullname', userInput.fullname);
            formData.append('username', userInput.username);
            formData.append('email', userInput.email);
            formData.append('password', userInput.password);
            formData.append('gender', userInput.gender);
            
            // Add profile image if selected
            if (profileImage) {
                formData.append('profilepic', profileImage);
            }
            
            const response = await axios.post(`/api/auth/register`, formData, {
                headers: {
                    'Content-Type': 'multipart/form-data'
                }
            });
            
            const data = response.data;
            
            toast.success(data.message);
            localStorage.setItem('chatApp', JSON.stringify(data));
            setAuthUser(data);
            setLoading(false);
            navigate('/');
        } catch (error) {
            setLoading(false);
            const errorMessage = error?.response?.data?.message || "Registration Failed";
            toast.error(errorMessage);
            console.log(error);
        }
    }

  return (
    <div className='flex items-center justify-center min-h-screen w-full py-8'>
        <div className='w-full max-w-md bg-white/10 backdrop-blur-md rounded-lg shadow-2xl p-8 border border-white/20 animate-fadeIn'>
            <div className='text-center mb-6'>
                <div className='w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg'>
                    <span className='text-4xl'>🚀</span>
                </div>
                <h1 className='text-4xl font-bold text-white mb-2'>
                    Join <span className='text-blue-400'>Chatters</span>
                </h1>
                <p className='text-gray-300 text-sm'>Create your account to start chatting</p>
            </div>

            <form onSubmit={handleSubmit} className='space-y-4'>
                {/* Profile Picture Upload */}
                <div className='flex flex-col items-center mb-4'>
                    <label className='block mb-2 text-sm font-medium text-white text-center'>
                        Profile Picture (Optional)
                    </label>
                    <div className='relative'>
                        {imagePreview ? (
                            <div className='relative'>
                                <img 
                                    src={imagePreview} 
                                    alt="Preview" 
                                    className='w-24 h-24 rounded-full object-cover border-4 border-blue-500 shadow-lg'
                                />
                                <button
                                    type='button'
                                    onClick={handleRemoveImage}
                                    className='absolute -top-2 -right-2 bg-red-500 hover:bg-red-600 text-white rounded-full w-8 h-8 flex items-center justify-center transition'
                                >
                                    ✕
                                </button>
                            </div>
                        ) : (
                            <label className='w-24 h-24 rounded-full bg-white/20 border-2 border-dashed border-white/40 hover:border-blue-400 flex items-center justify-center cursor-pointer transition group'>
                                <div className='text-center'>
                                    <span className='text-3xl group-hover:scale-110 transition-transform inline-block'>📷</span>
                                    <p className='text-xs text-gray-300 mt-1'>Upload</p>
                                </div>
                                <input 
                                    type='file' 
                                    accept='image/*'
                                    onChange={handleImageChange}
                                    className='hidden'
                                />
                            </label>
                        )}
                    </div>
                    <p className='text-xs text-gray-400 mt-2'>Max size: 5MB</p>
                </div>

                <div className='transform transition-all duration-200 hover:scale-[1.01]'>
                    <label className='block mb-2 text-sm font-medium text-white'>Full Name</label>
                    <input 
                        onChange={handleInput} 
                        id='fullname' 
                        value={userInput.fullname}
                        placeholder='Enter your full name' 
                        required 
                        className='w-full px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all duration-200'
                    />
                </div>

                <div className='transform transition-all duration-200 hover:scale-[1.01]'>
                    <label className='block mb-2 text-sm font-medium text-white'>Username</label>
                    <input 
                        onChange={handleInput} 
                        id='username' 
                        value={userInput.username}
                        placeholder='Choose a username' 
                        required 
                        className='w-full px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all duration-200'
                    />
                </div>

                <div className='transform transition-all duration-200 hover:scale-[1.01]'>
                    <label className='block mb-2 text-sm font-medium text-white'>Email</label>
                    <input 
                        onChange={handleInput} 
                        id='email' 
                        type='email'
                        value={userInput.email}
                        placeholder='Enter your email' 
                        required 
                        className='w-full px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all duration-200'
                    />
                </div>

                <div className='transform transition-all duration-200 hover:scale-[1.01]'>
                    <label className='block mb-2 text-sm font-medium text-white'>Password</label>
                    <input 
                        onChange={handleInput} 
                        id='password' 
                        type='password'
                        value={userInput.password}
                        placeholder='Create a password' 
                        required 
                        className='w-full px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all duration-200'
                    />
                </div>

                <div className='transform transition-all duration-200 hover:scale-[1.01]'>
                    <label className='block mb-2 text-sm font-medium text-white'>Confirm Password</label>
                    <input 
                        onChange={handleInput} 
                        id='confirmPassword' 
                        type='password'
                        value={userInput.confirmPassword}
                        placeholder='Confirm your password' 
                        required 
                        className='w-full px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all duration-200'
                    />
                </div>

                <div>
                    <label className='block mb-3 text-sm font-medium text-white'>Gender</label>
                    <div className='flex gap-4'>
                        <label className='flex items-center cursor-pointer group'>
                            <input 
                                type='radio' 
                                name='gender' 
                                value='male'
                                checked={userInput.gender === 'male'}
                                onChange={() => handleGenderChange('male')}
                                required
                                className='w-4 h-4 text-blue-500 bg-white/20 border-white/30 focus:ring-blue-400 cursor-pointer'
                            />
                            <span className='ml-2 text-white group-hover:text-blue-300 transition-colors'>Male</span>
                        </label>
                        <label className='flex items-center cursor-pointer group'>
                            <input 
                                type='radio' 
                                name='gender' 
                                value='female'
                                checked={userInput.gender === 'female'}
                                onChange={() => handleGenderChange('female')}
                                required
                                className='w-4 h-4 text-blue-500 bg-white/20 border-white/30 focus:ring-blue-400 cursor-pointer'
                            />
                            <span className='ml-2 text-white group-hover:text-blue-300 transition-colors'>Female</span>
                        </label>
                    </div>
                </div>

                <button 
                    className='w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed mt-6 shadow-lg hover:shadow-xl transform hover:scale-[1.02]' 
                    type='submit'
                    disabled={loading}
                >
                    {loading ? (
                        <span className='flex items-center justify-center gap-2'>
                            <div className='w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin'></div>
                            Creating Account...
                        </span>
                    ) : 'Register'}
                </button>

                <div className='text-center mt-4'>
                    <p className='text-gray-300 text-sm'>
                        Already have an account? <Link to={'/login'} className='text-blue-400 hover:text-blue-300 font-semibold transition-colors'>Login</Link>
                    </p>
                </div>
            </form>
        </div>
    </div>
  )
}

export default Register
