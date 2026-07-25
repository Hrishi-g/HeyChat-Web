import { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./Home.css";

function Home() {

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

    const selectedUserRef = useRef(null);
    const myMobileNoRef = useRef("");

    useEffect(() => {
        selectedUserRef.current = selectedUser;
    }, [selectedUser]);

    useEffect(() => {
        console.log("searchResult changed:", searchResult);
    }, [searchResult]);
    useEffect(() => {
        const establishWsConnection = async () => {
            try {
                // Fetch logged-in user details to get myMobileNo
                const meRes = await axios.get(
                    "http://localhost:8080/user/me",
                    {
                        withCredentials: true
                    }
                );
                console.log("Me res data: ", meRes.data);
                setMyMobileNo(meRes.data.mblNo);
                setMyName(meRes.data.name);
                myMobileNoRef.current = meRes.data.mblNo;
                console.log("My mobile number:", meRes.data.mblNo);

                // 1. Fetch all user chats first
                try {
                    const chatRes = await axios.get(
                        "http://localhost:8080/user/allHomeChats",
                        {
                            withCredentials: true
                        }
                    );
                    const sortedChats = (chatRes.data || []).sort((a, b) => new Date(b.lastMessageTime) - new Date(a.lastMessageTime));
                    setChats(sortedChats);
                    console.log("Loaded home chats:", sortedChats);
                } catch (chatErr) {
                    console.error("Failed to load initial chats:", chatErr);
                }

                // 2. Fetch the one-time ticket
                const res = await axios.post(
                    "http://localhost:8080/secure/ws-ticket",
                    {},
                    {
                        withCredentials: true
                    }
                );
                const ticket = res.data;
                console.log("One-time ticket acquired:", ticket);

                // 3. Open WebSocket connection
                const ws = new WebSocket(`ws://localhost:8080/chat?ticket=${ticket}`);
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
                                setMessages((prev) => [
                                    ...prev,
                                    {
                                        sender: data.sender,
                                        receiver: data.receiver,
                                        msg: data.message,
                                        sentTime: new Date(data.timeStamp).toISOString(),
                                        status: data.status
                                    }
                                ]);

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
            const res = await axios.post(
                "http://localhost:8080/user/chats",
                {
                    receiver: chat.chatUser
                },
                {
                    withCredentials: true
                }
            );

            setMessages(res.data);
            console.log(res.data);
        } catch (err) {
            console.log(err);
        }
    };
    
    const sendMessage = (e) => {
        if (e) e.preventDefault();
        if (!typedMsg.trim() || !selectedUser || !socketRef.current) return;

        const payload = {
            type: "CHAT",
            sender: myMobileNo,
            receiver: selectedUser,
            message: typedMsg
        };

        if (socketRef.current.readyState === WebSocket.OPEN) {
            socketRef.current.send(JSON.stringify(payload));
            setTypedMsg("");
        } else {
            console.error("WebSocket is not open. Current state:", socketRef.current.readyState);
        }
    };

    const searchNewUser = async (e) => {
        if(e) e.preventDefault();
        if (!searchMob.trim()) return;
        try {
            const res = await axios.post(
                "http://localhost:8080/user/getNewUser",
                {   
                    receiver: searchMob
                },
                {
                    withCredentials: true
                }
            );
            console.log("Search response:", res.data);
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
            const chatRes = await axios.post(
                "http://localhost:8080/user/chats",
                {
                    receiver: user.mblNo
                },
                {
                    withCredentials: true
                }
            );
            setMessages(chatRes.data);
            setSearchResult(null); // Close the modal
            setSearchMob(""); // Clear the search input
        } catch (err) {
            console.error("Error starting chat:", err);
        }
    };;

    return (
        <div className="home-container">
            <div className="home-navbar">
                <div>
                    <h1>Chat App</h1>
                </div>
                <div>
                    <form onSubmit={(e) => searchNewUser(e, searchMob)}>
                        <input type="search" placeholder="Enter Number to search" value={searchMob}
                                    onChange={(e) => setSearchMob(e.target.value)}/>
                        <button type="submit">Search</button>
                    </form>
                </div>
                <div>
                    <span>{myName}</span>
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
            <div className="left-right-container">
                <div className="home-left">
                    {chats.map((chat,id) => (
                        <div className={`msg-container ${selectedUser === chat.chatUser ? "active" : ""}`} key={id} onClick={() => getChats(chat) & setselectedUserNameMOb(chat.chatUserName || chat.chatUser)}>
                            <div className="user-img">
                                {(chat.chatUserName || chat.chatUser).charAt(0).toUpperCase()}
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

                <div className="home-right">
                    {selectedUser ? (
                        <>
                            <div className="chat-header">
                                <h2>{selectedUserNameMOb}</h2>
                            </div>
                            <div className="chat-body">
                                {messages.map((msg, id) => (
                                    <div
                                        key={id}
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
                                                        {msg.status === 'READ' || msg.status === 'SEEN' ? '✓✓' : msg.status === 'DELIVERED' ? '✓✓' : '✓'}
                                                    </span>
                                                )}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                            <form className="chat-footer" onSubmit={sendMessage}>
                                <input
                                    type="text"
                                    placeholder="Type a message"
                                    value={typedMsg}
                                    onChange={(e) => setTypedMsg(e.target.value)}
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