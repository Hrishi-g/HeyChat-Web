import { useState, useEffect, useRef } from "react";
import axios from "axios";
import { useNavigate } from "react-router-dom";
import "./Home.css";
import api from "../../api/api";

function Home() {
    const navigate = useNavigate();
    const [selectedUser, setSelectedUser] = useState(null);
    const [selectedUserNameMOb,setselectedUserNameMOb] = useState(null);
    const [messages, setMessages] = useState([]);
    const [chats, setChats] = useState([]);
    const socketRef = useRef(null);
    const [myMobileNo, setMyMobileNo] = useState("");
    const [myName, setMyName] = useState("");
    const [typedMsg, setTypedMsg] = useState("");
    const[searchMob,setSearchMob] = useState("");
    const [searchResult, setSearchResult] = useState(null);
    const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);

    const selectedUserRef = useRef(null);
    const myMobileNoRef = useRef("");
    const chatEndRef = useRef(null);
    const textareaRef = useRef(null);

    useEffect(() => {
        selectedUserRef.current = selectedUser;
    }, [selectedUser]);

    useEffect(() => {
        console.log("searchResult changed:", searchResult);
    }, [searchResult]);

    useEffect(() => {
        const timer = setTimeout(() => {
            chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 80);
        return () => clearTimeout(timer);
    }, [messages]);
    useEffect(() => {
        const establishWsConnection = async () => {
            try {
                // Fetch logged-in user details to get myMobileNo
                let meRes;
                try {
                    meRes = await api.get("/user/me");
                } catch (authErr) {
                    console.error("User not authenticated, redirecting to login:", authErr);
                    navigate("/");
                    return;
                }
                console.log("Me res data: ", meRes.data);
                setMyMobileNo(meRes.data.mblNo);
                setMyName(meRes.data.name);
                myMobileNoRef.current = meRes.data.mblNo;
                console.log("My mobile number:", meRes.data.mblNo);

                // 1. Fetch all user chats first
                try {
                    const chatRes = await api.get("/user/allHomeChats");
                    const sortedChats = (chatRes.data || []).sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime));
                    setChats(sortedChats);
                    console.log("Loaded home chats:", sortedChats);
                } catch (chatErr) {
                    console.error("Failed to load initial chats:", chatErr);
                }

                // 2. Fetch the one-time ticket
                const res = await api.post("/secure/ws-ticket");
                const ticket = res.data;
                console.log("One-time ticket acquired:", ticket);

                // 3. Open WebSocket connection
                const ws = new WebSocket(`${import.meta.env.VITE_BE_WS_URL}/chat?ticket=${ticket}`);
                socketRef.current = ws;

                ws.onopen = () => {
                    console.log("WebSocket connection established successfully");
                };

                ws.onmessage = (event) => {
                    console.log("Received WebSocket message:", event.data);
                    try {
                        const data = JSON.parse(event.data);
                        if (data.type === "CHAT") {
                            const activeUser = selectedUserRef.current;
                            // Only append if this message belongs to the currently active conversation
                            if (activeUser && (data.sender === activeUser || data.receiver === activeUser)) {
                                setMessages((prev) => {
                                    const pendingIdx = prev.findIndex(
                                        (m) => m.sender === data.sender &&
                                               m.receiver === data.receiver &&
                                               m.msg === data.message &&
                                               m.status === "PENDING"
                                    );
                                    if (pendingIdx > -1) {
                                        const updated = [...prev];
                                        updated[pendingIdx] = {
                                            ...updated[pendingIdx],
                                            sentTime: new Date(data.timeStamp).toISOString(),
                                            status: data.status
                                        };
                                        return updated;
                                    } else {
                                        return [
                                            ...prev,
                                            {
                                                sender: data.sender,
                                                receiver: data.receiver,
                                                msg: data.message,
                                                sentTime: new Date(data.timeStamp).toISOString(),
                                                status: data.status
                                            }
                                        ];
                                    }
                                });

                                // Auto-read if we are currently looking at this sender's chat
                                if (data.sender === activeUser && ws.readyState === WebSocket.OPEN) {
                                    ws.send(JSON.stringify({
                                        type: "READ",
                                        sender: myMobileNoRef.current,
                                        receiver: data.sender
                                    }));
                                }
                            }

                            // Update the chat list, move the chat to the top, and sort by lastMessageTime descending
                            setChats((prevChats) => {
                                const otherUser = data.sender === myMobileNoRef.current ? data.receiver : data.sender;
                                const existingChatIndex = prevChats.findIndex((c) => c.chatUser === otherUser);
                                
                                let updatedChat;
                                let remainingChats = [];

                                if (existingChatIndex > -1) {
                                    const existingChat = prevChats[existingChatIndex];
                                    updatedChat = {
                                        ...existingChat,
                                        lastMsg: data.message,
                                        lastMessageTime: data.timeStamp,
                                        status: data.status
                                    };
                                    remainingChats = prevChats.filter((_, idx) => idx !== existingChatIndex);
                                } else {
                                    // In case this is a new message from a new contact not yet in home chats list
                                    updatedChat = {
                                        chatUser: otherUser,
                                        chatUserName: otherUser,
                                        lastMsg: data.message,
                                        lastMessageTime: data.timeStamp,
                                        status: data.status
                                    };
                                    remainingChats = prevChats;
                                }

                                const newChats = [updatedChat, ...remainingChats];
                                return newChats.sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime));
                            });
                        } else if (data.type === "STATUS_UPDATE") {
                            const activeUser = selectedUserRef.current;
                            if (activeUser === data.receiver) {
                                setMessages((prev) =>
                                    prev.map((m) =>
                                        m.receiver === data.receiver && (m.status === "SENT" || m.status === "DELIVERED" || !m.status)
                                            ? { ...m, status: data.status }
                                            : m
                                    )
                                );
                            }
                            setChats((prevChats) =>
                                prevChats.map((c) =>
                                    c.chatUser === data.receiver
                                        ? { ...c, status: data.status }
                                        : c
                                )
                            );
                        }
                    } catch (e) {
                        console.error("Error parsing WebSocket message:", e);
                    }
                };

                ws.onerror = (error) => {
                    console.error("WebSocket error:", error);
                };

                ws.onclose = (event) => {
                    console.log("WebSocket connection closed:", event);
                };
            } catch (err) {
                console.error("Failed to load chats or establish WebSocket connection:", err);
            }
        };

        establishWsConnection();

        return () => {
            if (socketRef.current) {
                console.log("Closing WebSocket connection on unmount");
                socketRef.current.close();
            }
        };
    }, []);

    const handleLogout = () => {
        setShowLogoutConfirm(true);
    };

    const executeLogout = async () => {
        try {
            if (socketRef.current) {
                console.log("Closing WebSocket connection on logout");
                socketRef.current.close();
            }
            await api.post("/auth/logout");
        } catch (err) {
            console.error("Logout failed:", err);
        } finally {
            // Clear XSRF-TOKEN cookie (non-HttpOnly)
            document.cookie = "XSRF-TOKEN=; path=/; max-age=0; SameSite=None; Secure";
            navigate("/");
        }
    };

    const formatLastMessageTime = (timestamp) => {
    const messageDate = new Date(timestamp);
    const now = new Date();

    const isToday =
        messageDate.getDate() === now.getDate() &&
        messageDate.getMonth() === now.getMonth() &&
        messageDate.getFullYear() === now.getFullYear();

    if (isToday) {
        return messageDate.toLocaleTimeString([], {
            hour: "numeric",
            minute: "2-digit",
            hour12: true,
        });
    }

    return messageDate.toLocaleDateString("en-GB", {
        day: "2-digit",
        month: "2-digit",
        year: "2-digit",
    });
};

    const formatMessageTime = (isoString) => {
        if (!isoString) return "";
        try {
            const date = new Date(isoString);
            return date.toLocaleTimeString([], {
                hour: "numeric",
                minute: "2-digit",
                hour12: true,
            });
        } catch (e) {
            return "";
        }
    };

    const getDateSeparatorText = (isoString) => {
        if (!isoString) return "";
        try {
            const date = new Date(isoString);
            const today = new Date();
            const yesterday = new Date();
            yesterday.setDate(today.getDate() - 1);

            const isSameDay = (d1, d2) =>
                d1.getDate() === d2.getDate() &&
                d1.getMonth() === d2.getMonth() &&
                d1.getFullYear() === d2.getFullYear();

            if (isSameDay(date, today)) {
                return "Today";
            } else if (isSameDay(date, yesterday)) {
                return "Yesterday";
            } else {
                return date.toLocaleDateString("en-GB", {
                    day: "2-digit",
                    month: "long",
                    year: "numeric",
                });
            }
        } catch (e) {
            return "";
        }
    };

    const getChats = async (chat) => {
        setSelectedUser(chat.chatUser);
        if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
            socketRef.current.send(JSON.stringify({
                type: "READ",
                sender: myMobileNoRef.current || myMobileNo,
                receiver: chat.chatUser
            }));
        }
        try {
            const res = await api.post("/user/chats", {
                receiver: chat.chatUser
            });
            setMessages(res.data);
        } catch (err) {
            console.log(err);
        }
    };
    
    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    const sendMessage = (e) => {
        if (e) e.preventDefault();
        const cleanMsg = typedMsg.trim();
        if (!cleanMsg || !selectedUser || !socketRef.current) return;

        const payload = {
            type: "CHAT",
            sender: myMobileNo,
            receiver: selectedUser,
            message: cleanMsg
        };

        // Optimistically append local pending message
        const localMsg = {
            sender: myMobileNo,
            receiver: selectedUser,
            msg: cleanMsg,
            sentTime: new Date().toISOString(),
            status: "PENDING"
        };
        setMessages((prev) => [...prev, localMsg]);

        if (socketRef.current.readyState === WebSocket.OPEN) {
            socketRef.current.send(JSON.stringify(payload));
            setTypedMsg("");
            if (textareaRef.current) {
                textareaRef.current.style.height = "auto";
            }
        } else {
            console.error("WebSocket is not open. Current state:", socketRef.current.readyState);
        }
    };

    const searchNewUser = async (e) => {
        if(e) e.preventDefault();
        if (!searchMob.trim()) return;
        try {
            const res = await api.post("/user/getNewUser", {
                receiver: searchMob
            });
            setSearchResult(res.data || { notFound: true });
        } catch (err) {
            console.error("Search error:", err);
            setSearchResult({ notFound: true });
        }
    };

    const handleStartChat = async (user) => {
        try {
            // Check if they are already in the chats sidebar
            const exists = chats.some((c) => c.chatUser === user.mblNo);
            
            if (!exists) {
                // Add them to the sidebar at the top
                const newChat = {
                    chatUser: user.mblNo,
                    chatUserName: user.name,
                    lastMsg: "",
                    lastMessageTime: new Date().toISOString()
                };
                setChats((prev) => [newChat, ...prev]);
            }
            
            // Select this user and fetch chats
            setSelectedUser(user.mblNo);
            setselectedUserNameMOb(user.name);
            
            // Fetch chats for this user
            const chatRes = await api.post("/user/chats", {
                receiver: user.mblNo
            });
            setMessages(chatRes.data);
            setSearchResult(null); // Close the modal
            setSearchMob(""); // Clear the search input
        } catch (err) {
            console.error("Error starting chat:", err);
        }
    };;

    return (
        <div className={`home-container ${selectedUser ? "chat-open" : ""}`}>
            {/* Left-most vertical app sidebar */}
            <div className="app-sidebar">
                <div className="sidebar-top-icons">
                    <div className="sidebar-profile-avatar" title={myName}>
                        {myName.charAt(0).toUpperCase()}
                        <div className="online-dot-sidebar"></div>
                    </div>
                    <div className="sidebar-icon active" title="Chats">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                    </div>
                    <div className="sidebar-icon" title="Groups">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                    </div>
                    <div className="sidebar-icon" title="Status">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/></svg>
                    </div>
                    <div className="sidebar-icon" title="Calls">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                    </div>
                    <div className="sidebar-icon" title="Contacts">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/><path d="M12 11c1.66 0 3-1.34 3-3s-1.34-3-3-3-3 1.34-3 3 1.34 3 3 3z"/><path d="M6 18c0-2 4-3 6-3s6 1 6 3"/></svg>
                    </div>
                </div>
                <div className="sidebar-bottom-icons">
                    <div className="sidebar-icon" title="Settings">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.5 1z"/></svg>
                    </div>
                    <div className="sidebar-icon" title="Logout" onClick={handleLogout}>
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
                    </div>
                </div>
            </div>

            {searchResult && (
                <div className="searchUser-overlay" onClick={() => setSearchResult(null)}>
                    <div className="searchUser-card" onClick={(e) => e.stopPropagation()}>
                        {searchResult.mblNo ? (
                            <>
                                <div className="search-profile-header">
                                    <div className="search-avatar">
                                        {(searchResult.name || "").charAt(0).toUpperCase()}
                                    </div>
                                    <div className="search-user-info">
                                        <h3>{searchResult.name}</h3>
                                        <p>{searchResult.mblNo}</p>
                                    </div>
                                </div>
                                <div className="search-card-actions">
                                    <button className="chat-btn" onClick={() => handleStartChat(searchResult)}>Start Chat</button>
                                    <button className="close-btn" onClick={() => setSearchResult(null)}>Close</button>
                                </div>
                            </>
                        ) : (
                            <>
                                <div className="search-not-found">
                                    <div className="search-error-icon">
                                        <svg xmlns="http://www.w3.org/2000/svg" width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                                    </div>
                                    <h3>User Not Found</h3>
                                    <p>No user registered with this mobile number.</p>
                                </div>
                                <div className="search-card-actions">
                                    <button className="close-btn" onClick={() => setSearchResult(null)}>Close</button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}

            {showLogoutConfirm && (
                <div className="logout-overlay" onClick={() => setShowLogoutConfirm(false)}>
                    <div className="logout-card" onClick={(e) => e.stopPropagation()}>
                        <div className="logout-icon-header">
                            <svg xmlns="http://www.w3.org/2000/svg" width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#FF4D4F" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
                                <polyline points="16 17 21 12 16 7"/>
                                <line x1="21" y1="12" x2="9" y2="12"/>
                            </svg>
                        </div>
                        <h3>Confirm Logout</h3>
                        <p>Are you sure you want to log out of your account?</p>
                        <div className="logout-card-actions">
                            <button className="confirm-btn" onClick={executeLogout}>Log Out</button>
                            <button className="cancel-btn" onClick={() => setShowLogoutConfirm(false)}>Cancel</button>
                        </div>
                    </div>
                </div>
            )}

            <div className="left-right-container">
                <div className="home-left">
                    {/* Recent Chats Horizontal Section */}
                    <div className="recent-chats-container">
                        <div className="recent-chats-header">
                            <h3>Recent Chats</h3>
                            <span className="menu-dots-icon">
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
                            </span>
                        </div>
                        <div className="recent-chats-avatars">
                            {chats.slice(0, 5).map((chat, id) => (
                                <div className="recent-avatar-item" key={id} onClick={() => getChats(chat) & setselectedUserNameMOb(chat.chatUserName || chat.chatUser)}>
                                    <div className="recent-avatar">
                                        {(chat.chatUserName || chat.chatUser).charAt(0).toUpperCase()}
                                        <div className="online-dot"></div>
                                    </div>
                                    <span className="recent-name">{chat.chatUserName || chat.chatUser}</span>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* All Chats Section */}
                    <div className="all-chats-section">
                        <div className="all-chats-header">
                            <h3>All Chats</h3>
                            <form className="sidebar-search-form" onSubmit={(e) => searchNewUser(e, searchMob)}>
                                <input type="search" placeholder="Search number..." value={searchMob}
                                            onChange={(e) => setSearchMob(e.target.value)}/>
                                <button type="submit">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                                </button>
                            </form>
                        </div>
                        <div className="chats-list">
                            {chats.map((chat,id) => (
                                <div className={`msg-container ${selectedUser === chat.chatUser ? "active" : ""}`} key={id} onClick={() => getChats(chat) & setselectedUserNameMOb(chat.chatUserName || chat.chatUser)}>
                                    <div className="user-img">
                                        {(chat.chatUserName || chat.chatUser).charAt(0).toUpperCase()}
                                        <div className="online-dot"></div>
                                    </div>
                                    <div className="msg-info">
                                        <div className="top-row">
                                            <span className="user-name">
                                                {chat.chatUserName || chat.chatUser}
                                            </span>
                                            <span className="msg-time">
                                                {formatLastMessageTime(chat.lastMessageTime)}
                                            </span>
                                        </div>
                                        <div className="bottom-row">
                                            <span className="last-msg">
                                                {chat.lastMsg}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>

                <div className="home-right">
                    {selectedUser ? (
                        <>
                            <div className="chat-header">
                                <button className="chat-back-btn" onClick={() => setSelectedUser(null)} title="Back to Chats">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                                </button>
                                <h2>{selectedUserNameMOb}</h2>
                            </div>
                            <div className="chat-body">
                                {(() => {
                                    let lastDateStr = null;
                                    return messages.map((msg, id) => {
                                        const msgDateStr = getDateSeparatorText(msg.sentTime);
                                        const showSeparator = msgDateStr && msgDateStr !== lastDateStr;
                                        if (msgDateStr) {
                                            lastDateStr = msgDateStr;
                                        }
                                        return (
                                            <div key={id} style={{ display: "contents" }}>
                                                {showSeparator && (
                                                    <div className="chat-date-separator">
                                                        <span>{msgDateStr}</span>
                                                    </div>
                                                )}
                                                <div
                                                    className={
                                                        msg.sender === myMobileNo
                                                            ? "message-row sent"
                                                            : "message-row received"
                                                    }
                                                >
                                                    <div className="message-bubble">
                                                        <span className="message-text">{msg.msg}</span>
                                                        <div className="message-meta">
                                                            <span className="message-time">{formatMessageTime(msg.sentTime)}</span>
                                                            {msg.sender === myMobileNo && (
                                                                <span className={`message-status ${(msg.status || '').toLowerCase()}`}>
                                                                    <svg width="15" height="15" viewBox="0 0 36 36" className="donut-chart" style={{ marginLeft: '4px', verticalAlign: 'middle' }}>
                                                                        {/* Background Ring */}
                                                                        <circle
                                                                            cx="18"
                                                                            cy="18"
                                                                            r="15.9155"
                                                                            fill="transparent"
                                                                            stroke="#e0e0e0"
                                                                            strokeWidth="6"
                                                                        />
                                                                        {/* Progress Ring */}
                                                                        <circle
                                                                            cx="18"
                                                                            cy="18"
                                                                            r="15.9155"
                                                                            fill="transparent"
                                                                            stroke="#7C4DFF"
                                                                            strokeWidth="6"
                                                                            strokeDasharray="100"
                                                                            strokeDashoffset={
                                                                                msg.status === 'READ' || msg.status === 'SEEN'
                                                                                    ? 0
                                                                                    : msg.status === 'DELIVERED'
                                                                                    ? 50
                                                                                    : 100
                                                                            }
                                                                            className="status-ring"
                                                                            transform="rotate(-90 18 18)"
                                                                            strokeLinecap="round"
                                                                        />
                                                                    </svg>
                                                                </span>
                                                            )}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        );
                                    });
                                })()}
                                <div ref={chatEndRef} />
                            </div>
                            <form className="chat-footer" onSubmit={sendMessage}>
                                <textarea
                                    ref={textareaRef}
                                    placeholder="Type a message"
                                    value={typedMsg}
                                    onChange={(e) => {
                                        setTypedMsg(e.target.value);
                                        e.target.style.height = "auto";
                                        e.target.style.height = `${e.target.scrollHeight}px`;
                                    }}
                                    onKeyDown={handleKeyDown}
                                    rows="1"
                                />
                                <button type="submit">Send</button>
                            </form>
                        </>
                    ) : (
                        <div className="no-chat-selected">
                            <h2>Select a user to start chatting</h2>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}

export default Home;