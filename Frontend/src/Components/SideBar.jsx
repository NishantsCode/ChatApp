import React, { useState, useEffect } from "react";
import { FaSearch, FaTimes, FaSignOutAlt } from "react-icons/fa";
import axios from "axios";
import { toast } from "react-toastify";
import { useAuth } from "../Context/authContext.jsx";
import { useNavigate } from "react-router-dom";
import { useSocketContext } from "../Context/socketContext.jsx";

const SideBar = ({ onSelectUser, selectedUserId, unreadMessages = {} }) => {
  const { authUser, setAuthUser } = useAuth();
  const navigate = useNavigate();
  const [searchInput, setSearchInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [searchResult, setSearchResult] = useState([]);
  const [chatUser, setChatUser] = useState([]);
  const { onlineUser } = useSocketContext();

  // Helper function to check if a user is online
  const isUserOnline = (userId) => {
    return onlineUser.includes(userId);
  };

  useEffect(() => {
    const fetchChats = async () => {
      try {
        setLoading(true);
        const chats = await axios.get(`/api/user/currentchatters`);
        const data = chats.data;
        
        // Fetch last message for each user to sort by most recent
        const usersWithMessages = await Promise.all(
          data.map(async (user) => {
            try {
              const messages = await axios.get(`/api/message/${user._id}`);
              const lastMessage = messages.data[messages.data.length - 1];
              return { ...user, lastMessageTime: lastMessage?.createdAt || null };
            } catch (error) {
              return { ...user, lastMessageTime: null };
            }
          })
        );
        
        // Sort by most recent message
        const sortedUsers = usersWithMessages.sort((a, b) => {
          if (!a.lastMessageTime && !b.lastMessageTime) return 0;
          if (!a.lastMessageTime) return 1;
          if (!b.lastMessageTime) return -1;
          return new Date(b.lastMessageTime) - new Date(a.lastMessageTime);
        });
        
        setLoading(false);
        setChatUser(sortedUsers);
      } catch (error) {
        setLoading(false);
        console.log(error);
        toast.error(error?.response?.data?.message || "Failed to load chats");
      }
    };
    fetchChats();
  }, []);

  const handleSearchSubmit = async (e) => {
    e.preventDefault();
    if (!searchInput.trim()) {
      toast.info("Please enter a search term");
      return;
    }
    
    setLoading(true);
    try {
      const search = await axios.get(`/api/user/search?search=${searchInput}`);
      const data = search.data;
      setLoading(false);
      
      if (data.length === 0) {
        toast.info("No user found");
      } else {
        setSearchResult(data);
      }
    } catch (error) {
      setLoading(false);
      console.log(error);
      toast.error(error?.response?.data?.message || "Search failed");
    }
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setSearchResult([]);
  };

  const handleUserClick = (user) => {
    if (onSelectUser) {
      onSelectUser(user);
    }
  };

  const handleLogout = async () => {
    const logOutConfirmation = window.prompt("Enter username to confirm logout");
    if(logOutConfirmation === authUser.username){
      try {
        const response = await axios.post('/api/auth/logout');
        toast.success(response.data.message);
        localStorage.removeItem('chatApp');
        setAuthUser(null);
        navigate('/login');
        } catch (error) {
          toast.error(error?.response?.data?.message || "Logout failed");
      }
    }
    else if(logOutConfirmation !== authUser.username){
      toast.info("Type User Name correctly")
    }
    else{
      toast.info("Logout Cancelled")
    }
    
  };
  console.log(searchResult)
  return (
    <div className="h-full w-full flex flex-col bg-white/5 backdrop-blur-sm border-r border-white/10">
      {/* Header Section */}
      <div className="p-4 border-b border-white/10">
        <div className="flex items-center justify-between gap-3 mb-3">
          {/* Profile Picture */}
          <div className="flex items-center gap-3">
            <img
              onClick={() => navigate(`/profile/${authUser?._id}`)}
              src={authUser?.profilepic}
              alt="Profile"
              className="h-12 w-12 rounded-full border-2 border-white/20 hover:border-blue-400 cursor-pointer transition object-cover"
            />
            <div className="flex-1">
              <p className="text-white font-semibold text-sm truncate">
                {authUser?.fullname}
              </p>
              <p className="text-gray-400 text-xs truncate">
                @{authUser?.username}
              </p>
            </div>
          </div>

          {/* Logout Button */}
          <button
            onClick={handleLogout}
            className="p-2 hover:bg-red-500/20 rounded-lg transition group"
            title="Logout"
          >
            <FaSignOutAlt className="text-gray-400 group-hover:text-red-400 transition" />
          </button>
        </div>

        {/* Search Form */}
        <form
          onSubmit={handleSearchSubmit}
          className="flex items-center bg-white/10 rounded-full px-3 py-2 border border-white/20 focus-within:border-blue-400 transition"
        >
          <input
            type="text"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search users..."
            className="flex-1 bg-transparent outline-none text-white placeholder-gray-400 text-sm"
          />
          {searchInput && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="mr-2 p-1 hover:bg-white/10 rounded-full transition"
            >
              <FaTimes className="text-gray-400 text-xs" />
            </button>
          )}
          <button
            type="submit"
            disabled={loading}
            className="p-2 bg-blue-500 hover:bg-blue-600 rounded-full transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FaSearch className="text-white text-sm" />
          </button>
        </form>
      </div>

      {/* Content Section */}
      <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-white/20 scrollbar-track-transparent">
        {searchResult.length > 0 ? (
          /* Search Results */
          <div className="p-2">
            <div className="flex items-center justify-between mb-2 px-3 py-2">
              <span className="text-gray-400 text-xs font-semibold uppercase">
                Search Results ({searchResult.length})
              </span>
              <button
                onClick={handleClearSearch}
                className="text-xs text-blue-400 hover:text-blue-300 transition"
              >
                Clear
              </button>
            </div>
            {searchResult.map((user) => (
              <div
                key={user._id}
                onClick={() => handleUserClick(user)}
                className={`flex items-center gap-3 p-3 mx-2 mb-1 rounded-lg cursor-pointer transition-all hover:bg-white/10 ${
                  selectedUserId === user._id
                    ? "bg-blue-500/20 border border-blue-400/50"
                    : "border border-transparent"
                }`}
              >
                <div className="relative">
                  <img
                    src={user.profilepic}
                    alt={user.username}
                    className="w-12 h-12 rounded-full object-cover border-2 border-white/20 hover:border-blue-400 transition-all duration-200"
                  />
                  {isUserOnline(user._id) && (
                    <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-gray-900 rounded-full">
                      <span className="absolute inset-0 bg-green-500 rounded-full animate-ping opacity-75"></span>
                    </span>
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-white truncate">
                    {user.fullname}
                  </p>
                  <p className="text-sm text-gray-400 truncate">
                    @{user.username}
                  </p>
                </div>
                {unreadMessages[user._id] > 0 && (
                  <div className="flex-shrink-0 min-w-[24px] h-6 px-2 bg-green-500 rounded-full flex items-center justify-center">
                    <span className="text-xs font-bold text-white">
                      {unreadMessages[user._id] > 99 ? '99+' : unreadMessages[user._id]}
                    </span>
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          /* Chat Users List */
          <div className="p-2">
            {loading ? (
              <div className="flex flex-col items-center justify-center h-full py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
                <p className="text-gray-400 text-sm mt-4">Loading chats...</p>
              </div>
            ) : chatUser.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full py-12 px-4 text-center">
                <div className="w-20 h-20 mb-4 rounded-full bg-white/5 flex items-center justify-center">
                  <FaSearch className="text-4xl text-gray-500" />
                </div>
                <h2 className="text-xl font-bold text-white mb-2">
                  No Conversations Yet
                </h2>
                <p className="text-gray-400 text-sm">
                  Search for users to start chatting
                </p>
              </div>
            ) : (
              <>
                <div className="mb-2 px-3 py-2 text-gray-400 text-xs font-semibold uppercase">
                  Recent Chats ({chatUser.length})
                </div>
                {chatUser.map((user) => (
                  <div
                    key={user._id}
                    onClick={() => handleUserClick(user)}
                    className={`flex items-center gap-3 p-3 mx-2 mb-1 rounded-lg cursor-pointer transition-all hover:bg-white/10 ${
                      selectedUserId === user._id
                        ? "bg-blue-500/20 border border-blue-400/50"
                        : "border border-transparent"
                    }`}
                  >
                    <div className="relative">
                      <img
                        src={user.profilepic}
                        alt={user.username}
                        className="w-12 h-12 rounded-full object-cover border-2 border-white/20 hover:border-blue-400 transition-all duration-200"
                      />
                      {isUserOnline(user._id) && (
                        <span className="absolute bottom-0 right-0 w-3.5 h-3.5 bg-green-500 border-2 border-gray-900 rounded-full">
                          <span className="absolute inset-0 bg-green-500 rounded-full animate-ping opacity-75"></span>
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-white truncate">
                        {user.fullname}
                      </p>
                      <p className="text-sm text-gray-400 truncate">
                        @{user.username}
                      </p>
                    </div>
                    {unreadMessages[user._id] > 0 && (
                      <div className="flex-shrink-0 min-w-[24px] h-6 px-2 bg-green-500 rounded-full flex items-center justify-center animate-pulse">
                        <span className="text-xs font-bold text-white">
                          {unreadMessages[user._id] > 99 ? '99+' : unreadMessages[user._id]}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SideBar;
