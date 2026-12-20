"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import type { ChatMessage, ChatReply, Conversation } from "@/lib/types";
import { btnGhost, btnPrimary, input } from "@/lib/ui";
import RequireAuth from "@/components/RequireAuth";
import { useStore } from "@/components/StoreProvider";

const SUGGESTIONS = ["Show me headphones under $150", "Which products are low on stock?", "Where is my latest order?", "What is your return policy?"];

function ChatView() {
  const { store } = useStore();
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const bottom = useRef<HTMLDivElement>(null);

  const loadConversations = useCallback(() => {
    api<Conversation[]>("/agents/conversations").then(setConversations).catch(() => {});
  }, []);
  useEffect(loadConversations, [loadConversations]);
  useEffect(() => { bottom.current?.scrollIntoView({ behavior: "smooth" }); }, [messages, busy]);

  async function open(id: number) {
    setActiveId(id);
    setMessages(await api<ChatMessage[]>(`/agents/conversations/${id}/messages`));
  }

  function newChat() { setActiveId(null); setMessages([]); }

  async function remove(id: number) {
    await api(`/agents/conversations/${id}`, { method: "DELETE" });
    if (activeId === id) newChat();
    loadConversations();
  }

  async function send(content: string) {
    const message = content.trim();
    if (!message || busy) return;
    setText("");
    setMessages((m) => [...m, { id: -Date.now(), role: "user", agent: null, content: message }]);
    setBusy(true);
    try {
      const res = await api<ChatReply>("/agents/chat", {
        method: "POST",
        body: { message, conversation_id: activeId, store_id: store?.id ?? 1 },
      });
      setActiveId(res.conversation_id);
      setMessages((m) => [...m, { id: -Date.now() - 1, role: "assistant", agent: res.agent, content: res.response }]);
      loadConversations();
    } catch (err) {
      setMessages((m) => [...m, { id: -Date.now() - 1, role: "assistant", agent: null, content: `Sorry, something went wrong: ${(err as Error).message}` }]);
    } finally { setBusy(false); }
  }

  return (
    <div className="grid gap-4 md:grid-cols-4">
      <aside className="space-y-2 md:col-span-1">
        <button className={`${btnPrimary} w-full`} onClick={newChat}>+ New chat</button>
        <div className="max-h-[55vh] space-y-1 overflow-y-auto">
          {conversations.map((c) => (
            <div key={c.id} className={`flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm ${c.id === activeId ? "bg-indigo-50" : "hover:bg-gray-100"}`}>
              <button className="flex-1 truncate text-left" onClick={() => open(c.id)}>{c.title}</button>
              <button className="text-gray-400 hover:text-red-600" onClick={() => remove(c.id)} aria-label="Delete conversation">×</button>
            </div>
          ))}
        </div>
      </aside>

      <section className="md:col-span-3">
        <div className="h-[60vh] space-y-3 overflow-y-auto rounded-2xl border border-white bg-white/90 p-4 shadow-md shadow-indigo-100">
          {messages.length === 0 && (
            <div className="space-y-2">
              <p className="text-sm text-gray-500">Ask about products, stock, your orders or store policies{store ? ` at ${store.name}` : ""}.</p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((s) => <button key={s} className={btnGhost} onClick={() => send(s)}>{s}</button>)}
              </div>
            </div>
          )}
          {messages.map((m) => (
            <div key={m.id} className={m.role === "user" ? "text-right" : ""}>
              <div className={`inline-block max-w-[85%] whitespace-pre-wrap rounded-xl px-3 py-2 text-left text-sm ${m.role === "user" ? "bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow" : "bg-purple-50 text-gray-800"}`}>
                {m.content}
              </div>
              {m.agent && <div className="mt-1 text-xs text-gray-400">✨ {m.agent} agent</div>}
            </div>
          ))}
          {busy && <p className="text-sm text-gray-400">Thinking...</p>}
          <div ref={bottom} />
        </div>
        <form onSubmit={(e) => { e.preventDefault(); send(text); }} className="mt-3 flex gap-2">
          <input className={input} value={text} onChange={(e) => setText(e.target.value)} placeholder="Type a message..." maxLength={2000} />
          <button className={btnPrimary} disabled={busy}>Send</button>
        </form>
      </section>
    </div>
  );
}

export default function ChatPage() {
  return <RequireAuth><ChatView /></RequireAuth>;
}
