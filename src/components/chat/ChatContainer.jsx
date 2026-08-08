import React, { useState, useEffect, useRef } from "react";
import api from "../../api/api";
import "./ChatContainer.css";

function ChatContainer({ isVisible, myMobileNo, myName, onChatOpenChange, onLogout }) {
    const [selectedUser, setSelectedUser] = useState(null);
    const [selectedUserNameMOb, setselectedUserNameMOb] = useState(null);
    const [messages, setMessages] = useState([]);
    const [chats, setChats] = useState([]);
    const socketRef = useRef(null);
    const [typedMsg, setTypedMsg] = useState("");
    const [searchMob, setSearchMob] = useState("");
    const [searchResult, setSearchResult] = useState(null);
    const [onlineUsers, setOnlineUsers] = useState(new Set());
    const [chatTab, setChatTab] = useState("all");
    const [showRecentPopup, setShowRecentPopup] = useState(false);
    const [showMenu, setShowMenu] = useState(false);

    const selectedUserRef = useRef(null);
    const myMobileNoRef = useRef(myMobileNo);
    const chatEndRef = useRef(null);
    const textareaRef = useRef(null);

    // Sync ref when prop changes
    useEffect(() => {
        myMobileNoRef.current = myMobileNo;
    }, [myMobileNo]);

    useEffect(() => {
        selectedUserRef.current = selectedUser;
        if (onChatOpenChange) {
            onChatOpenChange(!!selectedUser);
        }
    }, [selectedUser, onChatOpenChange]);

    useEffect(() => {
        const timer = setTimeout(() => {
            chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 80);
        return () => clearTimeout(timer);
    }, [messages]);

    useEffect(() => {
        if (!myMobileNo) return; // Wait for mobile number

        let isMounted = true;
        let pingInterval;
        let reconnectTimeout;

        const establishWsConnection = async () => {
            try {
                // 1. Fetch all user chats first
                try {
                    const chatRes = await api.get("/user/allHomeChats");
                    const sortedChats = (chatRes.data || []).sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime));
                    if (isMounted) setChats(sortedChats);
                } catch (chatErr) {
                    console.error("Failed to load initial chats:", chatErr);
                }

                if (!isMounted) return;

                // 2. Fetch the one-time ticket
                const res = await api.post("/secure/ws-ticket");
                const ticket = res.data;

                if (!isMounted) return;

                // 3. Open WebSocket connection
                const ws = new WebSocket(`${import.meta.env.VITE_BE_WS_URL}/chat?ticket=${ticket}`);
                socketRef.current = ws;

                ws.onopen = () => {
                    console.log("WebSocket connection established successfully");
                    // Heartbeat ping every 25 seconds to prevent idle timeout
                    pingInterval = setInterval(() => {
                        if (ws.readyState === WebSocket.OPEN) {
                            ws.send(JSON.stringify({
                                type: "PING",
                                sender: myMobileNoRef.current,
                                receiver: myMobileNoRef.current,
                                message: "ping"
                            }));
                        }
                    }, 25000);
                };

                ws.onmessage = (event) => {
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
                                        chatUserName: data.sender === myMobileNoRef.current ? selectedUserNameMOb || otherUser : data.sender,
                                        lastMsg: data.message,
                                        lastMessageTime: data.timeStamp,
                                        status: data.status
                                    };
                                    remainingChats = [...prevChats];
                                }
                                return [updatedChat, ...remainingChats];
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
                        } else if (data.type === "ONLINE_STATUS") {
                            if (isMounted) setOnlineUsers(new Set(data.onlineUsers || []));
                        }
                    } catch (err) {
                        console.error("Error parsing WS message:", err);
                    }
                };

                ws.onclose = () => {
                    console.log("WebSocket connection closed, scheduling reconnect...");
                    if (pingInterval) clearInterval(pingInterval);
                    if (isMounted) reconnectTimeout = setTimeout(establishWsConnection, 3000);
                };

                ws.onerror = (err) => {
                    console.error("WebSocket error:", err);
                };

            } catch (err) {
                console.error("WS ticket retrieval failed:", err);
                if (isMounted) reconnectTimeout = setTimeout(establishWsConnection, 5000);
            }
        };

        establishWsConnection();

        return () => {
            isMounted = false;
            if (socketRef.current) socketRef.current.close();
            if (pingInterval) clearInterval(pingInterval);
            if (reconnectTimeout) clearTimeout(reconnectTimeout);
        };
    }, [myMobileNo]);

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
        try {
            setSelectedUser(chat.chatUser);
            setselectedUserNameMOb(chat.chatUserName || chat.chatUser);
            
            // Mark as read in UI instantly
            setChats((prevChats) =>
                prevChats.map((c) => (c.chatUser === chat.chatUser ? { ...c, status: "READ" } : c))
            );

            // Send READ event through WebSocket
            if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
                socketRef.current.send(JSON.stringify({
                    type: "READ",
                    sender: myMobileNo,
                    receiver: chat.chatUser
                }));
            }

            const res = await api.post("/user/chats", {
                receiver: chat.chatUser
            });
            setMessages(res.data);
        } catch (err) {
            console.error("Failed to load chat history:", err);
        }
    };
    
    const sendMessage = (e) => {
        e.preventDefault();
        const cleaned = typedMsg.trim();
        if (!cleaned || !selectedUser) return;

        const timestampStr = new Date().toISOString();
        const pendingMsg = {
            sender: myMobileNo,
            receiver: selectedUser,
            msg: cleaned,
            sentTime: timestampStr,
            status: "PENDING"
        };

        // Instantly append to message state
        setMessages((prev) => [...prev, pendingMsg]);

        // Send via WebSocket
        if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
            socketRef.current.send(JSON.stringify({
                type: "CHAT",
                sender: myMobileNo,
                receiver: selectedUser,
                message: cleaned
            }));
        } else {
            console.error("WebSocket is not connected, message not sent");
        }

        setTypedMsg("");
        if (textareaRef.current) {
            textareaRef.current.style.height = "auto";
        }
    };

    const handleKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            sendMessage(e);
        }
    };

    const searchNewUser = async (e) => {
        if (e) e.preventDefault();
        const target = searchMob.trim();
        if (!target) return;

        try {
            const res = await api.post("/user/getNewUser", {
                receiver: target
            });
            setSearchResult(res.data || { notFound: true });
        } catch (err) {
            console.error("Search failed:", err);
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
    };

    return (
        <>
            {searchResult && (
                <div className="searchUser-overlay" onClick={() => setSearchResult(null)}>
                    <div className="searchUser-card" onClick={(e) => e.stopPropagation()}>
                        {!searchResult.notFound ? (
                            <>
                                <div className="search-profile-header">
                                    <div className="search-avatar">
                                        {(searchResult.name || "").charAt(0).toUpperCase()}
                                    </div>
                                    <div className="search-user-info">
                                        <h3>{searchResult.name}{searchResult.mblNo === myMobileNo ? " (self)" : ""}</h3>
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

            <div className="left-right-container" style={{ display: isVisible ? 'flex' : 'none' }}>
                <div className="home-left">
                    {/* Top App Header with Logo */}
                    <div className="chats-app-logo-header">
                        <h1>
                            <img src="/logo.png" alt="Logo" className="chats-app-logo" />
                            Sampark
                        </h1>
                        <div className="chats-app-logo-actions" style={{ position: 'relative' }}>
                            <span className="logo-action-dot-menu" onClick={() => setShowMenu(!showMenu)} style={{ cursor: 'pointer', display: 'flex' }}>
                                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="1"/><circle cx="12" cy="5" r="1"/><circle cx="12" cy="19" r="1"/></svg>
                            </span>
                            {showMenu && (
                                <div className="chats-menu-dropdown">
                                    <button className="menu-dropdown-item logout" onClick={() => onLogout() & setShowMenu(false)}>
                                        🚪 Log Out
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Floating Pill Segmented Control */}
                    <div className="segmented-control-container">
                        <button className={`segmented-btn-pill ${chatTab === 'all' ? 'active' : ''}`} onClick={() => setChatTab('all')}>All</button>
                        <button className={`segmented-btn-pill ${chatTab === 'unread' ? 'active' : ''}`} onClick={() => setChatTab('unread')}>Unread</button>
                        <button className={`segmented-btn-pill ${chatTab === 'online' ? 'active' : ''}`} onClick={() => setChatTab('online')}>Online</button>
                    </div>

                    {/* All Chats Section */}
                    <div className="all-chats-section">
                        <div className="all-chats-header">
                            <div className="all-chats-header-top">
                                <h3>All Chats</h3>
                                <button className={`recent-chats-toggle-btn ${showRecentPopup ? 'active' : ''}`} onClick={() => setShowRecentPopup(!showRecentPopup)} title="Recent Chats">
                                    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
                                    <span>Recents</span>
                                </button>
                            </div>
                            
                            {showRecentPopup && (
                                <div className="recent-popup-card">
                                    <div className="recent-popup-header">
                                        <h4>Recent Chats</h4>
                                    </div>
                                    <div className="recent-popup-avatars">
                                        {chats.slice(0, 5).map((chat, id) => (
                                            <div className="recent-popup-avatar-item" key={id} onClick={() => getChats(chat) & setselectedUserNameMOb(chat.chatUserName || chat.chatUser) & setShowRecentPopup(false)}>
                                                <div className="recent-popup-avatar">
                                                    {(chat.chatUserName || chat.chatUser).charAt(0).toUpperCase()}
                                                    <div className={`online-dot ${onlineUsers.has(chat.chatUser) || chat.chatUser === myMobileNo ? "online" : "offline"}`}></div>
                                                </div>
                                                <span className="recent-popup-name">{chat.chatUserName || chat.chatUser}</span>
                                            </div>
                                        ))}
                                        {chats.length === 0 && <p className="no-recents-text">No recent chats</p>}
                                    </div>
                                </div>
                            )}

                            <form className="sidebar-search-form" onSubmit={(e) => searchNewUser(e)}>
                                <input type="search" placeholder="Search number..." value={searchMob}
                                            onChange={(e) => setSearchMob(e.target.value)}/>
                                <button type="submit">
                                    <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
                                </button>
                            </form>
                        </div>
                        <div className="chats-list">
                            {chats.filter(chat => {
                                if (chatTab === "online") return onlineUsers.has(chat.chatUser) || chat.chatUser === myMobileNo;
                                if (chatTab === "unread") return chat.status !== "READ" && chat.status !== "SEEN";
                                return true;
                            }).map((chat,id) => (
                                <div className={`msg-container ${selectedUser === chat.chatUser ? "active" : ""}`} key={id} onClick={() => getChats(chat) & setselectedUserNameMOb(chat.chatUserName || chat.chatUser)}>
                                    <div className="user-img">
                                        {(chat.chatUserName || chat.chatUser).charAt(0).toUpperCase()}
                                        <div className={`online-dot ${onlineUsers.has(chat.chatUser) || chat.chatUser === myMobileNo ? "online" : "offline"}`}></div>
                                    </div>
                                    <div className="msg-info">
                                        <div className="top-row">
                                            <span className="user-name">
                                                {chat.chatUserName || chat.chatUser}{chat.chatUser === myMobileNo ? " (self)" : ""}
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
                                <h2>{selectedUserNameMOb}{selectedUser === myMobileNo ? " (self)" : ""}</h2>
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
                                                                            stroke="#ffffffff"
                                                                            strokeWidth="6"
                                                                        />
                                                                        {/* Progress Ring */}
                                                                        <circle
                                                                            cx="18"
                                                                            cy="18"
                                                                            r="15.9155"
                                                                            fill="transparent"
                                                                            stroke="#D9FF00"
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
        </>
    );
}

export default ChatContainer;
