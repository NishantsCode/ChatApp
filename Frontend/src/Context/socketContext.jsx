import React, { useState, useEffect, createContext, useContext } from 'react';
import io from 'socket.io-client'
import {useAuth} from "./authContext"

export const SocketContext = createContext();

export const useSocketContext = () =>{
    return useContext(SocketContext);
}

export const SocketContextProvider = ({children}) =>{
    const [socket, setSocket] = useState(null);
    const [onlineUser, setOnlineUser] = useState([]);
    const {authUser} = useAuth();

    useEffect(() =>{
        if(authUser){
            const newSocket = io("http://localhost:3000/", {
                query: {
                    userId: authUser?._id,
                }
            })
            
            newSocket.on("connect", () => {
                console.log("✅ Socket connected:", newSocket.id);
            });
            
            newSocket.on("connect_error", (error) => {
                console.error("❌ Socket connection error:", error);
            });
            
            newSocket.on("getOnlineUsers", (users) =>{
                console.log("👥 Online users updated:", users);
                setOnlineUser(users);
            });
            
            setSocket(newSocket);
            
            return ()=> {
                console.log("🔌 Socket disconnecting");
                newSocket.close();
            }
        }
        else{
            if(socket){
                socket.close();
                setSocket(null);
            }
        }
    }, [authUser]);
    return (
        <SocketContext.Provider value =  {{socket, onlineUser}}>
            {children}
        </SocketContext.Provider>
    )
}