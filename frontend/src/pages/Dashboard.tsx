import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
    Plus,
    Activity,
    Cpu,
    Users,
    Layers,
    Clock,
    Zap,
    FileText,
    HardDrive,
    Search,
    Monitor,
    MoreHorizontal,
    ArrowUpRight
} from 'lucide-react';
import {
    GetGlobalStats,
    GetActiveProjects,
    GetUserProfile
} from '../../wailsjs/go/main/App';
import * as Events from '../../wailsjs/runtime/runtime';

export default function Dashboard() {
    const navigate = useNavigate();
    const [stats, setStats] = useState<any>(null);
    const [projects, setProjects] = useState<any[]>([]);
    const [profile, setProfile] = useState<any>(null);
    const [logs, setLogs] = useState<string[]>([]);
    const [vitals, setVitals] = useState<any>({ aiStatus: "...", netStatus: "...", cpu: "0%", ram: "0MB", uptime: "0s" });

    useEffect(() => {
        GetGlobalStats().then(setStats);
        GetActiveProjects().then(setProjects);
        GetUserProfile().then(setProfile);

        const vitalsUnsub = Events.EventsOn("system-vitals", (data: any) => setVitals(data));
        const logsUnsub = Events.EventsOn("system-log", (msg: string) => setLogs(prev => [msg, ...prev].slice(0, 50)));

        const interval = setInterval(() => {
            GetGlobalStats().then(setStats);
            GetActiveProjects().then(setProjects);
        }, 30000);

        const syncUnsub = Events.EventsOn("sync-event", (data: any) => {
            if (data.type === 'project' || data.type === 'task' || data.type === 'file') {
                GetGlobalStats().then(setStats);
                GetActiveProjects().then(setProjects);
            }
        });

        return () => {
            vitalsUnsub();
            logsUnsub();
            syncUnsub();
            clearInterval(interval);
        };
    }, []);

    return (
        <div className="space-y-12 animate-fade-up">
            {/* Premium Welcome Header */}
            <div className="flex items-end justify-between">
                <div className="space-y-2">
                    <p className="text-[11px] font-black text-emerald-600 uppercase tracking-[0.3em]">System Overview</p>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight leading-none">
                        Welcome back, <span className="text-emerald-600">{profile?.displayName?.split(' ')[0] || "Admin"}</span>
                    </h1>
                </div>

                <div className="flex items-center gap-4 bg-white/50 border border-slate-200/60 p-2 rounded-3xl backdrop-blur-md">
                    <div className="flex items-center gap-5 px-4">
                        <VitalsBadge label="AI" value={vitals.aiStatus} active={vitals.aiStatus.includes("Llama")} />
                        <div className="w-[1px] h-3 bg-slate-200"></div>
                        <VitalsBadge label="NET" value={vitals.netStatus} active={true} pulse={true} />
                    </div>
                </div>
            </div>

            {/* Resource Radar Strip */}
            <section className="grid grid-cols-4 gap-8">
                <ResourceCard label="CPU Node Load" value={vitals.cpu} icon={<Cpu size={20} />} progress={15} />
                <ResourceCard label="Mesh RAM" value={vitals.ram} icon={<HardDrive size={20} />} progress={stats?.usage?.ram ? (stats.usage.ram / 1024) * 100 : 5} color="emerald" />
                <ResourceCard label="Mesh Latency" value="0.4ms" icon={<Activity size={20} />} progress={2} color="blue" />
                <ResourceCard label="Node Discovery" value={`${stats?.localPeers || 0} Nodes`} icon={<Users size={20} />} progress={100} color="orange" />
            </section>

            <div className="grid grid-cols-12 gap-10">
                {/* Main Workspaces Area */}
                <div className="col-span-8 space-y-10">
                    <div className="bg-white rounded-[2.5rem] border border-slate-200/60 shadow-[0_8px_30px_rgb(0,0,0,0.02)] overflow-hidden hover:shadow-[0_20px_50px_rgba(0,0,0,0.04)] transition-shadow duration-700">
                        <div className="p-10 border-b border-slate-50 flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
                                    <Layers size={22} />
                                </div>
                                <h3 className="font-black text-[10px] uppercase tracking-[0.25em] text-slate-400">Active Project Mesh</h3>
                            </div>
                            <button
                                onClick={() => navigate('/create')}
                                className="bg-emerald-600 hover:bg-emerald-700 text-white px-8 py-4 rounded-3xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-emerald-100 flex items-center gap-3 active:scale-95"
                            >
                                <Plus size={16} /> Initialize Workspace
                            </button>
                        </div>
                        <div className="overflow-x-auto">
                            <table className="w-full text-left">
                                <thead>
                                    <tr className="bg-slate-50/30 border-b border-slate-50">
                                        <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Project Name</th>
                                        <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Sync Health</th>
                                        <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Peers</th>
                                        <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-widest">Encryption</th>
                                        <th className="px-10 py-6"></th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-slate-50">
                                    {(projects || []).length > 0 ? (projects || []).map((p, i) => (
                                        <tr key={i} className="hover:bg-slate-50/50 transition-colors group cursor-pointer" onClick={() => navigate(`/workspace/${p.name}`)}>
                                            <td className="px-10 py-6">
                                                <div className="flex flex-col">
                                                    <span className="text-base font-black text-slate-900 tracking-tight">{p.name}</span>
                                                    <span className="text-[11px] font-medium text-slate-400 mt-1">{p.description?.slice(0, 45)}...</span>
                                                </div>
                                            </td>
                                            <td className="px-10 py-6">
                                                <div className="w-40 space-y-2">
                                                    <div className="flex justify-between text-[10px] font-black text-emerald-600">
                                                        <span>{Math.round(p.progress * 100)}%</span>
                                                        <span className="opacity-50">Optimized</span>
                                                    </div>
                                                    <div className="h-2 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                                                        <div className="h-full bg-emerald-500 rounded-full shadow-[0_0_10px_rgba(16,185,129,0.3)] transition-all duration-1000" style={{ width: `${p.progress * 100}%` }}></div>
                                                    </div>
                                                </div>
                                            </td>
                                            <td className="px-10 py-6">
                                                <div className="flex -space-x-2">
                                                    {(p.memberIDs || []).map((m: any, idx: number) => (
                                                        <div key={idx} className="w-8 h-8 rounded-xl border-2 border-white bg-slate-100 flex items-center justify-center text-[10px] font-black uppercase text-slate-600 shadow-sm">
                                                            {m.charAt(0)}
                                                        </div>
                                                    ))}
                                                    <div className="w-8 h-8 rounded-xl border-2 border-white bg-emerald-50 flex items-center justify-center text-[10px] font-black uppercase text-emerald-700 shadow-sm">+1</div>
                                                </div>
                                            </td>
                                            <td className="px-10 py-6">
                                                <span className="text-[9px] font-black text-emerald-600 bg-emerald-50/50 border border-emerald-100/50 px-3 py-1 rounded-full uppercase tracking-widest">AES-256</span>
                                            </td>
                                            <td className="px-10 py-6 text-right">
                                                <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center group-hover:bg-emerald-600 group-hover:text-white transition-all duration-300">
                                                    <ArrowUpRight size={18} />
                                                </div>
                                            </td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={5} className="py-20 text-center text-slate-300 text-[11px] font-black uppercase tracking-[0.3em]">No Active Projects Discovered In Your OS Mesh</td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>

                    {/* Recent Artifacts Table */}
                    <div className="bg-white rounded-[2.5rem] border border-slate-200/60 shadow-[0_8px_30px_rgb(0,0,0,0.02)] overflow-hidden">
                        <div className="p-10 border-b border-slate-50 flex items-center gap-4">
                            <div className="w-10 h-10 bg-slate-50 text-slate-400 rounded-2xl flex items-center justify-center">
                                <Search size={20} />
                            </div>
                            <h3 className="font-black text-[10px] uppercase tracking-[0.25em] text-slate-500">Recent Mesh Artifacts</h3>
                        </div>
                        <div className="p-4">
                            {stats?.recentDocs?.length > 0 ? stats.recentDocs.map((doc: any, i: number) => (
                                <div key={i} className="flex items-center justify-between p-6 hover:bg-slate-50 rounded-[1.5rem] transition-all group">
                                    <div className="flex items-center gap-6">
                                        <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-500">
                                            <FileText size={24} />
                                        </div>
                                        <div className="space-y-1">
                                            <p className="text-base font-black text-slate-800 tracking-tight">{doc.name}</p>
                                            <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">{doc.project} • {doc.size}</p>
                                        </div>
                                    </div>
                                    <div className="text-right space-y-2">
                                        <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.15em]">{doc.lastEdited}</p>
                                        <button className="text-[10px] font-black text-emerald-600 uppercase tracking-widest opacity-0 group-hover:opacity-100 transition-all transform group-hover:translate-y-0 translate-y-2">Access Node</button>
                                    </div>
                                </div>
                            )) : (
                                <div className="p-20 text-center text-slate-300 text-[11px] font-black uppercase tracking-[0.3em]">No recent artifacts detected in project vaults.</div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Right Stats Sidebar */}
                <div className="col-span-4 space-y-10">
                    {/* AI Insights Widget */}
                    <div className="bg-slate-900 rounded-[3rem] p-10 text-white space-y-8 relative overflow-hidden group shadow-2xl">
                        <div className="absolute -right-10 -top-10 w-60 h-60 bg-emerald-500/20 rounded-full blur-[80px] group-hover:bg-emerald-500/30 transition-all duration-1000"></div>
                        <div className="flex items-center gap-4 relative">
                            <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center shadow-lg shadow-emerald-500/20">
                                <Zap size={22} className="text-slate-900" />
                            </div>
                            <h3 className="text-[11px] font-black uppercase tracking-[0.3em]">Mesh Insights</h3>
                        </div>
                        <div className="space-y-6 relative">
                            <div className="bg-white/5 border border-white/10 p-6 rounded-[2rem] space-y-3 hover:bg-white/10 transition-all duration-500 cursor-pointer group/card">
                                <p className="text-[10px] font-black text-emerald-400 uppercase tracking-widest">AI Strategy</p>
                                <p className="text-sm font-bold leading-relaxed opacity-90 group-hover/card:opacity-100 transition-opacity">"Syncing 'Network Config' might improve local deconstruction accuracy."</p>
                            </div>
                            <div className="bg-white/5 border border-white/10 p-6 rounded-[2rem] space-y-3 opacity-60 hover:opacity-100 transition-opacity duration-500">
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">RAG Node Health</p>
                                <p className="text-sm font-bold leading-relaxed">Knowledge base healthy. 128 chunks indexed across nodes.</p>
                            </div>
                        </div>
                    </div>

                    {/* Network Registry */}
                    <div className="bg-white rounded-[2.5rem] border border-slate-200/60 shadow-[0_8px_30px_rgb(0,0,0,0.02)] p-10 space-y-8">
                        <div className="flex items-center justify-between">
                            <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.25em]">Mesh Registry</h3>
                            <div className="flex items-center gap-2">
                                <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                                <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">Active</span>
                            </div>
                        </div>
                        <div className="space-y-6 relative">
                            <div className="absolute left-[3px] top-2 bottom-2 w-[1px] bg-slate-100"></div>
                            {logs.slice(0, 6).map((log, i) => (
                                <div key={i} className="flex gap-6 items-start relative">
                                    <div className="w-2 h-2 rounded-full bg-slate-200 mt-1.5 flex-shrink-0 z-10 border-2 border-white shadow-sm"></div>
                                    <p className="text-[11px] font-bold text-slate-500 leading-relaxed font-mono tracking-tight">{log}</p>
                                </div>
                            ))}
                            {logs.length === 0 && <p className="text-center text-[10px] font-black text-slate-300 py-10 uppercase tracking-[0.2em]">No mesh events</p>}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

function VitalsBadge({ label, value, active, pulse }: any) {
    return (
        <div className="flex items-center gap-3">
            <div className={`w-2 h-2 rounded-full ${active ? 'bg-emerald-500 shadow-[0_0_8px_rgba(16,185,129,0.5)]' : 'bg-slate-300'} ${pulse ? 'animate-pulse' : ''}`}></div>
            <span className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] leading-none">
                {label} <span className={`ml-1 ${active ? 'text-slate-900' : 'text-slate-300'}`}>{value}</span>
            </span>
        </div>
    );
}

function ResourceCard({ label, value, icon, progress, color = "emerald" }: any) {
    const barColors: any = {
        emerald: 'bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]',
        blue: 'bg-blue-500 shadow-[0_0_10px_rgba(59,130,246,0.3)]',
        orange: 'bg-orange-500 shadow-[0_0_10px_rgba(249,115,22,0.3)]',
        slate: 'bg-slate-900'
    };
    return (
        <div className="bg-white p-8 rounded-[2rem] border border-slate-200/60 shadow-[0_8px_30px_rgb(0,0,0,0.02)] space-y-6 hover:shadow-[0_20px_50px_rgba(0,0,0,0.04)] transition-all duration-700 group">
            <div className="flex items-center justify-between">
                <div className="w-12 h-12 bg-slate-50 rounded-2xl flex items-center justify-center text-slate-400 group-hover:bg-emerald-600 group-hover:text-white transition-all duration-500 shadow-inner">{icon}</div>
                <div className="text-right space-y-1">
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">{label}</p>
                    <p className="text-2xl font-black text-slate-900 tracking-tight">{value}</p>
                </div>
            </div>
            <div className="h-1.5 bg-slate-50 rounded-full overflow-hidden border border-slate-50 shadow-inner">
                <div className={`h-full ${barColors[color]} transition-all duration-1000`} style={{ width: `${progress}%` }}></div>
            </div>
        </div>
    );
}

function MetricCard({ label, value, icon, color = "slate" }: any) {
    const colors: any = {
        slate: 'bg-slate-50 text-slate-600',
        emerald: 'bg-emerald-50 text-emerald-600 shadow-emerald-50',
        blue: 'bg-blue-50 text-blue-600 shadow-blue-50'
    };
    return (
        <div className="bg-white px-8 py-6 rounded-[2rem] border border-slate-200 shadow-sm flex items-center justify-between h-[100px]">
            <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">{label}</p>
                <h4 className="text-2xl font-black text-slate-900 leading-none">{value}</h4>
            </div>
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg ${colors[color]}`}>
                {icon}
            </div>
        </div>
    );
}
