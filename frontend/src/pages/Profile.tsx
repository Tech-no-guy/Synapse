import { GetUserProfile } from '../../wailsjs/go/main/App';
import { useState, useEffect } from 'react';

export default function Profile() {
    const [profile, setProfile] = useState<any>(null);
    const [isEditing, setIsEditing] = useState(false);
    const [formData, setFormData] = useState({ displayName: '', role: '' });

    useEffect(() => {
        GetUserProfile().then(p => {
            setProfile(p);
            setFormData({ displayName: p.displayName, role: p.role });
        });
    }, []);

    if (!profile) return null;

    return (
        <div className="max-w-3xl space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <header className="flex items-center justify-between group">
                <div className="space-y-1">
                    <p className="text-xs font-black text-emerald-600 uppercase tracking-[0.2em]">User Profile</p>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Identity Management</h1>
                </div>
                <button
                    onClick={() => setIsEditing(!isEditing)}
                    className={`px-6 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest transition-all ${isEditing ? 'bg-emerald-600 text-white' : 'bg-white text-slate-900 border border-slate-200'
                        }`}
                >
                    {isEditing ? 'Save Changes' : 'Edit Profile'}
                </button>
            </header>

            <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-12">
                <div className="flex items-center gap-10">
                    <div className="w-28 h-28 bg-emerald-50 text-emerald-700 rounded-full flex items-center justify-center text-5xl font-black border-4 border-white shadow-xl shadow-emerald-100 ring-4 ring-emerald-50 shrink-0">
                        {profile.displayName ? profile.displayName[0].toUpperCase() : '?'}
                    </div>
                    <div className="space-y-4 flex-1">
                        {isEditing ? (
                            <div className="grid grid-cols-2 gap-4 animate-in fade-in duration-300">
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Public Alias</label>
                                    <input
                                        value={formData.displayName}
                                        onChange={e => setFormData({ ...formData, displayName: e.target.value })}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                                    />
                                </div>
                                <div className="space-y-1.5">
                                    <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Professional Role</label>
                                    <input
                                        value={formData.role}
                                        onChange={e => setFormData({ ...formData, role: e.target.value })}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-900 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
                                    />
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-1">
                                <h2 className="text-3xl font-black text-slate-900 tracking-tight">{profile.fullName}</h2>
                                <p className="text-slate-500 font-bold text-lg">{profile.role} • <span className="text-emerald-600">@{profile.displayName}</span></p>
                            </div>
                        )}
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-x-12 gap-y-10 pt-10 border-t border-slate-50">
                    <div className="space-y-1.5">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Workspace Host</p>
                        <p className="text-sm font-bold text-slate-900">{profile.workspaceName}</p>
                    </div>
                    <div className="space-y-1.5">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Hardware ID (Alias)</p>
                        <p className="text-sm font-bold text-slate-900">{profile.alias}</p>
                    </div>
                    <div className="space-y-2">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Security Certificate</p>
                        <span className="inline-flex items-center gap-2 text-[10px] font-black uppercase text-emerald-600 bg-emerald-50 px-3 py-1.5 rounded-xl border border-emerald-100/50">
                            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                            SHA-256 Validated Node
                        </span>
                    </div>
                    <div className="space-y-1.5">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Config Source</p>
                        <p className="text-[11px] font-mono text-slate-400 tracking-tight">./internal/nexus_config.bin</p>
                    </div>
                </div>

                {!isEditing && (
                    <div className="pt-8 border-t border-slate-50 flex gap-4">
                        <button className="bg-slate-900 text-white px-8 py-3.5 rounded-[1.25rem] font-black text-[10px] uppercase tracking-[0.2em] hover:bg-black transition-all shadow-xl shadow-slate-100">
                            Regenerate Node Key
                        </button>
                        <button className="bg-red-50 text-red-600 border border-red-100 px-8 py-3.5 rounded-[1.25rem] font-black text-[10px] uppercase tracking-[0.2em] hover:bg-red-100 transition-all">
                            Purge All Data
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
