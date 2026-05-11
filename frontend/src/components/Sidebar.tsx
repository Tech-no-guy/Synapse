import { NavLink } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { GetUserProfile, SaveUserProfile } from '../../wailsjs/go/main/App';
import { useNavigate } from 'react-router-dom';
import logo from '../assets/logo.png';

export default function Sidebar() {
    const navigate = useNavigate();
    const [displayName, setDisplayName] = useState('');
    const [workspace, setWorkspace] = useState('');

    useEffect(() => {
        GetUserProfile().then(profile => {
            setDisplayName(profile.displayName || profile.fullName);
            setWorkspace(profile.workspaceName);
        });
    }, []);

    const handleLockNode = () => {
        // Just return to intro/login without wiping data
        navigate('/');
    };

    const navItems = [
        {
            name: 'Home', path: '/home', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />
                </svg>
            )
        },
        {
            name: 'Dashboard', path: '/dashboard', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                </svg>
            )
        },
        {
            name: 'Projects', path: '/projects', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                </svg>
            )
        },
        {
            name: 'Network', path: '/network', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" />
                </svg>
            )
        },
        {
            name: 'Profile', path: '/profile', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
            )
        },
        {
            name: 'Settings', path: '/settings', icon: (
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
            )
        },
    ];

    return (
        <aside className="w-80 h-screen bg-white border-r border-slate-200/60 flex flex-col flex-shrink-0 sticky top-0 shadow-[20px_0_40px_rgba(0,0,0,0.01)] box-border">
            {/* Sidebar Header */}
            <div className="p-10 pb-6">
                <div
                    onClick={() => navigate('/dashboard')}
                    className="flex items-center gap-4 mb-10 cursor-pointer group"
                >
                    <div className="w-12 h-12 rounded-[1.25rem] flex items-center justify-center overflow-hidden shadow-xl shadow-emerald-100 group-hover:scale-110 transition-transform duration-500">
                        <img src={logo} alt="Synapse" className="w-full h-full object-cover" />
                    </div>
                    <div>
                        <span className="text-xl font-black text-slate-900 tracking-tighter uppercase leading-none block">Synapse</span>
                        <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mt-1.5 block opacity-70">Core Node</span>
                    </div>
                </div>

                <div className="bg-emerald-50/40 p-5 rounded-[1.5rem] border border-emerald-100/50 mb-8 shadow-inner shadow-emerald-50">
                    <p className="text-[9px] font-black text-emerald-600/70 uppercase tracking-[0.2em] mb-2">Active Workspace</p>
                    <p className="text-sm font-black text-slate-900 truncate tracking-tight">{workspace || 'Local Mesh Node'}</p>
                </div>
            </div>

            {/* Navigation Navigation */}
            <nav className="flex-1 px-6 space-y-1.5 overflow-y-auto custom-scrollbar">
                {navItems.map((item) => (
                    <NavLink
                        key={item.path}
                        to={item.path}
                        className={({ isActive }) =>
                            `flex items-center gap-4 px-5 py-4 rounded-[1.25rem] text-[11px] font-black uppercase tracking-widest transition-all duration-300 ${isActive
                                ? 'bg-emerald-600 text-white shadow-2xl shadow-emerald-100 translate-x-2'
                                : 'text-slate-400 hover:bg-slate-50 hover:text-slate-900'
                            }`
                        }
                    >
                        <span className="opacity-80 group-hover:opacity-100">{item.icon}</span>
                        {item.name}
                    </NavLink>
                ))}
            </nav>

            {/* Sidebar Footer */}
            <div className="p-6 border-t border-slate-50 bg-slate-50/20 space-y-3">
                <div className="flex items-center gap-4 p-4 mb-2 bg-white rounded-3xl border border-slate-100 shadow-sm">
                    <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center text-slate-600 font-black text-xs border-2 border-white shadow-inner ring-1 ring-slate-100">
                        {displayName ? displayName.slice(0, 2).toUpperCase() : '?'}
                    </div>
                    <div className="flex-1 min-w-0">
                        <p className="text-xs font-black text-slate-900 truncate tracking-tight">{displayName}</p>
                        <p className="text-[10px] font-black text-emerald-600/60 uppercase tracking-widest">Node Admin</p>
                    </div>
                </div>

                <button
                    onClick={handleLockNode}
                    className="w-full flex items-center justify-center gap-3 px-5 py-4 bg-white border border-slate-100 rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 hover:text-red-500 hover:border-red-100 hover:shadow-lg hover:shadow-red-50 transition-all group"
                >
                    <svg className="w-4 h-4 transition-transform duration-700 group-hover:-translate-x-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1M15 11l-3 3m0 0l-3-3m3 3V3" />
                    </svg>
                    Lock Workspace
                </button>
            </div>
        </aside>
    );
}
