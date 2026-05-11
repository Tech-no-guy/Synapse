import React, { useState, useEffect, useRef } from 'react';
import {
    Send,
    Bot,
    User,
    MessageSquare,
    Network,
    Loader2,
    Hash,
    MoreHorizontal
} from 'lucide-react';
import { GetChatHistory, SendChatMessage } from '../../wailsjs/go/main/ChatEngine';
import { GetUserProfile } from '../../wailsjs/go/main/App';
import * as Events from '../../wailsjs/runtime/runtime';

interface ChatMessage {
    id: string;
    senderName: string;
    text: string;
    timestamp: number;
    isAI: boolean;
    isSystem: boolean;
}

export default function GroupChat({ projectId }: { projectId?: string }) {
    const [messages, setMessages] = useState<ChatMessage[]>([]);
    const [inputText, setInputText] = useState('');
    const [currentUser, setCurrentUser] = useState<string>('Architect');
    const [isThinking, setIsThinking] = useState(false);
    const scrollRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        // Load history
        if (projectId) {
            GetChatHistory(projectId).then(setMessages);
        } else {
            GetChatHistory("").then(setMessages);
        }

        // Load current user profile
        GetUserProfile().then(profile => {
            setCurrentUser(profile.displayName || profile.fullName || 'Architect');
        });

        // Listen for new messages
        const unsub = Events.EventsOn('on-new-message', (msg: ChatMessage) => {
            const msgRoom = (msg as any).room || "";
            const currentRoom = projectId || "";
            if (msgRoom === currentRoom) {
                setMessages(prev => [...prev, msg]);
                if (msg.isAI) setIsThinking(false);
            }
        });

        return () => unsub();
    }, [projectId]);

    useEffect(() => {
        if (scrollRef.current) {
            scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
        }
    }, [messages, isThinking]);

    const handleSend = async () => {
        if (!inputText.trim()) return;

        const text = inputText;
        setInputText('');

        if (text.toLowerCase().includes('@ai')) {
            setIsThinking(true);
        }

        try {
            await SendChatMessage(currentUser, text, projectId || "");
        } catch (err) {
            console.error('Failed to send message:', err);
            setIsThinking(false);
        }
    };

    const formatTime = (ts: number) => {
        return new Date(ts * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    };

    // Helper to render text with highlighted @ai
    const renderMessageText = (text: string) => {
        const parts = text.split(/(@ai)/gi);
        return parts.map((part, i) =>
            part.toLowerCase() === '@ai'
                ? <span key={i} className="text-emerald-700 font-black">@ai</span>
                : part
        );
    };

    return (
        <div className="flex flex-col h-[calc(100vh-12rem)] bg-slate-50 overflow-hidden rounded-[2.5rem] border border-slate-200 shadow-xl animate-fade-up">
            {/* Header */}
            <header className="bg-white border-b border-slate-200 p-6 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-100">
                        <MessageSquare size={20} />
                    </div>
                    <div>
                        <h2 className="text-sm font-black text-slate-900 uppercase tracking-widest">Project Comms</h2>
                        <div className="flex items-center gap-2 mt-0.5">
                            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                            <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Mesh • P2P Encrypted</span>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="flex -space-x-2">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="w-8 h-8 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-[10px] font-black text-slate-400">
                                {String.fromCharCode(64 + i)}
                            </div>
                        ))}
                    </div>
                    <div className="h-6 w-px bg-slate-100"></div>
                    <button className="text-slate-300 hover:text-slate-600">
                        <MoreHorizontal size={20} />
                    </button>
                </div>
            </header>

            {/* Message Canvas */}
            <div
                ref={scrollRef}
                className="flex-1 overflow-y-auto p-8 space-y-6 custom-scrollbar scroll-smooth"
            >
                {messages.length === 0 && !isThinking && (
                    <div className="h-full flex flex-col items-center justify-center opacity-20 pointer-events-none">
                        <Hash size={48} className="mb-4" />
                        <p className="text-xs font-black uppercase tracking-[0.2em]">Start the conversation</p>
                    </div>
                )}

                {messages.map((msg) => (
                    <div
                        key={msg.id}
                        className={`flex items-end gap-3 ${msg.senderName === currentUser ? 'flex-row-reverse' : 'flex-row'}`}
                    >
                        {/* Avatar */}
                        <div className={`w-8 h-8 rounded-xl flex items-center justify-center shadow-sm shrink-0 ${msg.isAI ? 'bg-emerald-600 text-white' : 'bg-slate-200 text-slate-500'
                            }`}>
                            {msg.isAI ? <Bot size={16} /> : <User size={16} />}
                        </div>

                        {/* Bubble */}
                        <div className={`max-w-[75%] space-y-1 ${msg.senderName === currentUser ? 'items-end' : 'items-start'}`}>
                            <div className="flex items-center gap-2 px-1">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{msg.senderName}</span>
                                <span className="text-[9px] font-bold text-slate-300 uppercase">{formatTime(msg.timestamp)}</span>
                            </div>

                            <div className={`px-5 py-3 rounded-3xl text-sm font-bold shadow-sm whitespace-pre-wrap leading-relaxed ${msg.isAI
                                ? 'bg-emerald-50 text-emerald-950 border border-emerald-200 rounded-tl-none'
                                : msg.isSystem
                                    ? 'bg-rose-50 text-rose-700 border border-rose-100 text-xs italic'
                                    : 'bg-white text-slate-700 border border-slate-100'
                                } ${msg.senderName === currentUser ? 'rounded-tr-none' : 'rounded-tl-none'}`}>
                                {renderMessageText(msg.text)}
                            </div>
                        </div>
                    </div>
                ))}

                {isThinking && (
                    <div className="flex items-end gap-3 animate-fade-up">
                        <div className="w-8 h-8 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-lg shadow-emerald-100 animate-pulse">
                            <Bot size={16} />
                        </div>
                        <div className="bg-emerald-50/50 border border-emerald-100 px-5 py-3 rounded-3xl rounded-tl-none flex items-center gap-3">
                            <Loader2 size={14} className="text-emerald-600 animate-spin" />
                            <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Synapse AI is thinking...</span>
                        </div>
                    </div>
                )}
            </div>

            {/* Input Area */}
            <div className="bg-white border-t border-slate-200 p-6">
                <div className="flex items-center gap-4 relative">
                    <div className="flex-1 relative group">
                        <input
                            type="text"
                            value={inputText}
                            onChange={(e) => setInputText(e.target.value)}
                            onKeyDown={(e) => e.key === 'Enter' && handleSend()}
                            placeholder="Message project team or type @ai for the AI architect..."
                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/5 focus:border-emerald-500 transition-all placeholder:text-slate-300"
                        />
                        <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-2">
                            <div className={`transition-all duration-300 ${inputText.toLowerCase().includes('@ai') ? 'opacity-100 translate-x-0' : 'opacity-0 translate-x-4 pointer-events-none'}`}>
                                <span className="bg-emerald-600 text-white text-[8px] font-black uppercase tracking-widest px-2 py-1 rounded-full shadow-sm">AI Mode</span>
                            </div>
                        </div>
                    </div>

                    <button
                        onClick={handleSend}
                        disabled={!inputText.trim()}
                        className={`h-14 w-14 rounded-2xl flex items-center justify-center transition-all active:scale-90 ${inputText.trim()
                            ? 'bg-emerald-600 text-white shadow-xl shadow-emerald-100 hover:bg-emerald-700'
                            : 'bg-slate-100 text-slate-300'
                            }`}
                    >
                        <Send size={20} />
                    </button>
                </div>
            </div>
        </div>
    );
}
