import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GetUserProfile } from '../../wailsjs/go/main/App';
import { Layout, Rocket, Globe, Cpu, ChevronRight } from 'lucide-react';

export default function Home() {
    const navigate = useNavigate();
    const [name, setName] = useState('');
    const [workspace, setWorkspace] = useState('');

    useEffect(() => {
        GetUserProfile().then(profile => {
            setName(profile.displayName || profile.fullName);
            setWorkspace(profile.workspaceName);
        });
    }, []);

    const GuideCard = ({ title, description, actionLabel, onClick, colorClass }: {
        title: string,
        description: string,
        actionLabel: string,
        onClick: () => void,
        colorClass: string
    }) => (
        <div className="bg-white p-10 rounded-[3rem] border border-slate-200 shadow-sm hover:shadow-2xl hover:border-emerald-200 transition-all duration-500 group flex flex-col justify-between min-h-[320px]">
            <div className="space-y-6">
                <div className={`w-12 h-1.5 rounded-full ${colorClass}`}></div>
                <div className="space-y-4">
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight leading-none">{title}</h3>
                    <p className="text-sm font-bold text-slate-500 leading-relaxed max-w-[240px]">
                        {description}
                    </p>
                </div>
            </div>

            <button
                onClick={onClick}
                className="flex items-center gap-2 text-[10px] font-black uppercase tracking-[0.2em] text-emerald-600 hover:text-emerald-700 transition-colors group/btn"
            >
                {actionLabel}
                <ChevronRight size={14} className="group-hover/btn:translate-x-1 transition-transform" />
            </button>
        </div>
    );

    return (
        <div className="max-w-6xl mx-auto space-y-20 py-12 animate-fade-up">
            {/* Hero Section */}
            <header className="space-y-8 text-center md:text-left">
                <div className="space-y-4">
                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.4em]">Synapse Core Node</p>
                    <h1 className="text-6xl md:text-7xl font-[950] text-slate-900 tracking-tighter leading-[0.9]">
                        Operational Control <br />
                        <span className="text-slate-300">Hub for {name || 'Operator'}.</span>
                    </h1>
                </div>

                <div className="flex flex-col md:flex-row items-center gap-6">
                    <div className="flex items-center gap-3 bg-white border border-slate-200 px-6 py-3 rounded-2xl shadow-sm">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                        <span className="text-[10px] font-black text-slate-500 uppercase tracking-widest">{workspace || 'Local Mesh'}</span>
                    </div>
                    <p className="text-xs font-bold text-slate-400 max-w-xs leading-relaxed">
                        Your workspace is synchronized across the secure P2P mesh network.
                    </p>
                </div>
            </header>

            {/* Guided Pathways */}
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                <GuideCard
                    title="Initialize Project"
                    description="Launch a new collaborative workspace with AI deconstruction and real-time syncing."
                    actionLabel="Begin Creation"
                    onClick={() => navigate('/create')}
                    colorClass="bg-emerald-600"
                />
                <GuideCard
                    title="Mesh Discovery"
                    description="Explore active nodes on your local network and manage peer connections."
                    actionLabel="Open Network"
                    onClick={() => navigate('/network')}
                    colorClass="bg-blue-600"
                />
                <GuideCard
                    title="Core Settings"
                    description="Configure your AI providers, context limits, and local storage parameters."
                    actionLabel="Adjust Config"
                    onClick={() => navigate('/settings')}
                    colorClass="bg-slate-900"
                />
            </div>

            {/* Support / Help Section */}
            <footer className="pt-20 border-t border-slate-100 flex flex-col md:flex-row justify-between items-start gap-12">
                <div className="space-y-4 max-w-md">
                    <h4 className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Platform Status</h4>
                    <p className="text-sm font-bold text-slate-500 leading-relaxed">
                        Synapse is designed for offline-first, local-mesh collaboration.
                        No data leaves your local network unless explicitly configured via Cloud AI providers.
                    </p>
                </div>

                <div className="grid grid-cols-2 gap-16">
                    <div className="space-y-4">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Resources</h4>
                        <ul className="space-y-2 text-[11px] font-bold text-slate-900 uppercase tracking-tight">
                            <li className="hover:text-emerald-600 cursor-pointer transition-colors">Documentation</li>
                            <li className="hover:text-emerald-600 cursor-pointer transition-colors">Mesh Protocols</li>
                            <li className="hover:text-emerald-600 cursor-pointer transition-colors">Security Audit</li>
                        </ul>
                    </div>
                    <div className="space-y-4">
                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Version</h4>
                        <p className="text-[11px] font-black text-slate-900 uppercase tracking-tight">v0.9.2-beta</p>
                        <div className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[8px] font-black rounded-full inline-block">STABLE CORE</div>
                    </div>
                </div>
            </footer>
        </div>
    );
}