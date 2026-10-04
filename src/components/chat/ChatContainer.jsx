import React, { useState, useEffect, useRef } from "react";
import api from "../../api/api";
import "./ChatContainer.css";

function ChatContainer({ isVisible, myMobileNo, myName, autoOpenChatUser, setAutoOpenChatUser, onChatOpenChange, onLogout }) {
    const [selectedUser, setSelectedUser] = useState(null);
    const [selectedUserNameMOb, setselectedUserNameMOb] = useState(null);
    const [selectedUserImg, setSelectedUserImg] = useState(null);
    const [messages, setMessages] = useState([]);
    const [chats, setChats] = useState([]);
    const socketRef = useRef(null);
    const [typedMsg, setTypedMsg] = useState("");
    const [searchMob, setSearchMob] = useState("");
    const [searchResult, setSearchResult] = useState(null);
    const [showNewChatModal, setShowNewChatModal] = useState(false);
    const [onlineUsers, setOnlineUsers] = useState(new Set());
    const [chatTab, setChatTab] = useState("all");
    // const [showMenu, setShowMenu] = useState(false);
    const [editingMsg, setEditingMsg] = useState(null);
    const [activeMenuMsgId, setActiveMenuMsgId] = useState(null);
    const [toastMsg, setToastMsg] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [msgToDelete, setMsgToDelete] = useState(null);
    const [showReceiverDetailsModal, setShowReceiverDetailsModal] = useState(false);

    useEffect(() => {
        if (toastMsg) {
            const timer = setTimeout(() => setToastMsg(null), 4000);
            return () => clearTimeout(timer);
        }
    }, [toastMsg]);

    const selectedUserRef = useRef(null);
    const myMobileNoRef = useRef(myMobileNo);
    const chatEndRef = useRef(null);
    const textareaRef = useRef(null);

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
        if (autoOpenChatUser && myMobileNo) {
            const existingChat = chats.find((c) => c.chatUser === autoOpenChatUser);
            const chatObj = existingChat || {
                chatUser: autoOpenChatUser,
                chatUserName: autoOpenChatUser === myMobileNo ? myName || autoOpenChatUser : autoOpenChatUser,
                lastMsg: "",
                lastMessageTime: new Date().toISOString()
            };
            getChats(chatObj);
            if (setAutoOpenChatUser) {
                setAutoOpenChatUser(null);
            }
        }
    }, [autoOpenChatUser, myMobileNo]);

    useEffect(() => {
        const timer = setTimeout(() => {
            chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
        }, 80);
        return () => clearTimeout(timer);
    }, [messages]);

    useEffect(() => {
        const handleOutsideClick = () => setActiveMenuMsgId(null);
        document.addEventListener("click", handleOutsideClick);
        return () => document.removeEventListener("click", handleOutsideClick);
    }, []);

    useEffect(() => {
        if (!myMobileNo) return;

        let isMounted = true;
        let pingInterval;
        let reconnectTimeout;

        const establishWsConnection = async () => {
            try {
                try {
                    const chatRes = await api.get("/user/allHomeChats");
                    const sortedChats = (chatRes.data || []).sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime));
                    if (isMounted) setChats(sortedChats);
                } catch (chatErr) {
                    console.error("Failed to load initial chats:", chatErr);
                }

                if (!isMounted) return;

                const res = await api.post("/secure/ws-ticket");
                const ticket = res.data;

                if (!isMounted) return;

                const ws = new WebSocket(`${import.meta.env.VITE_BE_WS_URL}/chat?ticket=${ticket}`);
                socketRef.current = ws;

                ws.onopen = () => {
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
                                            msgId: data.msgId,
                                            sentTime: new Date(data.timeStamp).toISOString(),
                                            status: data.status
                                        };
                                        return updated;
                                    } else {
                                        return [
                                            ...prev,
                                            {
                                                msgId: data.msgId,
                                                sender: data.sender,
                                                receiver: data.receiver,
                                                msg: data.message,
                                                sentTime: new Date(data.timeStamp).toISOString(),
                                                status: data.status
                                            }
                                        ];
                                    }
                                });

                                if (data.sender === activeUser && ws.readyState === WebSocket.OPEN) {
                                    ws.send(JSON.stringify({
                                        type: "READ",
                                        sender: myMobileNoRef.current,
                                        receiver: data.sender
                                    }));
                                }
                            }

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
                        } else if (data.type === "EDIT") {
                            const activeUser = selectedUserRef.current;
                            if (activeUser && (data.sender === activeUser || data.receiver === activeUser)) {
                                setMessages((prev) =>
                                    prev.map((m) => {
                                        if (data.msgId && m.msgId === data.msgId) {
                                            return { ...m, msg: data.message, isEdited: true };
                                        }
                                        return m;
                                    })
                                );
                            }
                        } else if (data.type === "DELETE_EVERYONE") {
                            const activeUser = selectedUserRef.current;
                            if (activeUser && (data.sender === activeUser || data.receiver === activeUser)) {
                                setMessages((prev) =>
                                    prev.map((m) => {
                                        if ((data.msgId && m.msgId === data.msgId) ||
                                            (m.sender === data.sender && m.receiver === data.receiver && m.msg === data.message)) {
                                            return { ...m, msg: "This message was deleted", isDeletedForEveryone: true };
                                        }
                                        return m;
                                    })
                                );
                            }
                        } else if (data.type === "STATUS_UPDATE") {
                            const activeUser = selectedUserRef.current;
                            if (activeUser && (data.receiver === activeUser || data.sender === activeUser)) {
                                setMessages((prev) =>
                                    prev.map((m) =>
                                        (m.receiver === activeUser || m.sender === activeUser)
                                            ? { ...m, status: data.status }
                                            : m
                                    )
                                );
                            }
                        } else if (data.type === "ONLINE_USERS_LIST" || data.type === "USER_STATUS") {
                            if (data.type === "ONLINE_USERS_LIST") {
                                setOnlineUsers(new Set(data.users || []));
                            } else if (data.type === "USER_STATUS") {
                                setOnlineUsers((prev) => {
                                    const next = new Set(prev);
                                    if (data.status === "ONLINE") next.add(data.user);
                                    else next.delete(data.user);
                                    return next;
                                });
                            }
                        }
                    } catch (err) {
                        console.error("Error parsing WS message:", err);
                    }
                };

                ws.onclose = () => {
                    if (pingInterval) clearInterval(pingInterval);
                    if (isMounted) reconnectTimeout = setTimeout(establishWsConnection, 3000);
                };

            } catch (err) {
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
        if (!timestamp) return "";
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

    const renderStatusIcon = (status) => {
        const s = (status || "").toUpperCase();
        if (s === "READ" || s === "SEEN") {
            return (
                <span className="dots-indicator read" title="Seen">
                    <svg width="14" height="8" viewBox="0 0 16 8" fill="none">
                        <circle cx="4" cy="4" r="2.8" fill="#0088FF" />
                        <circle cx="12" cy="4" r="2.8" fill="#0088FF" />
                    </svg>
                </span>
            );
        } else if (s === "DELIVERED") {
            return (
                <span className="dots-indicator delivered" title="Delivered">
                    <svg width="14" height="8" viewBox="0 0 16 8" fill="none">
                        <circle cx="4" cy="4" r="2.8" fill="#4B5563" opacity="0.75" />
                        <circle cx="12" cy="4" r="2.8" fill="#4B5563" opacity="0.75" />
                    </svg>
                </span>
            );
        } else {
            // SENT or PENDING
            return (
                <span className="dots-indicator sent" title="Sent">
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                        <circle cx="4" cy="4" r="2.8" fill="#4B5563" opacity="0.75" />
                    </svg>
                </span>
            );
        }
    };

    const getChats = async (chat) => {
        try {
            setSelectedUser(chat.chatUser);
            setselectedUserNameMOb(chat.chatUserName || chat.chatUser);
            setSelectedUserImg(chat.imgUrl || null);
            
            setChats((prevChats) =>
                prevChats.map((c) => (c.chatUser === chat.chatUser ? { ...c, status: "READ" } : c))
            );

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

        const clientMsgId = crypto.randomUUID();
        const timestampStr = new Date().toISOString();
        const pendingMsg = {
            msgId: clientMsgId,
            sender: myMobileNo,
            receiver: selectedUser,
            msg: cleaned,
            sentTime: timestampStr,
            status: "PENDING"
        };

        setMessages((prev) => [...prev, pendingMsg]);

        if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
            socketRef.current.send(JSON.stringify({
                msgId: clientMsgId,
                type: "CHAT",
                sender: myMobileNo,
                receiver: selectedUser,
                message: cleaned
            }));
        }

        setTypedMsg("");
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
            setSearchResult({ notFound: true });
        }
    };

    const handleStartChat = async (user) => {
        try {
            const exists = chats.some((c) => c.chatUser === user.mblNo);
            if (!exists) {
                const newChat = {
                    chatUser: user.mblNo,
                    chatUserName: user.name,
                    imgUrl: user.imgUrl,
                    lastMsg: "",
                    lastMessageTime: new Date().toISOString()
                };
                setChats((prev) => [newChat, ...prev]);
            }

            setSelectedUser(user.mblNo);
            setselectedUserNameMOb(user.name);
            setSelectedUserImg(user.imgUrl || null);
            
            const chatRes = await api.post("/user/chats", {
                receiver: user.mblNo
            });
            setMessages(chatRes.data);
            setSearchResult(null);
            setShowNewChatModal(false);
            setSearchMob("");
        } catch (err) {
            console.error("Error starting chat:", err);
        }
    };

    const isTargetUserOnline = onlineUsers.has(selectedUser) || selectedUser === myMobileNo;

    return (
        <>
            {/* New Chat Modal Dialog */}
            {showNewChatModal && (
                <div className="searchUser-overlay" onClick={() => setShowNewChatModal(false)}>
                    <div className="searchUser-card new-chat-modal" onClick={(e) => e.stopPropagation()}>
                        <h3 className="new-chat-modal-title">New Chat</h3>
                        <form onSubmit={searchNewUser}>
                            <div className="new-chat-input-row">
                              <span className="new-chat-phone-icon">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2"><path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/></svg>
                              </span>
                              <input
                                type="number"
                                placeholder="Enter contact mobile"
                                value={searchMob}
                                onChange={(e) => setSearchMob(e.target.value)}
                                autoFocus
                              />
                            </div>

                             {searchResult && (
                              <div className="search-result-area">
                                {!searchResult.notFound ? (
                                  <div className="found-user-item" onClick={() => handleStartChat(searchResult)}>
                                    <div className="user-avatar-initial">
                                      {searchResult.imgUrl ? (
                                        <img src={searchResult.imgUrl} alt={searchResult.name} className="user-avatar-img" />
                                      ) : (
                                        searchResult.name?.charAt(0).toUpperCase()
                                      )}
                                    </div>
                                    <div>
                                      <h4>{searchResult.name}</h4>
                                      <p>{searchResult.mblNo}</p>
                                    </div>
                                  </div>
                                ) : (
                                  <p className="not-found-msg">User not found</p>
                                )}
                              </div>
                            )}

                            <div className="new-chat-modal-actions">
                              <button type="button" className="new-chat-cancel-btn" onClick={() => setShowNewChatModal(false)}>CANCEL</button>
                              <button type="submit" className="new-chat-submit-btn">SEARCH</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Receiver Details Modal */}
            {showReceiverDetailsModal && (
                <div className="searchUser-overlay" onClick={() => setShowReceiverDetailsModal(false)}>
                    <div className="receiver-details-card" onClick={(e) => e.stopPropagation()}>
                        <div className="receiver-details-header">
                            <h3>Contact Details</h3>
                            <button type="button" className="receiver-close-btn" onClick={() => setShowReceiverDetailsModal(false)} title="Close">
                                ✕
                            </button>
                        </div>
                        <div className="receiver-details-body">
                            <div className="receiver-avatar-large">
                                {selectedUserImg ? (
                                    <img src={selectedUserImg} alt={selectedUserNameMOb} className="receiver-avatar-img-large" />
                                ) : (
                                    selectedUserNameMOb?.charAt(0).toUpperCase()
                                )}
                            </div>
                            <h2 className="receiver-details-name">{selectedUserNameMOb}{selectedUser === myMobileNo ? " (self)" : ""}</h2>
                            <p className="receiver-details-phone">{selectedUser}</p>
                            <div className={`receiver-details-status-badge ${isTargetUserOnline ? "online" : "offline"}`}>
                                <span className="status-dot"></span>
                                <span>{isTargetUserOnline ? "Online" : "Offline"}</span>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            <div className="left-right-container" style={{ display: isVisible ? 'flex' : 'none' }}>
                {/* Left Side: Chats List Header & Items */}
                <div className="home-left">
                    <div className="chats-app-logo-header">
                        <h1>Chats</h1>
                        <div className="chats-header-right-actions">
                            <button className="header-action-btn" onClick={() => setShowNewChatModal(true)} title="New Chat">
                                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2.2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/><line x1="12" y1="8" x2="12" y2="14"/><line x1="9" y1="11" x2="15" y2="11"/></svg>
                            </button>
                        </div>
                    </div>

                    <div className="chats-list">
                        {chats.length > 0 ? (
                            chats.map((chat, id) => (
                                <div className={`msg-container ${selectedUser === chat.chatUser ? "active" : ""}`} key={id} onClick={() => getChats(chat)}>
                                    <div className="user-img">
                                        {chat.imgUrl ? (
                                            <img src={chat.imgUrl} alt={chat.chatUserName || chat.chatUser} className="user-avatar-img" />
                                        ) : (
                                            (chat.chatUserName || chat.chatUser || "?").charAt(0).toUpperCase()
                                        )}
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
                            ))
                        ) : (
                            <div className="empty-chats-placeholder">
                                <div className="empty-chats-icon">
                                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                                        <line x1="12" y1="8" x2="12" y2="14"/>
                                        <line x1="9" y1="11" x2="15" y2="11"/>
                                    </svg>
                                </div>
                                <h3>No conversation yet?</h3>
                                <p>Search in the button above and let's get the conversation started!</p>
                                <button className="empty-start-chat-btn" onClick={() => setShowNewChatModal(true)}>
                                    Start New Chat
                                </button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Side: Conversation Area */}
                <div className="home-right">
                    {selectedUser ? (
                        <>
                            <div className="chat-header-app">
                                <button className="chat-back-btn" onClick={() => setSelectedUser(null)}>
                                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
                                </button>
                                <div className="header-receiver-info-trigger" onClick={() => setShowReceiverDetailsModal(true)}>
                                    <div className="header-user-avatar">
                                        {selectedUserImg ? (
                                            <img src={selectedUserImg} alt={selectedUserNameMOb} className="header-avatar-img" />
                                        ) : (
                                            selectedUserNameMOb?.charAt(0).toUpperCase()
                                        )}
                                        <div className={`online-dot ${isTargetUserOnline ? "online" : "offline"}`}></div>
                                    </div>
                                    <div className="header-user-details">
                                        <h2>{selectedUserNameMOb}{selectedUser === myMobileNo ? " (self)" : ""}</h2>
                                        <span className={`user-online-status-text ${isTargetUserOnline ? "online" : "offline"}`}>
                                          {isTargetUserOnline ? "● Online" : "Offline"}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="chat-body-app">
                                {(() => {
                                    let lastDateStr = null;
                                    return messages
                                        .filter((msg) => !(msg.deletedForUsers && msg.deletedForUsers.includes(myMobileNo)))
                                        .map((msg, id) => {
                                            const msgDateStr = getDateSeparatorText(msg.sentTime);
                                            const showSeparator = msgDateStr && msgDateStr !== lastDateStr;
                                            if (msgDateStr) {
                                                lastDateStr = msgDateStr;
                                            }
                                            return (
                                                <React.Fragment key={id}>
                                                    {showSeparator && (
                                                        <div className="chat-date-separator-pill">
                                                            <span>{msgDateStr}</span>
                                                        </div>
                                                    )}
                                                    <div className={`message-row ${msg.sender === myMobileNo ? "sent" : "received"}`}>
                                                        <div className="message-bubble-app">
                                                            <span className="message-text-content">{msg.msg}</span>
                                                            <div className="message-meta-app">
                                                                <span className="message-time-text">{formatMessageTime(msg.sentTime)}</span>
                                                                {msg.sender === myMobileNo && renderStatusIcon(msg.status)}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </React.Fragment>
                                            );
                                        });
                                })()}
                                <div ref={chatEndRef} />
                            </div>

                            {/* Chat Input Bar (Matching Image 4) */}
                            <form className="chat-input-bar-app" onSubmit={sendMessage}>
                                <div className="pill-input-wrapper">
                                    <input
                                        type="text"
                                        placeholder="Type a message..."
                                        value={typedMsg}
                                        onChange={(e) => setTypedMsg(e.target.value)}
                                    />
                                    <span className="input-image-attachment-btn">
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                                    </span>
                                </div>
                                <button type="submit" className="send-message-circle-fab">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#111827" strokeWidth="3"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                                </button>
                            </form>
                        </>
                    ) : (
                        <div className="no-chat-selected-app">
                            <h2>Select a chat to start messaging</h2>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

export default ChatContainer;
