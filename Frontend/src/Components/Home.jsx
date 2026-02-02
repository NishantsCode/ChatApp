import React, { useState, useEffect } from 'react';
import { useAuth } from '../Context/authContext.jsx';
import SideBar from './SideBar.jsx';
import MessageContainer from './MessageContainer.jsx';
import { useSocketContext } from '../Context/socketContext.jsx';

const Home = () => {
    const {authUser} = useAuth();
    const [selectedUser, setSelectedUser] = useState(null);
    const [unreadMessages, setUnreadMessages] = useState({}); // { userId: count }
    const { socket } = useSocketContext();

    // Listen for new messages and update unread count
    useEffect(() => {
      if (!socket) return;

      const handleNewMessage = (incomingMessage) => {
        // If chat is closed or message is from different user than selected
        if (!selectedUser || incomingMessage.senderId !== selectedUser._id) {
          setUnreadMessages((prev) => ({
            ...prev,
            [incomingMessage.senderId]: (prev[incomingMessage.senderId] || 0) + 1
          }));
        }
      };

      const handleMessageRead = (data) => {
        console.log('👁️ Home - Message read:', data);
        // Clear unread count when messages are read
        if (selectedUser && data.readerId !== authUser._id) {
          setUnreadMessages((prev) => {
            const updated = { ...prev };
            delete updated[selectedUser._id];
            return updated;
          });
        }
      };

      socket.on("newMessage", handleNewMessage);
      socket.on("messageRead", handleMessageRead);

      return () => {
        socket.off("newMessage", handleNewMessage);
        socket.off("messageRead", handleMessageRead);
      };
    }, [socket, selectedUser, authUser]);

    const handleSelectUser = (user) => {
      setSelectedUser(user);
      // Clear unread count when opening chat
      setUnreadMessages((prev) => {
        const updated = { ...prev };
        delete updated[user._id];
        return updated;
      });
    };

    const handleCloseChat = () => {
      setSelectedUser(null);
    };

  return (
    <div className='flex h-screen w-full bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 p-4'>
      <div className='flex w-full max-w-7xl mx-auto h-full rounded-2xl overflow-hidden shadow-2xl bg-white/5 backdrop-blur-lg border border-white/10'>
        {/* Sidebar */}
        <div className='w-80 flex-shrink-0 border-r border-white/10'>
          <SideBar 
            onSelectUser={handleSelectUser} 
            selectedUserId={selectedUser?._id}
            unreadMessages={unreadMessages}
          />
        </div>
        
        {/* Message Container */}
        <div className='flex-1 flex flex-col'>
          <MessageContainer selectedUser={selectedUser} onClose={handleCloseChat} />
        </div>
      </div>
    </div>
  )
}

export default Home
