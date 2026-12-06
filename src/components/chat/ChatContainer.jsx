import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import imageCompression from "browser-image-compression";
import { Copy, Pencil, Trash2, Search, X, Plus, PanelLeft, Reply } from "lucide-react";
import api from "../../api/api";
import "./ChatContainer.css";

function ChatContainer({ isVisible, myMobileNo, myName, autoOpenChatUser, setAutoOpenChatUser, onChatOpenChange }) {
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
    const [editingMsg, setEditingMsg] = useState(null);
    const [toastMsg, setToastMsg] = useState(null);
    const [showDeleteModal, setShowDeleteModal] = useState(false);
    const [msgToDelete, setMsgToDelete] = useState(null);
    const [showReceiverDetailsModal, setShowReceiverDetailsModal] = useState(false);
    const [isUploadingImage, setIsUploadingImage] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
    const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
    const [previewImageUrl, setPreviewImageUrl] = useState(null);
    const [replyingToMsg, setReplyingToMsg] = useState(null);
    const [activeActionsMsgId, setActiveActionsMsgId] = useState(null);
    const [swipeState, setSwipeState] = useState({ msgId: null, offset: 0 });
    const longPressTimerRef = useRef(null);
    const touchStartRef = useRef({ x: 0, y: 0, msgId: null });

    useEffect(() => {
        if (!previewImageUrl) return;
        const onKeyDown = (e) => {
            if (e.key === "Escape") setPreviewImageUrl(null);
        };
        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [previewImageUrl]);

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
    const imageInputRef = useRef(null);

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
        const handleOutsideClick = () => setActiveActionsMsgId(null);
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
                        <circle cx="4" cy="4" r="2.8" fill="#38BDF8" />
                        <circle cx="12" cy="4" r="2.8" fill="#38BDF8" />
                    </svg>
                </span>
            );
        } else if (s === "DELIVERED") {
            return (
                <span className="dots-indicator delivered" title="Delivered">
                    <svg width="14" height="8" viewBox="0 0 16 8" fill="none">
                        <circle cx="4" cy="4" r="2.8" fill="#CBD5E1" opacity="0.85" />
                        <circle cx="12" cy="4" r="2.8" fill="#CBD5E1" opacity="0.85" />
                    </svg>
                </span>
            );
        } else {
            // SENT or PENDING
            return (
                <span className="dots-indicator sent" title="Sent">
                    <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                        <circle cx="4" cy="4" r="2.8" fill="#CBD5E1" opacity="0.85" />
                    </svg>
                </span>
            );
        }
    };

    const getChats = async (chat) => {
        setIsMobileDrawerOpen(false);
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

    const parseMessageContent = (rawMsg) => {
        if (!rawMsg || typeof rawMsg !== "string") return { reply: null, body: rawMsg || "" };
        if (rawMsg.startsWith("__REPLY__:")) {
            const endIdx = rawMsg.indexOf("__ENDREPLY__");
            if (endIdx !== -1) {
                try {
                    const reply = JSON.parse(rawMsg.slice(10, endIdx));
                    return { reply, body: rawMsg.slice(endIdx + 12) };
                } catch {
                    return { reply: null, body: rawMsg };
                }
            }
        }
        return { reply: null, body: rawMsg };
    };

    const getPreviewText = (rawMsg) => {
        const { body } = parseMessageContent(rawMsg);
        if (body?.startsWith("__IMG__:")) return "📷 Photo";
        return body || "";
    };

    const sendChatPayload = (content) => {
        if (!content || !selectedUser) return;

        let finalContent = content;
        if (replyingToMsg) {
            const replyMeta = {
                toId: replyingToMsg.msgId,
                toSender: replyingToMsg.sender,
                toText: getPreviewText(replyingToMsg.msg)
            };
            finalContent = `__REPLY__:${JSON.stringify(replyMeta)}__ENDREPLY__${content}`;
            setReplyingToMsg(null);
        }

        const clientMsgId = crypto.randomUUID();
        const timestampStr = new Date().toISOString();
        const pendingMsg = {
            msgId: clientMsgId,
            sender: myMobileNo,
            receiver: selectedUser,
            msg: finalContent,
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
                message: finalContent
            }));
        }
    };

    const sendMessage = (e) => {
        if (e) e.preventDefault();
        const cleaned = typedMsg.trim();
        if (!cleaned || !selectedUser) return;

        if (editingMsg) {
            const targetId = editingMsg.msgId;
            const { reply } = parseMessageContent(editingMsg.msg);
            const updatedContent = reply
                ? `__REPLY__:${JSON.stringify(reply)}__ENDREPLY__${cleaned}`
                : cleaned;
            setMessages((prev) =>
                prev.map((m) => (m.msgId === targetId ? { ...m, msg: updatedContent, isEdited: true } : m))
            );
            if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
                socketRef.current.send(JSON.stringify({
                    msgId: targetId,
                    type: "EDIT",
                    sender: myMobileNo,
                    receiver: selectedUser,
                    message: updatedContent
                }));
            }
            setEditingMsg(null);
            setTypedMsg("");
            return;
        }

        sendChatPayload(cleaned);
        setTypedMsg("");
    };

    const handleComposerKeyDown = (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            sendMessage();
        }
    };

    useEffect(() => {
        const el = textareaRef.current;
        if (!el) return;
        el.style.height = "auto";
        el.style.height = `${Math.min(el.scrollHeight, 140)}px`;
    }, [typedMsg]);

    const handleCopyMessage = async (rawMsg) => {
        setActiveActionsMsgId(null);
        try {
            const { body } = parseMessageContent(rawMsg);
            await navigator.clipboard.writeText(body);
            setToastMsg("Copied to clipboard");
        } catch {
            setToastMsg("Failed to copy");
        }
    };

    const handleStartReply = (msg) => {
        setActiveActionsMsgId(null);
        setEditingMsg(null);
        setReplyingToMsg(msg);
        textareaRef.current?.focus();
    };

    const handleStartEdit = (msg) => {
        setActiveActionsMsgId(null);
        setReplyingToMsg(null);
        const { body } = parseMessageContent(msg.msg);
        setEditingMsg(msg);
        setTypedMsg(body);
        textareaRef.current?.focus();
    };

    const handleDeleteClick = (msg) => {
        setActiveActionsMsgId(null);
        setMsgToDelete(msg);
        setShowDeleteModal(true);
    };

    const handleBubbleTouchStart = (e, msg) => {
        if (msg.isDeletedForEveryone) return;
        const touch = e.touches[0];
        touchStartRef.current = { x: touch.clientX, y: touch.clientY, msgId: msg.msgId };
        if (longPressTimerRef.current) clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = setTimeout(() => {
            setActiveActionsMsgId(msg.msgId);
        }, 450);
    };

    const handleBubbleTouchMove = (e, msg) => {
        if (msg.isDeletedForEveryone || touchStartRef.current.msgId !== msg.msgId) return;
        const touch = e.touches[0];
        const dx = touch.clientX - touchStartRef.current.x;
        const dy = touch.clientY - touchStartRef.current.y;
        if (Math.abs(dx) > 8 || Math.abs(dy) > 8) {
            if (longPressTimerRef.current) {
                clearTimeout(longPressTimerRef.current);
                longPressTimerRef.current = null;
            }
        }
        if (dx > 10 && dx > Math.abs(dy)) {
            setSwipeState({ msgId: msg.msgId, offset: Math.min(dx, 64) });
        }
    };

    const handleBubbleTouchEnd = (msg) => {
        if (longPressTimerRef.current) {
            clearTimeout(longPressTimerRef.current);
            longPressTimerRef.current = null;
        }
        if (swipeState.msgId === msg.msgId && swipeState.offset >= 45) {
            handleStartReply(msg);
        }
        setSwipeState({ msgId: null, offset: 0 });
    };

    const executeDeleteMessage = (deleteType) => {
        if (!msgToDelete || !selectedUser) return;
        const targetId = msgToDelete.msgId;

        if (deleteType === "DELETE_FOR_ME") {
            setMessages((prev) => prev.filter((m) => m.msgId !== targetId));
        } else {
            setMessages((prev) =>
                prev.map((m) =>
                    m.msgId === targetId
                        ? { ...m, msg: "This message was deleted", isDeletedForEveryone: true }
                        : m
                )
            );
        }

        if (socketRef.current && socketRef.current.readyState === WebSocket.OPEN) {
            socketRef.current.send(JSON.stringify({
                msgId: targetId,
                type: deleteType,
                sender: myMobileNo,
                receiver: selectedUser,
                message: msgToDelete.msg
            }));
        }

        setShowDeleteModal(false);
        setMsgToDelete(null);
    };

    const handleImageUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file || !selectedUser) return;

        setIsUploadingImage(true);
        try {
            const options = {
                maxSizeMB: 0.3,
                maxWidthOrHeight: 1920,
                useWebWorker: true,
                fileType: "image/webp"
            };
            const compressedFile = await imageCompression(file, options);
            const fileExtension = compressedFile.name.split(".").pop() || "webp";

            const res = await api.get(`/user/presigned-url?fileExtension=${fileExtension}`);
            const { uploadUrl, filePublicUrl } = res.data;

            await axios.put(uploadUrl, compressedFile, {
                headers: {
                    "Content-Type": `image/${fileExtension}`
                }
            });

            sendChatPayload(`__IMG__:${filePublicUrl}`);
        } catch (err) {
            console.error("Chat image upload failed:", err);
            setToastMsg("Failed to upload image. Please try again.");
        } finally {
            setIsUploadingImage(false);
            if (imageInputRef.current) imageInputRef.current.value = "";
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

            {/* Toast Notification */}
            {toastMsg && (
                <div className="chat-toast-pill" role="status" aria-live="polite">
                    {toastMsg}
                </div>
            )}

            {/* Full-Screen Image Preview Modal */}
            {previewImageUrl && (
                <div
                    className="chat-image-lightbox-overlay"
                    onClick={() => setPreviewImageUrl(null)}
                    role="dialog"
                    aria-modal="true"
                    aria-label="Image preview"
                >
                    <button
                        type="button"
                        className="chat-image-lightbox-close"
                        onClick={() => setPreviewImageUrl(null)}
                        aria-label="Close image preview"
                        title="Close"
                    >
                        <X size={22} />
                    </button>
                    <img
                        src={previewImageUrl}
                        alt="Full view"
                        className="chat-image-lightbox-img"
                        onClick={(e) => e.stopPropagation()}
                    />
                </div>
            )}

            {/* Delete Message Confirmation Modal */}
            {showDeleteModal && msgToDelete && (
                <div className="searchUser-overlay" onClick={() => setShowDeleteModal(false)}>
                    <div className="searchUser-card delete-confirm-modal" onClick={(e) => e.stopPropagation()}>
                        <h3 className="new-chat-modal-title">Delete Message</h3>
                        <p className="delete-confirm-subtext">Choose how you want to delete this message.</p>
                        <div className="delete-modal-actions">
                            <button type="button" className="new-chat-cancel-btn" onClick={() => executeDeleteMessage("DELETE_FOR_ME")}>
                                Delete for me
                            </button>
                            {msgToDelete.sender === myMobileNo && (
                                <button type="button" className="delete-everyone-btn" onClick={() => executeDeleteMessage("DELETE_EVERYONE")}>
                                    Delete for everyone
                                </button>
                            )}
                            <button type="button" className="new-chat-cancel-btn" onClick={() => setShowDeleteModal(false)}>
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="left-right-container" style={{ display: isVisible ? 'flex' : 'none' }}>
                {isMobileDrawerOpen && (
                    <div
                        className="mobile-drawer-backdrop"
                        onClick={() => setIsMobileDrawerOpen(false)}
                        aria-hidden="true"
                    />
                )}
                {/* Left Side: Chats List Header & Items */}
                <div className={`home-left ${isSidebarCollapsed ? "collapsed" : ""} ${isMobileDrawerOpen ? "drawer-open" : ""}`}>
                    <div className="chats-app-logo-header">
                        <h1>Chats</h1>
                        <div className="chats-header-right-actions">
                            <button
                                type="button"
                                className="new-chat-pill-btn"
                                onClick={() => setShowNewChatModal(true)}
                                title="New Chat"
                                aria-label="New Chat"
                            >
                                <Plus size={16} />
                                <span>New Chat</span>
                            </button>
                        </div>
                    </div>

                    <div className="conversation-search-box">
                        <Search size={16} className="conversation-search-icon" />
                        <input
                            type="text"
                            placeholder="Search conversations..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            aria-label="Search conversations"
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                className="conversation-search-clear"
                                onClick={() => setSearchQuery("")}
                                aria-label="Clear search"
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    <div className="chats-list">
                        {(() => {
                            const q = searchQuery.trim().toLowerCase();
                            const filteredChats = q
                                ? chats.filter((c) =>
                                    (c.chatUserName || "").toLowerCase().includes(q) ||
                                    (c.chatUser || "").toLowerCase().includes(q) ||
                                    (c.lastMsg || "").toLowerCase().includes(q)
                                )
                                : chats;

                            if (chats.length === 0) {
                                return (
                                    <div className="empty-chats-placeholder">
                                        <div className="empty-chats-icon">
                                            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>
                                                <line x1="12" y1="8" x2="12" y2="14"/>
                                                <line x1="9" y1="11" x2="15" y2="11"/>
                                            </svg>
                                        </div>
                                        <h3>No conversations yet.</h3>
                                        <p>Start a new chat to see your conversations here.</p>
                                        <button type="button" className="empty-start-chat-btn" onClick={() => setShowNewChatModal(true)}>
                                            Start New Chat
                                        </button>
                                    </div>
                                );
                            }

                            if (filteredChats.length === 0) {
                                return (
                                    <div className="empty-chats-placeholder">
                                        <h3>No conversations found.</h3>
                                        <p>Try a different name or mobile number.</p>
                                    </div>
                                );
                            }

                            return filteredChats.map((chat, id) => (
                                <div className={`msg-container ${selectedUser === chat.chatUser ? "active" : ""}`} key={chat.chatUser || id} onClick={() => getChats(chat)}>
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
                                                {getPreviewText(chat.lastMsg)}
                                            </span>
                                        </div>
                                    </div>
                                </div>
                            ));
                        })()}
                    </div>
                </div>

                {/* Right Side: Conversation Area */}
                <div className="home-right">
                    {selectedUser ? (
                        <>
                            <div className="chat-header-app">
                                <button
                                    type="button"
                                    className="sidebar-toggle-btn"
                                    onClick={() => {
                                        if (window.innerWidth <= 768) {
                                            setIsMobileDrawerOpen((prev) => !prev);
                                        } else {
                                            setIsSidebarCollapsed((prev) => !prev);
                                        }
                                    }}
                                    title="Toggle conversations sidebar"
                                    aria-label="Toggle conversations sidebar"
                                >
                                    <PanelLeft size={18} />
                                </button>
                                <button type="button" className="chat-back-btn" onClick={() => setSelectedUser(null)} aria-label="Back to chats">
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="12 19 5 12 12 5"/></svg>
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

                            <div className="chat-body-app" onClick={() => activeActionsMsgId && setActiveActionsMsgId(null)}>
                                <div className="chat-messages-inner">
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
                                                const { reply, body } = parseMessageContent(msg.msg);
                                                const isImageBody = body?.startsWith("__IMG__:");
                                                const isActionsActive = activeActionsMsgId === msg.msgId;
                                                const swipeOffset = swipeState.msgId === msg.msgId ? swipeState.offset : 0;
                                                return (
                                                    <React.Fragment key={msg.msgId || id}>
                                                        {showSeparator && (
                                                            <div className="chat-date-separator-pill">
                                                                <span>{msgDateStr}</span>
                                                            </div>
                                                        )}
                                                        <div
                                                            className={`message-row ${msg.sender === myMobileNo ? "sent" : "received"} ${isActionsActive ? "actions-active" : ""}`}
                                                            onClick={(e) => {
                                                                if (isActionsActive) e.stopPropagation();
                                                            }}
                                                        >
                                                            <div
                                                                className="message-bubble-wrapper"
                                                                style={{
                                                                    transform: swipeOffset ? `translateX(${swipeOffset}px)` : undefined,
                                                                    transition: swipeOffset ? "none" : "transform 180ms ease"
                                                                }}
                                                                onTouchStart={(e) => handleBubbleTouchStart(e, msg)}
                                                                onTouchMove={(e) => handleBubbleTouchMove(e, msg)}
                                                                onTouchEnd={() => handleBubbleTouchEnd(msg)}
                                                                onTouchCancel={() => handleBubbleTouchEnd(msg)}
                                                            >
                                                                <div className="message-bubble-app">
                                                                    {!msg.isDeletedForEveryone && reply && (
                                                                        <div className="reply-quote-box">
                                                                            <span className="reply-quote-sender">
                                                                                {reply.toSender === myMobileNo ? "You" : (selectedUserNameMOb || reply.toSender)}
                                                                            </span>
                                                                            <span className="reply-quote-text">{reply.toText}</span>
                                                                        </div>
                                                                    )}
                                                                    {msg.isDeletedForEveryone ? (
                                                                        <span className="message-text-content" style={{ fontStyle: "italic", opacity: 0.75 }}>This message was deleted</span>
                                                                    ) : isImageBody ? (
                                                                        <img
                                                                            src={body.slice(8)}
                                                                            alt="Attachment"
                                                                            className="chat-message-image"
                                                                            onClick={() => setPreviewImageUrl(body.slice(8))}
                                                                        />
                                                                    ) : (
                                                                        <span className="message-text-content">{body}</span>
                                                                    )}
                                                                    <div className="message-meta-app">
                                                                        {msg.isEdited && <span className="message-edited-tag">edited</span>}
                                                                        <span className="message-time-text">{formatMessageTime(msg.sentTime)}</span>
                                                                        {msg.sender === myMobileNo && renderStatusIcon(msg.status)}
                                                                    </div>
                                                                </div>
                                                                {!msg.isDeletedForEveryone && (
                                                                    <div className="message-hover-actions" role="toolbar" aria-label="Message actions">
                                                                        <button
                                                                            type="button"
                                                                            className="msg-action-icon-btn"
                                                                            onClick={() => handleStartReply(msg)}
                                                                            title="Reply"
                                                                            aria-label="Reply"
                                                                        >
                                                                            <Reply size={14} />
                                                                        </button>
                                                                        {!isImageBody && (
                                                                            <button
                                                                                type="button"
                                                                                className="msg-action-icon-btn"
                                                                                onClick={() => handleCopyMessage(msg.msg)}
                                                                                title="Copy message"
                                                                                aria-label="Copy message"
                                                                            >
                                                                                <Copy size={14} />
                                                                            </button>
                                                                        )}
                                                                        {msg.sender === myMobileNo && !isImageBody && (
                                                                            <button
                                                                                type="button"
                                                                                className="msg-action-icon-btn"
                                                                                onClick={() => handleStartEdit(msg)}
                                                                                title="Edit message"
                                                                                aria-label="Edit message"
                                                                            >
                                                                                <Pencil size={14} />
                                                                            </button>
                                                                        )}
                                                                        <button
                                                                            type="button"
                                                                            className="msg-action-icon-btn danger"
                                                                            onClick={() => handleDeleteClick(msg)}
                                                                            title="Delete message"
                                                                            aria-label="Delete message"
                                                                        >
                                                                            <Trash2 size={14} />
                                                                        </button>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </React.Fragment>
                                                );
                                            });
                                    })()}
                                    <div ref={chatEndRef} />
                                </div>
                            </div>

                            {/* Message Composer */}
                            <div className="composer-outer-container">
                                {replyingToMsg && (
                                    <div className="replying-banner">
                                        <div className="replying-banner-info">
                                            <span className="replying-banner-sender">
                                                Replying to {replyingToMsg.sender === myMobileNo ? "You" : (selectedUserNameMOb || replyingToMsg.sender)}
                                            </span>
                                            <span className="replying-banner-text">{getPreviewText(replyingToMsg.msg)}</span>
                                        </div>
                                        <button
                                            type="button"
                                            className="editing-cancel-btn"
                                            onClick={() => setReplyingToMsg(null)}
                                            aria-label="Cancel reply"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                )}
                                {editingMsg && (
                                    <div className="editing-banner">
                                        <span>Editing message</span>
                                        <button
                                            type="button"
                                            className="editing-cancel-btn"
                                            onClick={() => {
                                                setEditingMsg(null);
                                                setTypedMsg("");
                                            }}
                                            aria-label="Cancel edit"
                                        >
                                            <X size={14} />
                                        </button>
                                    </div>
                                )}
                                <form className="chat-input-bar-app" onSubmit={sendMessage}>
                                    <div className="pill-input-wrapper">
                                        <textarea
                                            ref={textareaRef}
                                            rows={1}
                                            placeholder="Type a message..."
                                            value={typedMsg}
                                            onChange={(e) => setTypedMsg(e.target.value)}
                                            onKeyDown={handleComposerKeyDown}
                                            aria-label="Message input"
                                        />
                                        <input
                                            type="file"
                                            accept="image/*"
                                            hidden
                                            ref={imageInputRef}
                                            onChange={handleImageUpload}
                                        />
                                        <button
                                            type="button"
                                            className="input-image-attachment-btn"
                                            onClick={() => !isUploadingImage && imageInputRef.current?.click()}
                                            title={isUploadingImage ? "Uploading..." : "Attach image"}
                                            aria-label="Attach image"
                                            disabled={isUploadingImage}
                                            style={{ opacity: isUploadingImage ? 0.5 : 1, cursor: isUploadingImage ? "wait" : "pointer" }}
                                        >
                                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
                                        </button>
                                    </div>
                                    <button
                                        type="submit"
                                        className="send-message-circle-fab"
                                        disabled={!typedMsg.trim() || isUploadingImage}
                                        aria-label="Send message"
                                        title="Send message"
                                    >
                                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/></svg>
                                    </button>
                                </form>
                            </div>
                        </>
                    ) : (
                        <div className="no-chat-selected-app">
                            {isSidebarCollapsed && (
                                <button
                                    type="button"
                                    className="sidebar-toggle-btn empty-state-sidebar-toggle"
                                    onClick={() => setIsSidebarCollapsed(false)}
                                    title="Show conversations sidebar"
                                    aria-label="Show conversations sidebar"
                                >
                                    <PanelLeft size={18} />
                                </button>
                            )}
                            <div className="empty-state-hero">
                                <div className="empty-chats-icon">
                                    <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
                                </div>
                                <h2>Select a conversation</h2>
                                <p>Choose an existing chat from the sidebar or start a new conversation.</p>
                                <button type="button" className="empty-start-chat-btn" onClick={() => setShowNewChatModal(true)}>
                                    + New Chat
                                </button>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </>
    );
}

export default ChatContainer;
