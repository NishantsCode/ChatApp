import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import axios from 'axios';
import { toast } from 'react-toastify';
import { useAuth } from '../Context/authContext.jsx';

const Login = () => {
    const navigate = useNavigate();
    const {setAuthUser} = useAuth();
    const [userInput, setUserInput] = useState({
        username: '',
        password: ''
    });
    const [loading, setLoading] = useState(false);
    
    const handleInput = (e) => {
        setUserInput({
            ...userInput,
            [e.target.id]: e.target.value
        })
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        try {
            const response = await axios.post(`/api/auth/login`, userInput);
            const data = response.data;
            
            toast.success(data.message);
            localStorage.setItem('chatApp', JSON.stringify(data));
            setAuthUser(data);
            setLoading(false);
            navigate('/');
        } catch (error) {
            setLoading(false);
            const errorMessage = error?.response?.data?.message || "Login Failed";
            toast.error(errorMessage);
            console.log(error);
        }
    }

  return (
    <div className='flex items-center justify-center min-h-screen w-full'>
        <div className='w-full max-w-md bg-white/10 backdrop-blur-md rounded-lg shadow-2xl p-8 border border-white/20 animate-fadeIn'>
            <div className='text-center mb-8'>
                <div className='w-20 h-20 mx-auto mb-4 rounded-full bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center shadow-lg'>
                    <span className='text-4xl'>💬</span>
                </div>
                <h1 className='text-4xl font-bold text-white mb-2'>
                    Login to <span className='text-blue-400'>Chatters</span>
                </h1>
                <p className='text-gray-300 text-sm'>Welcome back! Please login to your account</p>
            </div>

            <form onSubmit={handleSubmit} className='space-y-6'>
                <div className='transform transition-all duration-200 hover:scale-[1.01]'>
                    <label className='block mb-2 text-sm font-medium text-white'>Username</label>
                    <input 
                        onChange={handleInput} 
                        id='username' 
                        value={userInput.username}
                        placeholder='Enter your username' 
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
                        placeholder='Enter your password' 
                        required 
                        className='w-full px-4 py-3 bg-white/20 border border-white/30 rounded-lg text-white placeholder-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition-all duration-200'
                    />
                </div>
                <button 
                    className='w-full bg-gradient-to-r from-blue-500 to-blue-600 hover:from-blue-600 hover:to-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl transform hover:scale-[1.02]' 
                    type='submit'
                    disabled={loading}
                >
                    {loading ? (
                        <span className='flex items-center justify-center gap-2'>
                            <div className='w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin'></div>
                            Logging in...
                        </span>
                    ) : 'Login'}
                </button>
                <div className='text-center mt-4'>
                    <p className='text-gray-300 text-sm'>
                        Don't have an account? <Link to={'/register'} className='text-blue-400 hover:text-blue-300 font-semibold transition-colors'>Register</Link>
                    </p>
                </div>
            </form>
        </div>
    </div>
  )
}

export default Login
