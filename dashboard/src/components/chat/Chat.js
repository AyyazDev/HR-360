import React, { useCallback, useEffect, useRef, useState } from "react";
import axios from "axios";
import { useSelector } from "react-redux";
import { errorText } from "../../api";

const EMOJIS = ["😀", "😂", "😊", "😍", "👍", "👏", "🙏", "🎉", "🔥", "❤️", "✅", "😢"];
const POLL_MS = 4000;

const time = (d) => new Date(d).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const day = (d) => {
  const date = new Date(d);
  const today = new Date();
  const yesterday = new Date(today.getTime() - 86400000);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return date.toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" });
};
const merge = (old, fresh) => {
  const map = new Map(old.map((m) => [m._id, m]));
  fresh.forEach((m) => map.set(m._id, m));
  return [...map.values()].sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
};
const Avatar = ({ name, online, src }) => (
  <span className="chat-avatar">
    {src ? <img src={src} alt="" /> : name.slice(0, 2).toUpperCase()}
    {online && <i className="chat-online" />}
  </span>
);

const Chat = () => {
  const me = useSelector((state) => state.userLogin.userInfo);
  const [contacts, setContacts] = useState(null);
  const [search, setSearch] = useState("");
  const [activeId, setActiveId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [hasMore, setHasMore] = useState(false);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(null);
  const [showEmoji, setShowEmoji] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const scroller = useRef(null);
  const stick = useRef(true); // follow new messages only when already at the bottom
  const current = useRef(null); // ignore replies that arrive for a previous chat

  const [photos, setPhotos] = useState({});
  useEffect(() => {
    axios
      .get("/api/chat/avatars")
      .then(({ data }) => setPhotos(Object.fromEntries(data.map((u) => [u._id, u.avatar]))))
      .catch(() => {});
  }, []);

  const loadContacts = useCallback(async () => {
    const { data } = await axios.get("/api/chat/contacts");
    setContacts(data);
  }, []);

  const loadThread = useCallback(async (id, first) => {
    const { data } = await axios.get(`/api/chat/${id}`);
    if (current.current !== id) return;
    setMessages((old) => (first ? data.messages : merge(old, data.messages)));
    if (first) setHasMore(data.hasMore);
    window.dispatchEvent(new Event("chat-read"));
  }, []);

  useEffect(() => {
    let timer;
    let stopped = false;
    const tick = async (first) => {
      try {
        if (!document.hidden || first) {
          if (activeId) await loadThread(activeId, first);
          await loadContacts();
          setError("");
        }
      } catch (e) {
        setError(errorText(e));
      }
      if (!stopped) timer = setTimeout(tick, POLL_MS);
    };
    tick(true);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [activeId, loadContacts, loadThread]);

  useEffect(() => {
    const el = scroller.current;
    if (el && stick.current) el.scrollTop = el.scrollHeight;
  }, [messages]);

  const open = (id) => {
    if (id === activeId) return;
    current.current = id;
    stick.current = true;
    setActiveId(id);
    setMessages([]);
    setHasMore(false);
    setText("");
    setEditing(null);
    setShowEmoji(false);
  };

  const close = () => {
    current.current = null;
    setActiveId(null);
  };

  const loadOlder = async () => {
    try {
      stick.current = false;
      const id = activeId;
      const { data } = await axios.get(`/api/chat/${id}?before=${encodeURIComponent(messages[0].createdAt)}`);
      if (current.current !== id) return;
      setMessages((old) => merge(old, data.messages));
      setHasMore(data.hasMore);
    } catch (e) {
      setError(errorText(e));
    }
  };

  const send = async (event) => {
    if (event) event.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    try {
      const { data } = editing
        ? await axios.put(`/api/chat/messages/${editing}`, { text: body })
        : await axios.post(`/api/chat/${activeId}`, { text: body });
      if (!editing) stick.current = true;
      setMessages((old) => merge(old, [data]));
      setText("");
      setEditing(null);
      setShowEmoji(false);
      setError("");
      loadContacts().catch(() => {});
    } catch (e) {
      setError(errorText(e));
    }
    setSending(false);
  };

  const remove = async (id) => {
    if (!window.confirm("Delete this message for everyone?")) return;
    try {
      const { data } = await axios.delete(`/api/chat/messages/${id}`);
      setMessages((old) => merge(old, [data]));
    } catch (e) {
      setError(errorText(e));
    }
  };

  const active = contacts && contacts.find((c) => c._id === activeId);
  const shown = (contacts || []).filter((c) =>
    `${c.name} ${c.role}`.toLowerCase().includes(search.trim().toLowerCase())
  );
  const preview = (c) => {
    if (!c.last) return c.role;
    if (c.last.deleted) return "Message deleted";
    return `${c.last.from === me._id ? "You: " : ""}${c.last.text}`;
  };

  return (
    <section className="content-main chat-page">
      <h2 className="content-title">Chat</h2>
      {error && <div className="alert alert-danger py-2">{error}</div>}
      <div className={`chat${activeId ? " chat-open" : ""}`}>
        <aside className="chat-list">
          <input
            type="search"
            className="form-control"
            placeholder="Search people..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <ul>
            {shown.map((c) => (
              <li key={c._id}>
                <button type="button" className={c._id === activeId ? "active" : ""} onClick={() => open(c._id)}>
                  <Avatar name={c.name} online={c.online} src={photos[c._id]} />
                  <span className="chat-contact">
                    <span className="chat-row">
                      <b>{c.name}</b>
                      {c.last && <small>{day(c.last.createdAt) === "Today" ? time(c.last.createdAt) : day(c.last.createdAt)}</small>}
                    </span>
                    <span className="chat-row">
                      <span className="chat-preview">{preview(c)}</span>
                      {c.unread > 0 && <span className="unread-badge">{c.unread}</span>}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {!contacts && <p className="empty-note">Loading...</p>}
          {contacts && !shown.length && <p className="empty-note">No one found.</p>}
        </aside>

        <div className="chat-thread">
          {!active ? (
            <div className="chat-empty">
              <i className="fas fa-comments"></i>
              <p>Select a person to start a private chat.</p>
            </div>
          ) : (
            <>
              <header>
                <button type="button" className="chat-back" onClick={close} aria-label="Back">
                  <i className="fas fa-arrow-left"></i>
                </button>
                <Avatar name={active.name} online={active.online} src={photos[active._id]} />
                <span>
                  <b>{active.name}</b>
                  <small>
                    {active.role} ·{" "}
                    {active.online
                      ? "Online"
                      : active.lastSeen
                      ? `Last seen ${day(active.lastSeen)} ${time(active.lastSeen)}`
                      : "Offline"}
                  </small>
                </span>
              </header>

              <div
                className="chat-messages"
                ref={scroller}
                onScroll={(e) => {
                  const el = e.currentTarget;
                  stick.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80;
                }}
              >
                {hasMore && (
                  <button type="button" className="chat-older" onClick={loadOlder}>
                    Load older messages
                  </button>
                )}
                {!messages.length && <p className="empty-note">No messages yet. Say hello!</p>}
                {messages.map((m, i) => {
                  const mine = m.from === me._id;
                  const newDay = i === 0 || day(messages[i - 1].createdAt) !== day(m.createdAt);
                  return (
                    <React.Fragment key={m._id}>
                      {newDay && <div className="chat-day">{day(m.createdAt)}</div>}
                      <div className={`bubble ${mine ? "mine" : "theirs"}${m.deleted ? " gone" : ""}`}>
                        <span className="bubble-text">{m.deleted ? "This message was deleted" : m.text}</span>
                        <span className="bubble-meta">
                          {m.editedAt && !m.deleted && "edited · "}
                          {time(m.createdAt)}
                          {mine && !m.deleted && (
                            <span className={`ticks${m.readAt ? " read" : ""}`} title={m.readAt ? "Read" : "Sent"}>
                              {m.readAt ? " ✓✓" : " ✓"}
                            </span>
                          )}
                        </span>
                        {mine && !m.deleted && (
                          <span className="bubble-actions">
                            <button
                              type="button"
                              title="Edit"
                              onClick={() => {
                                setEditing(m._id);
                                setText(m.text);
                              }}
                            >
                              <i className="fas fa-pen"></i>
                            </button>
                            <button type="button" title="Delete" onClick={() => remove(m._id)}>
                              <i className="fas fa-trash-alt"></i>
                            </button>
                          </span>
                        )}
                      </div>
                    </React.Fragment>
                  );
                })}
              </div>

              <form className="chat-compose" onSubmit={send}>
                {editing && (
                  <div className="chat-editing">
                    Editing message
                    <button
                      type="button"
                      onClick={() => {
                        setEditing(null);
                        setText("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                )}
                {showEmoji && (
                  <div className="chat-emojis">
                    {EMOJIS.map((e) => (
                      <button type="button" key={e} onClick={() => setText((t) => t + e)}>
                        {e}
                      </button>
                    ))}
                  </div>
                )}
                <div className="chat-inputrow">
                  <button type="button" className="chat-tool" onClick={() => setShowEmoji((v) => !v)} aria-label="Emoji">
                    <i className="fas fa-smile"></i>
                  </button>
                  <textarea
                    rows="1"
                    maxLength="2000"
                    placeholder="Type a message..."
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) send(e);
                    }}
                  />
                  <button type="submit" className="chat-send" disabled={!text.trim() || sending} aria-label="Send">
                    <i className="fas fa-paper-plane"></i>
                  </button>
                </div>
              </form>
            </>
          )}
        </div>
      </div>
    </section>
  );
};

export default Chat;
