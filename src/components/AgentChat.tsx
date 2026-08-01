import { useState, useEffect, useRef, useCallback } from "react";
import { Send, Radio, Users, Lock, MessageSquare } from "lucide-react";
import { supabase } from "../lib/supabase";
import { useAuth } from "../lib/auth";
import { formatTime } from "../sim";

interface ChatMessage {
  id: string;
  agent_id: string;
  content: string;
  is_hex: boolean;
  created_at: string;
}

const HEX_INTERVAL_MS = 5 * 60 * 1000; // 5 minutes

function toHex(text: string): string {
  return Array.from(text)
    .map((c) => c.charCodeAt(0).toString(16).padStart(2, "0"))
    .join(" ");
}

export default function AgentChat() {
  const { agentId } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [onlineAgents, setOnlineAgents] = useState<string[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);
  const tickRef = useRef<number>(0);

  // Load initial messages
  useEffect(() => {
    const loadMessages = async () => {
      const { data } = await supabase
        .from("chat_messages")
        .select("*")
        .order("created_at", { ascending: true })
        .limit(100);
      if (data) setMessages(data);
    };
    loadMessages();
  }, []);

  // Subscribe to realtime updates
  useEffect(() => {
    const channel = supabase
      .channel("chat_messages")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "chat_messages" },
        (payload) => {
          setMessages((prev) => [...prev, payload.new as ChatMessage].slice(-100));
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "chat_messages" },
        (payload) => {
          setMessages((prev) =>
            prev.map((m) => (m.id === (payload.new as ChatMessage).id ? (payload.new as ChatMessage) : m))
          );
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Track online agents (simple: unique agents in last 2 minutes)
  useEffect(() => {
    const updateAgents = () => {
      const twoMinAgo = Date.now() - 2 * 60 * 1000;
      const recent = messages.filter((m) => new Date(m.created_at).getTime() > twoMinAgo);
      const agents = [...new Set(recent.map((m) => m.agent_id))];
      setOnlineAgents(agents);
    };
    updateAgents();
  }, [messages]);

  // Hex conversion tick - checks every second for messages older than 5 min
  useEffect(() => {
    const interval = setInterval(async () => {
      tickRef.current++;
      const now = Date.now();
      const toConvert = messages.filter((m) => {
        const age = now - new Date(m.created_at).getTime();
        return !m.is_hex && age >= HEX_INTERVAL_MS;
      });

      if (toConvert.length > 0) {
        // Update in DB
        await Promise.all(
          toConvert.map((m) =>
            supabase
              .from("chat_messages")
              .update({ content: toHex(m.content), is_hex: true })
              .eq("id", m.id)
          )
        );
      }

      // Also re-render to update countdown timers
      if (tickRef.current % 1 === 0) {
        setMessages((prev) => [...prev]);
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [messages]);

  const handleSend = useCallback(async () => {
    if (!input.trim() || !agentId) return;
    const content = input.trim();
    setInput("");
    await supabase.from("chat_messages").insert({
      agent_id: agentId,
      content,
      is_hex: false,
    });
  }, [input, agentId]);

  const getRemainingTime = (createdAt: string) => {
    const age = Date.now() - new Date(createdAt).getTime();
    const remaining = HEX_INTERVAL_MS - age;
    if (remaining <= 0) return 0;
    return Math.ceil(remaining / 1000);
  };

  return (
    <div className="flex flex-col panel h-full min-h-0">
      {/* Header */}
      <div className="panel-header">
        <div className="flex items-center gap-2">
          <Radio size={13} className="text-[#4a9a9a]" strokeWidth={1.5} />
          <span className="label">AGENT COMMS // ENCRYPTED</span>
        </div>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 bg-[#5a8a4a] rounded-full blink" />
          <span className="label-faint">LIVE</span>
        </div>
      </div>

      {/* Online agents */}
      <div className="flex items-center gap-2 px-3 py-1.5 border-b border-[#2a3239] bg-[#0d1013] overflow-x-auto">
        <Users size={11} className="text-[#525c64] flex-shrink-0" strokeWidth={1.5} />
        <span className="label-faint flex-shrink-0">ONLINE</span>
        {onlineAgents.length === 0 && agentId && (
          <span className="text-[9px] text-[#8a9a6b] tracking-[0.05em]">{agentId}</span>
        )}
        {onlineAgents.map((a) => (
          <span key={a} className="text-[9px] text-[#8a9a6b] tracking-[0.05em] whitespace-nowrap">
            {a}
          </span>
        ))}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto px-2 py-2 space-y-1.5 min-h-0">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full gap-2">
            <MessageSquare size={24} className="text-[#3d4750]" strokeWidth={1} />
            <span className="label-faint">NO TRANSMISSIONS // STAND BY</span>
          </div>
        )}
        {messages.map((m) => {
          const isOwn = m.agent_id === agentId;
          const remaining = getRemainingTime(m.created_at);
          return (
            <div
              key={m.id}
              className={`flex flex-col gap-0.5 ${isOwn ? "items-end" : "items-start"} fade-in`}
            >
              <div className="flex items-center gap-1.5 px-1">
                <span className="text-[9px] text-[#8a9a6b] font-bold tracking-[0.05em]">{m.agent_id}</span>
                <span className="text-[8px] text-[#525c64] mono">{formatTime(new Date(m.created_at).getTime())}</span>
                {m.is_hex && (
                  <span className="flex items-center gap-0.5 text-[8px] text-[#c79a3a] tracking-[0.08em]">
                    <Lock size={8} strokeWidth={1.5} />
                    HEX
                  </span>
                )}
                {!m.is_hex && remaining > 0 && remaining <= 60 && (
                  <span className="text-[8px] text-[#c79a3a]/60 tracking-[0.05em] mono">
                    T-{remaining}s
                  </span>
                )}
                {!m.is_hex && remaining > 60 && (
                  <span className="text-[8px] text-[#525c64] tracking-[0.05em] mono">
                    T-{Math.floor(remaining / 60)}m
                  </span>
                )}
              </div>
              <div
                className={`max-w-[85%] px-2.5 py-1.5 border text-[11px] leading-relaxed break-words ${
                  isOwn
                    ? "bg-[#8a9a6b]/8 border-[#8a9a6b]/30 text-[#c7ced4]"
                    : "bg-[#0d1013] border-[#2a3239] text-[#c7ced4]"
                } ${m.is_hex ? "font-mono text-[#c79a3a]/70 tracking-[0.05em] text-[10px] break-all" : ""}`}
              >
                {m.content}
              </div>
            </div>
          );
        })}
      </div>

      {/* Input */}
      <div className="border-t border-[#2a3239] p-2 bg-[#0d1013]">
        <div className="flex items-center gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSend();
              }
            }}
            placeholder="ENTER TRANSMISSION..."
            maxLength={500}
            className="flex-1 bg-[#090b0d] border border-[#2a3239] text-[#c7ced4] text-[11px] px-3 py-2 outline-none focus:border-[#8a9a6b]/50 transition-colors placeholder:text-[#3d4750] font-mono"
          />
          <button
            onClick={handleSend}
            disabled={!input.trim()}
            className="flex items-center gap-1 px-3 py-2 border border-[#8a9a6b]/50 bg-[#8a9a6b]/10 text-[#c7ced4] text-[10px] tracking-[0.1em] font-bold hover:bg-[#8a9a6b]/20 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Send size={12} strokeWidth={1.5} />
            SEND
          </button>
        </div>
        <div className="flex items-center justify-between mt-1.5 px-1">
          <span className="label-faint">MSG AUTO-ENCRYPTS TO HEX IN 5 MIN</span>
          <span className="label-faint">{input.length}/500</span>
        </div>
      </div>
    </div>
  );
}
