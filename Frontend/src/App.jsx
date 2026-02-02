import React from 'react'
import './App.css'
import Login from './Components/login.jsx'
import Register from './Components/register.jsx'
import { ToastContainer} from 'react-toastify';
import { Route, Routes } from 'react-router-dom';
import 'react-toastify/dist/ReactToastify.css';
import Home from './Components/Home.jsx';
import { VerifyUser } from './Utils/verifyuser.jsx';
import Profile from './Components/Profile.jsx';

function App() {
  return (
    <>
      <div className="p-2 w-screen h-screen flex items-center justify-center">
        <Routes>
          <Route element={<VerifyUser />}>
            <Route path="/" element={<Home/>} />
            <Route path="/profile/:id" element={<Profile/>} />
          </Route>
          
          <Route path="/login" element={<Login/>} />
          <Route path="/register" element={<Register/>} />
        </Routes>
        <ToastContainer 
          position="top-right"
          autoClose={3000}
          hideProgressBar={false}
          newestOnTop={false}
          closeOnClick
          rtl={false}
          pauseOnFocusLoss
          draggable
          pauseOnHover
          theme="dark"
        />
      </div>
    </>
  )
}

export default App
