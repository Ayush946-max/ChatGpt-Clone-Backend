import { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";
import { io } from "socket.io-client";

function ChatApp({ onLogout }) {
  const [conversations, setConversations] = useState([]);
  const [currentChatId, setCurrentChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState("");
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [darkMode, setDarkMode] = useState(true);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();
  const [socket, setSocket] = useState(null);

  useEffect(() => {
    axios
      .get("https://chatgpt-clone-backend-apwa.onrender.com/api/chat", {
        withCredentials: true,
      })
      .then((res) => {
        setConversations(res.data.chats.reverse());

        if (res.data.chats.length > 0 && !currentChatId) {
          const firstChat = res.data.chats[0];
          setCurrentChatId(firstChat._id);
          getMessages(firstChat._id);
        }
      });

    let socketInstance = io("https://chatgpt-clone-backend-apwa.onrender.com", { withCredentials: true });
    setSocket(socketInstance);

    socketInstance.on("ai-response", (data) => {
      const botMessage = {
        chat: data.chat,
        content: data.content || "No response received",
        timestamp: getTimestamp(),
      };

      setMessages((prev) => [...prev, botMessage]);
      setLoading(false);
    });

    return () => {
      if (socketInstance) {
        socketInstance.disconnect();
      }
    };
  }, []);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const createNewChat = async () => {
    const title = window.prompt("chat name", "");

    if (!title?.trim()) return;

    if (conversations.some((c) => c.title === title)) {
      setToast("Chat already exists, use a unique name");
      setTimeout(() => setToast(""), 2000);
      return;
    }

    const res = await axios.post(
      "https://chatgpt-clone-backend-apwa.onrender.com/api/chat",
      {
        title: title,
      },
      {
        withCredentials: true,
      },
    );

    const newChatId = res.data.chat._id;
    const newChat = {
      _id: newChatId,
      title: res.data.chat.title,
      createdAt: res.data.chat.createdAt,
    };
    setConversations((prev) => [...prev, newChat]);
    setCurrentChatId(newChatId);
    setMessages([]);
    setInput("");
  };

  const getMessages = async (chatId) => {
    const res = await axios.get(
      `https://chatgpt-clone-backend-apwa.onrender.com/api/chat/messages/${chatId}`,
      { withCredentials: true },
    );

    setMessages(
      res.data.messages.map((msg) => ({
        _id: msg._id,
        chat: msg.chat,
        role: msg.role,
        content: msg.content,
        timestamp: new Date(msg.createdAt).toLocaleTimeString([], {
          hour: "2-digit",
          minute: "2-digit",
        }),
      })),
    );
  };

  // Switch to different chat
  const switchChat = (chatId) => {
    const chat = conversations.find((c) => c._id === chatId);

    if (chat) {
      setCurrentChatId(chatId);
      getMessages(chatId);
      setInput("");
      setError("");
    }
  };

  // Delete conversation
  const deleteConversation = async (e, chatId) => {
    e.stopPropagation();

    const res = await axios.delete(`https://chatgpt-clone-backend-apwa.onrender.com/api/chat/${chatId}`, {
      withCredentials: true,
    });
    setToast(res.data.message);
    setTimeout(() => setToast(""), 2000);

    setConversations((prev) => prev.filter((c) => c._id !== chatId));
    if (currentChatId === chatId) {
      if (conversations.length > 1) {
        const nextChat = conversations.find((c) => c._id !== chatId);
        switchChat(nextChat._id);
      } else {
        createNewChat();
      }
    }
  };

  // Update current chat title based on first message
  // const updateChatTitle = (chatId, firstMessage) => {
  //   setConversations((prev) =>
  //     prev.map((c) =>
  //       c._id === chatId
  //         ? {
  //             ...c,
  //             title:
  //               firstMessage.substring(0, 20) +
  //               (firstMessage.length > 20 ? "..." : ""),
  //           }
  //         : c,
  //     ),
  //   );
  // };

  const sendMessage = async () => {
    if (!input || !input.trim() || !currentChatId) return;

    const userMessage = {
      chat: currentChatId,
      content: input,
      role: "user",
      timestamp: getTimestamp(),
    };
    setMessages([...messages, userMessage]);

    // Update chat title if it's the first message
    // if (currentChatId) {
    //   if (messages.length === 0) {
    //     updateChatTitle(currentChatId, input);
    //   }
    // }

    setInput("");
    setLoading(true);
    setError("");

    try {
      socket.emit("ai-message", {
        chat: currentChatId,
        content: input,
      });
    } catch (error) {
      setError(error.message);
      setMessages((prev) => [...prev, error.message]);

      // Update conversation with error message
      setConversations((prev) =>
        prev.map((c) =>
          c._id === currentChatId ? { ...c, messages: messages } : c,
        ),
      );
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      sendMessage();
    }
  };

  const handleLogoutClick = () => {
    onLogout();
    navigate("/login");
  };

  const getTimestamp = () => {
    const now = new Date();
    return now.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  };

  const handleCopy = async (text) => {
    try {
      await navigator.clipboard.writeText(text);
      setToast({ type: "success", message: "Copied to clipboard" });
      setTimeout(() => setToast(""), 1500);
    } catch (err) {
      setToast("Copy failed");
    }
  };


  return (
    <div
      className={`relative flex h-screen font-sans ${darkMode ? "bg-gray-900" : "bg-white"}`}
    >
      {toast && (
        <>
          {/* <div className="absolute h-18 w-screen backdrop-blur-lg "></div> */}
          <div
            className={`absolute top-2 left-1/2 translate-x-[-1/2] p-3 backdrop-blur-lg rounded-lg text-sm border z-51 ${
              toast.type === "success"
                ? "bg-green-900/20 text-green-400 border-green-700/50"
                : "bg-red-900/20 text-red-400 border-red-700/50"
            }`}
          >
            {toast && toast.message}
          </div>
        </>
      )}

      {/* Sidebar */}
      <div
        className={`fixed lg:relative z-40 h-screen transition-all duration-300 flex flex-col overflow-hidden ${
          sidebarOpen ? "w-64" : "w-0"
        } ${darkMode ? "bg-gray-950 border-gray-800" : "bg-gray-100 border-gray-300"} border-r`}
      >
        {/* Sidebar Header */}
        <div
          className={`flex justify-between items-center p-2.5 border-b ${darkMode ? "border-gray-800" : "border-gray-300"}`}
        >
          <h1
            className={`font-bold text-xl tracking-wide my-2 ${darkMode ? "text-white" : "text-black"}`}
          >
            Chats
          </h1>
          <button
            onClick={createNewChat}
            className={`p-2 rounded-lg font-medium transition text-xs ${
              darkMode
                ? "bg-indigo-500/90 hover:bg-indigo-600/70 text-white"
                : "bg-slate-300 hover:bg-slate-400 text-black"
            }`}
          >
            <span>+ New Chat</span>
          </button>
        </div>

        {/* Chat History */}
        <div className="flex-1 overflow-y-auto p-2">
          {conversations.length === 0 ? (
            <div
              className={`text-center text-sm py-8 ${darkMode ? "text-gray-400" : "text-gray-500"}`}
            >
              No conversations yet
            </div>
          ) : (
            <div className="space-y-2">
              {conversations?.map((chat) => (
                <div
                  key={chat._id}
                  onClick={() => switchChat(chat._id)}
                  className={`p-3 rounded-lg cursor-pointer text-sm transition group ${
                    currentChatId === chat._id
                      ? darkMode
                        ? "border border-blue-500/50 text-white"
                        : "border border-blue-300 text-black"
                      : darkMode
                        ? "text-gray-300 hover:bg-gray-800"
                        : "text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="truncate flex-1">{chat.title}</span>
                    <button
                      onClick={(e) => deleteConversation(e, chat._id)}
                      className={`opacity-0 group-hover:opacity-100 transition ml-2 ${
                        darkMode
                          ? "text-gray-400 hover:text-red-400"
                          : "text-gray-500 hover:text-red-600"
                      }`}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Sidebar Footer */}
        <div
          className={`p-3 border-t ${darkMode ? "border-gray-800" : "border-gray-300"}`}
        >
          <button
            onClick={handleLogoutClick}
            className={`w-full text-xs font-semibold px-3 py-2.5 rounded transition ${
              darkMode
                ? "bg-red-900/20 text-red-400 hover:bg-red-900/40"
                : "bg-red-100 text-red-700 hover:bg-red-200"
            }`}
          >
            Logout
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        {/* Top Bar */}
        <div
          className={`flex items-center justify-between px-4 py-2.5 ${
            darkMode
              ? "bg-gray-800 border-gray-700"
              : "bg-gray-100 border-gray-300"
          } border-b`}
        >
          {/* Left: Sidebar Toggle */}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className={`text-xl ${darkMode ? "text-white" : "text-black"}`}
            title={sidebarOpen ? "Close sidebar" : "Open sidebar"}
          >
            {sidebarOpen ? "✕" : "☰"}
          </button>

          {/* Center: Title */}
          <h1
            className={`font-semibold text-lg ${darkMode ? "text-white" : "text-black"}`}
          >
            Chat Assistant
          </h1>

          {/* Right: Theme Toggle */}
          <button
            onClick={() => setDarkMode(!darkMode)}
            className={`px-3 py-2.5 rounded-full text-sm transition ${
              darkMode
                ? "bg-gray-700 hover:bg-gray-600 text-white"
                : "bg-gray-300 hover:bg-gray-400 text-black"
            }`}
            title={darkMode ? "Switch to light mode" : "Switch to dark mode"}
          >
            {darkMode ? "☀️" : "🌙"}
          </button>
        </div>

        {/* Messages Container */}
        <div
          className={`chat-scroll flex-1 overflow-y-auto p-4 lg:p-6 lg:px-32 space-y-4${
            darkMode ? "bg-gray-900" : "bg-white"
          }`}
        >
          {messages.length === 0 && (
            <div
              className={`flex justify-center items-center h-180 lg:h-140 ${darkMode ? "text-white" : "text-black"}`}
            >
              <div className="text-center">
                <div
                  className={`text-4xl mb-4 ${darkMode ? "opacity-30" : "opacity-20"}`}
                >
                  💭
                </div>
                <small
                  className={`select-none ${darkMode ? "opacity-50" : "opacity-60"}`}
                >
                  No messages yet. <br /> Start the conversation...
                </small>
              </div>
            </div>
          )}

          {messages.map((msg, index) => (
            <div
              key={index}
              className={`flex ${msg?.role == "user" ? "justify-end" : "justify-start"}`}
            >
              <div className="max-w-xs lg:max-w-md group">
                <div
                  className={`inline-block px-4 py-1 rounded-xl ${
                    msg?.role == "user"
                      ? "bg-indigo-700 text-white rounded-br-none"
                      : darkMode
                        ? "bg-gray-700 text-white rounded-bl-none"
                        : "bg-gray-300 text-black rounded-bl-none"
                  }`}
                >
                  <div className="relative">
                    <p className="whitespace-pre-wrap wrap-break-word">
                      {msg.content}
                    </p>
                    <div
                      className={`absolute opacity-0 top-8 ${msg.role == "user" ? "right-0" : "left-0"} flex gap-2 group-hover:opacity-100 transition duration-200`}
                    >
                      <div
                        className="cursor-pointer text-gray-400 hover:text-white text-xs z-10 active:scale-95 transition-transform"
                        onClick={() => handleCopy(msg.content)}
                      >
                        Copy
                      </div>
                    </div>
                  </div>
                </div>
                <div
                  className={`text-xs mt-1 px-2 group-hover:opacity-0 transition duration-200 ${
                    darkMode ? "text-white/50" : "text-black/50"
                  } ${msg.role === "user" ? "text-end" : ""}`}
                >
                  <small>{msg.timestamp}</small>
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex justify-start animate-fadeIn">
              <div
                className={`rounded-2xl rounded-bl-sm px-5 py-3.5 shadow-md backdrop-blur-sm ${
                  darkMode
                    ? "bg-gray-700/90 border border-gray-600/50"
                    : "bg-white/90 border border-gray-200"
                }`}
              >
                <div className="flex items-center space-x-2">
                  {/* Spinner */}
                  {/* <div className="relative flex items-center justify-center">
                    <div
                      className={`w-4 h-4 rounded-full border-2 border-t-transparent animate-spin ${
                        darkMode ? "border-blue-400" : "border-blue-600"
                      }`}
                    ></div>
                  </div> */}

                  {/* Dots */}
                  <div className="flex space-x-1.5 pr-12">
                    <span
                      className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                        darkMode ? "bg-indigo-400" : "bg-indigo-600"
                      }`}
                      style={{ animationDelay: "0s" }}
                    ></span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                        darkMode ? "bg-indigo-400" : "bg-indigo-600"
                      }`}
                      style={{ animationDelay: "0.3s" }}
                    ></span>
                    <span
                      className={`w-1.5 h-1.5 rounded-full animate-pulse ${
                        darkMode ? "bg-indigo-400" : "bg-indigo-600"
                      }`}
                      style={{ animationDelay: "0.6s" }}
                    ></span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {error && (
            <div className="flex justify-center">
              <div
                className={`text-sm rounded px-3 py-2 border ${
                  darkMode
                    ? "bg-red-900/30 text-red-300 border-red-700/50"
                    : "bg-red-100 text-red-700 border-red-300"
                }`}
              >
                {error}
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Input Area */}
        {conversations.length > 0 && (
          <div className={`p-1 m-1 lg:pb-4`}>
            <div
              className={`flex gap-2 rounded-full lg:w-2/3 mx-auto ${darkMode ? "bg-black/50" : "bg-white/70 text-black border border-gray-300"}`}
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                disabled={loading || !currentChatId}
                className={`flex-1 p-4 rounded-full lg:p-5 focus:outline-none transition ${
                  darkMode
                    ? "text-white placeholder:text-white/70"
                    : "focus:bg-white placeholder:text-black/70"
                } ${loading || !currentChatId ? "opacity-50 cursor-not-allowed" : ""}`}
                placeholder="Type your message..."
              />
              <button
                onClick={sendMessage}
                disabled={loading || input.trim() === "" || !currentChatId}
                className={`mr-3 my-2 px-4 lg:px-5 rounded-full font-black text-xl transition bg-indigo-700 text-white ${
                  loading || input.trim() === "" || !currentChatId
                    ? "opacity-50 cursor-not-allowed"
                    : "active:scale-95"
                } `}
              >
                {"⇡"}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Mobile Sidebar Overlay */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 lg:hidden z-30"
          onClick={() => setSidebarOpen(false)}
        />
      )}
    </div>
  );
}

export default ChatApp;
