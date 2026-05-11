import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GetUserProfile } from '../../wailsjs/go/main/App';
import logo from '../assets/logo.png';

export default function Intro() {
    const navigate = useNavigate();
    const [isReturningUser, setIsReturningUser] = useState<boolean | null>(null);

    useEffect(() => {
        GetUserProfile().then(profile => {
            if (profile && (profile.fullName || profile.displayName)) {
                setIsReturningUser(true);
            } else {
                setIsReturningUser(false);
            }
        }).catch(() => setIsReturningUser(false));
    }, []);

    return (
        <div className="h-screen bg-white flex flex-col selection:bg-emerald-100 overflow-hidden relative font-sans">
            {/* Organic Background Elements */}
            <div className="absolute top-[-10%] right-[-10%] w-[60%] h-[60%] bg-emerald-50/40 rounded-full blur-[120px] animate-pulse duration-[10s]"></div>
            <div className="absolute bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-50/30 rounded-full blur-[100px]"></div>

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col justify-center px-12 lg:px-32 z-10">
                <div className="max-w-5xl space-y-12">
                    <div className="flex items-center gap-4 animate-fade-up">
                        <div className="w-14 h-14 rounded-[1.5rem] flex items-center justify-center overflow-hidden shadow-2xl shadow-emerald-100 ring-8 ring-emerald-50/50 transition-transform hover:scale-110 duration-700">
                            <img src={logo} alt="Synapse" className="w-full h-full object-cover" />
                        </div>
                        <span className="text-4xl font-black text-slate-900 tracking-tighter uppercase">Synapse</span>
                    </div>

                    <div className="space-y-8">
                        <h1 className="text-7xl lg:text-[10rem] font-[900] text-slate-900 leading-[0.85] tracking-[-0.04em] animate-fade-up delay-100">
                            The Local <br />
                            <span className="text-emerald-600">Intelligence.</span>
                        </h1>

                        <p className="text-2xl text-slate-400 font-medium max-w-2xl leading-relaxed border-l-[6px] border-emerald-500/10 pl-10 animate-fade-up delay-200">
                            A professional, decentralized workspace where your data never leaves your node.
                            Experience high-performance AI and collaboration without the cloud.
                        </p>
                    </div>

                    <div className="grid grid-cols-3 gap-16 pt-12 animate-fade-up delay-300">
                        <div className="space-y-2">
                            <p className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.3em]">Privacy First</p>
                            <p className="text-lg font-black text-slate-900 tracking-tight">On-Device Processing</p>
                        </div>
                        <div className="space-y-2">
                            <p className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.3em]">Mesh Sync</p>
                            <p className="text-lg font-black text-slate-900 tracking-tight">P2P Encrypted Hub</p>
                        </div>
                        <div className="space-y-2">
                            <p className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.3em]">AI Engine</p>
                            <p className="text-lg font-black text-slate-900 tracking-tight">Bring Your Own LLM</p>
                        </div>
                    </div>
                </div>
            </main>

            {/* Action Bar Area */}
            <footer className="h-40 bg-white/80 backdrop-blur-2xl border-t border-slate-100 px-12 lg:px-32 flex items-center justify-between z-10 shadow-[0_-20px_50px_rgba(0,0,0,0.02)] animate-fade-up delay-500">
                <div className="space-y-2">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Connectivity Status</p>
                    <div className="flex items-center gap-3">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.5)] animate-pulse"></span>
                        <span className="text-lg font-black text-slate-900 tracking-tight">Local Node Online</span>
                    </div>
                </div>

                <div className="flex items-center gap-8">
                    <button
                        onClick={() => navigate('/login')}
                        className="px-14 py-6 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-3xl shadow-2xl shadow-emerald-200 transition-all active:scale-95 flex items-center gap-4 text-xs uppercase tracking-[0.2em] group"
                    >
                        {isReturningUser ? 'Resume Workspace' : 'Initialize Node'}
                        <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M14 5l7 7m0 0l-7 7m7-7H3" />
                        </svg>
                    </button>

                    {!isReturningUser && (
                        <p className="text-xs font-bold text-slate-400 max-w-[140px] leading-tight">
                            Setup will take <br /> less than 60s.
                        </p>
                    )}
                </div>
            </footer>
        </div>
    );
}
