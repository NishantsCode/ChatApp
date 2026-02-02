import React, { createContext, useContext, useState } from "react";

// 1️⃣ Create context
export const AuthContext = createContext();

// 2️⃣ Custom hook
export const useAuth = () => {
    return useContext(AuthContext);
};

// 3️⃣ Safe localStorage read
const getStoredUser = () => {
    try {
        return JSON.parse(localStorage.getItem('chatApp'));
    } catch {
        return null;
    }
};

// 4️⃣ Context Provider
export const AuthContextProvider = ({ children }) => {
    const [authUser, setAuthUser] = useState(getStoredUser());

    return (
        <AuthContext.Provider value={{ authUser, setAuthUser }}>
            {children}
        </AuthContext.Provider>
    );
};
