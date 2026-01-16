import { useEffect, useRef, useState } from "react";
import "./App.css";

function App() {
  const [socket, setSocket] = useState(null);
  const [message, setMessage] = useState("");
  const [messages, setMessages] = useState([]);
  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  const url = import.meta.env.VITE_BackendUrl;
  // console.log(url);

  const MAX_MESSAGE_LENGTH = 300; // characters
  const RATE_LIMIT_MS = 1000; // 1 message per second

  const lastSentTimeRef = useRef(0);

  // Load messages from localStorage on mount
  useEffect(() => {
    const savedMessages = localStorage.getItem("chatMessages");
    if (savedMessages) {
      try {
        const parsed = JSON.parse(savedMessages);
        const messagesWithDates = parsed.map((msg) => ({
          ...msg,
          time: new Date(msg.time),
        }));
        setMessages(messagesWithDates);
      } catch (error) {
        console.error("Error loading messages:", error);
      }
    }
  }, []);

  // Save messages to localStorage whenever they change
  useEffect(() => {
    if (messages.length > 0) {
      localStorage.setItem("chatMessages", JSON.stringify(messages));
    }
  }, [messages]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  const clearChat = () => {
    if (window.confirm("Are you sure you want to clear all messages?")) {
      setMessages([]);
      localStorage.removeItem("chatMessages");
    }
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const sendMessage = () => {
    if (!socket) {
      console.log("Socket not connected");
      return;
    }

    const messageToSend = inputRef.current?.value || "";
    const trimmedMessage = messageToSend.trim();

    if (messageToSend.trim() === "") {
      console.log("Empty message");
      return;
    }

    // ❌ Empty check
    if (trimmedMessage === "") {
      console.log("Empty message");
      return;
    }

    // ❌ Length check
    if (trimmedMessage.length > MAX_MESSAGE_LENGTH) {
      alert(`Message too long! Max ${MAX_MESSAGE_LENGTH} characters allowed.`);
      return;
    }

    // ❌ Rate limit check
    const now = Date.now();
    if (now - lastSentTimeRef.current < RATE_LIMIT_MS) {
      console.log("You're sending messages too fast");
      return;
    }

    // ✅ Passed all checks
    lastSentTimeRef.current = now;

    setMessages((prev) => [
      ...prev,
      { text: messageToSend, isMine: true, time: new Date() },
    ]);

    socket.send(messageToSend);
    console.log("Sent:", messageToSend);

    if (inputRef.current) {
      inputRef.current.value = "";
    }
    setMessage("");
  };

  useEffect(() => {
    const ws = new WebSocket(url);

    ws.onopen = () => {
      console.log("WebSocket Connected");
      setSocket(ws);
    };

    ws.onmessage = (ev) => {
      setMessages((prev) => [
        ...prev,
        {
          text: ev.data,
          isMine: false,
          time: new Date(),
        },
      ]);
    };

    ws.onerror = (error) => {
      console.error("WebSocket Error:", error);
    };

    ws.onclose = () => {
      console.log("WebSocket Disconnected");
    };

    return () => {
      ws.close();
    };
  }, []);

  return (
    <div className="app-root">
      <div className="app-container">
        <div className="chat-card">
          {/* Header */}
          <div className="chat-header">
            <span>💬 Chat</span>

            {messages.length > 0 && (
              <button className="btn-destructive" onClick={clearChat}>
                🗑️ Clear
              </button>
            )}
          </div>

          {/* Messages */}
          <div className="chat-messages">
            {messages.length === 0 && (
              <div className="chat-empty">No messages yet. Start chatting!</div>
            )}

            {messages.map((msg, index) => (
              <div
                key={index}
                className={`message-row ${msg.isMine ? "mine" : "theirs"}`}
              >
                <div
                  className={`message-bubble ${msg.isMine ? "mine" : "theirs"}`}
                >
                  <div
                    className="message-text"
                    style={{
                      textAlign: msg.isMine ? "right" : "left",
                    }}
                  >
                    {msg.text}
                  </div>
                  <div
                    className="message-time"
                    style={{
                      textAlign: msg.isMine ? "right" : "left",
                    }}
                  >
                    {msg.time.toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </div>
                </div>
              </div>
            ))}

            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <div className="chat-input-area">
            <input
              ref={inputRef}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Type a message..."
              className="chat-input"
            />

            <button className="btn-primary" onClick={sendMessage}>
              Send
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default App;
