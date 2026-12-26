import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bot, Loader2, MessageSquarePlus, Send, Trash2 } from 'lucide-react';
import { apiRequest, formatErrorMessage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import StatusBadge from '../components/StatusBadge';

const PROMPTS_BY_ROLE = {
  REPORTER: [
    'Show my complaints still under review',
    'Summarize the status of all my complaints',
    'Find my electrical or plumbing complaints',
  ],
  ADMIN: [
    'Summarize all complaints by status',
    'List electrical complaints under review',
    'Show active users and technicians',
  ],
  TECHNICIAN: [
    'List my active assigned tasks',
    'Summarize my pending and rework reports',
    'Find assigned tasks related to water or lights',
  ],
};

export default function ChatbotPage() {
  const { user } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [activeSessionId, setActiveSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const loadSessions = useCallback(async () => {
    try {
      const res = await apiRequest('/chat/sessions');
      setSessions(res.data.sessions || []);
    } catch {
      // Ignore silent load errors
    }
  }, []);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  const openSession = async (sessionId) => {
    setError('');
    setActiveSessionId(sessionId);
    try {
      const res = await apiRequest(`/chat/sessions/${sessionId}`);
      setMessages(res.data.session.messages || []);
    } catch (err) {
      setError(formatErrorMessage(err));
    }
  };

  const startNewChat = () => {
    setActiveSessionId(null);
    setMessages([]);
    setError('');
  };

  const deleteSession = async (e, sessionId) => {
    e.stopPropagation();
    try {
      await apiRequest(`/chat/sessions/${sessionId}`, { method: 'DELETE' });
      if (activeSessionId === sessionId) startNewChat();
      loadSessions();
    } catch (err) {
      setError(formatErrorMessage(err));
    }
  };

  const sendPrompt = async (promptText) => {
    const text = (promptText ?? input).trim();
    if (!text || sending) return;
    setError('');
    setInput('');
    setSending(true);

    const tempUserMsg = { id: `tmp-${Date.now()}`, sender: 'USER', content: text };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const res = await apiRequest('/chat/messages', {
        method: 'POST',
        body: {
          message: text,
          ...(activeSessionId ? { session_id: activeSessionId } : {}),
        },
      });
      const { session_id: newSessionId, reply, filters_applied, matched_items } = res.data;
      setActiveSessionId(newSessionId);
      setMessages((prev) => [
        ...prev,
        {
          id: `ai-${Date.now()}`,
          sender: 'ASSISTANT',
          content: reply,
          matched_items,
          metadata: { filters_applied },
        },
      ]);
      loadSessions();
    } catch (err) {
      setError(formatErrorMessage(err));
      setMessages((prev) => prev.filter((m) => m.id !== tempUserMsg.id));
    } finally {
      setSending(false);
    }
  };

  const quickPrompts = PROMPTS_BY_ROLE[user?.role] || PROMPTS_BY_ROLE.REPORTER;

  return (
    <div className="grid h-[calc(100vh-8rem)] min-h-[520px] gap-4 lg:grid-cols-4">
      {/* Sessions Sidebar */}
      <div className="card flex flex-col overflow-hidden p-3">
        <button onClick={startNewChat} className="btn-primary mb-3 w-full">
          <MessageSquarePlus className="h-4 w-4" /> New Chat
        </button>
        <div className="flex-1 space-y-1 overflow-y-auto">
          {sessions.length === 0 ? (
            <p className="p-3 text-center text-xs text-slate-400">No conversations yet.</p>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                onClick={() => openSession(s.id)}
                className={`group flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm transition ${
                  activeSessionId === s.id
                    ? 'bg-brand-50 font-medium text-brand-700'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                <span className="truncate">{s.title}</span>
                <button
                  onClick={(e) => deleteSession(e, s.id)}
                  className="ml-2 text-slate-400 opacity-0 transition hover:text-rose-600 group-hover:opacity-100"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Chat Window */}
      <div className="card flex flex-col overflow-hidden lg:col-span-3">
        <div className="flex items-center gap-2 border-b border-slate-200 px-5 py-3">
          <Bot className="h-5 w-5 text-brand-600" />
          <div>
            <h1 className="text-sm font-bold text-slate-900">CampusFix AI Assistant</h1>
            <p className="text-xs text-slate-500">Role-scoped search, filtering & status insights ({user?.role})</p>
          </div>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto p-5">
          {messages.length === 0 && (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Bot className="mb-3 h-10 w-10 text-brand-200" />
              <p className="text-sm font-medium text-slate-700">Ask about complaints, tasks, or statuses</p>
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {quickPrompts.map((p) => (
                  <button
                    key={p}
                    onClick={() => sendPrompt(p)}
                    className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs text-slate-700 transition hover:border-brand-300 hover:bg-brand-50"
                  >
                    {p}
                  </button>
                ))}
              </div>
            </div>
          )}

          {messages.map((m) => (
            <div key={m.id} className={`flex ${m.sender === 'USER' ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm ${
                  m.sender === 'USER'
                    ? 'bg-brand-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-800'
                }`}
              >
                <p className="whitespace-pre-wrap">{m.content}</p>
                {Array.isArray(m.matched_items) && m.matched_items.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-2">
                    <p className="text-[11px] font-semibold uppercase text-slate-500">Matched Records</p>
                    {m.matched_items.map((item) => (
                      <Link
                        key={item.id}
                        to={`/complaints/${item.id}`}
                        className="flex items-center justify-between gap-2 rounded-lg bg-white px-3 py-2 text-xs shadow-sm transition hover:bg-brand-50"
                      >
                        <span className="truncate font-medium text-slate-900">
                          #{item.id} · {item.title}
                        </span>
                        <StatusBadge value={item.status} />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" /> Thinking...
              </div>
            </div>
          )}
        </div>

        {error && (
          <div className="mx-5 mb-2 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {error}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt();
          }}
          className="flex gap-2 border-t border-slate-200 p-4"
        >
          <input
            type="text"
            className="input flex-1"
            placeholder="Ask something like: Show my pending electrical complaints..."
            maxLength={1000}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={sending}
          />
          <button type="submit" disabled={sending || !input.trim()} className="btn-primary">
            <Send className="h-4 w-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
