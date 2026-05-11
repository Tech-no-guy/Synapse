import React, { useState, useEffect } from 'react';
import {
    Users,
    Send,
    CheckSquare,
    ChevronRight,
    AlertCircle,
    Loader2,
    Layout as KanbanIcon,
    FileText,
    CheckCircle2,
    Save
} from 'lucide-react';
import { GetLocalTeam, DeconstructProject, ScaffoldProjectTasks, UpdateTaskAssignee } from '../../wailsjs/go/main/TaskEngine';
import { GetProject, GetUserProfile } from '../../wailsjs/go/main/App';

interface Peer {
    id: string;
    name: string;
    role: string;
}

interface SubTask {
    title: string;
    isCompleted: boolean;
}

interface Task {
    id: string;
    title: string;
    description: string;
    assignee: Peer;
    difficulty: string;
    status: string;
    subTasks: SubTask[];
    requiredFiles?: string[];
}

export default function TaskAllocator({ projectId }: { projectId?: string }) {
    const [team, setTeam] = useState<Peer[]>([]);
    const [tasks, setTasks] = useState<Task[]>([]);
    const [stagingTasks, setStagingTasks] = useState<Task[]>([]);
    const [isScaffolded, setIsScaffolded] = useState(false);
    
    const [prompt, setPrompt] = useState('');
    const [isArchitecting, setIsArchitecting] = useState(false);
    const [isFinalizing, setIsFinalizing] = useState(false);
    const [loadingMessage, setLoadingMessage] = useState('');
    const [taskError, setTaskError] = useState<string | null>(null);

    useEffect(() => {
        const fetchState = async () => {
            const teamData = await GetLocalTeam();
            setTeam(teamData);
            
            if (projectId) {
                const project = await GetProject(projectId);
                if (project && project.tasks && project.tasks.length > 0) {
                    const mappedTasks = project.tasks.map((pt: any) => {
                        const assignee = teamData.find((p: any) => p.id === pt.assigneeId) || { id: pt.assigneeId, name: pt.assigneeId, role: 'Unknown' };
                        return {
                            id: pt.id,
                            title: pt.title,
                            description: pt.description,
                            assignee: assignee,
                            difficulty: 'Medium',
                            status: pt.status,
                            subTasks: [],
                            requiredFiles: pt.requiredFiles || []
                        };
                    });
                    setTasks(mappedTasks);
                    setIsScaffolded(true);
                }
            }
        };
        fetchState();
    }, [projectId]);

    const handleArchitect = async () => {
        if (!prompt.trim()) return;

        setIsArchitecting(true);
        setLoadingMessage('AI is generating the initial architectural split-up...');
        setTaskError(null);

        try {
            const generatedTasks = await DeconstructProject(prompt, team);
            setStagingTasks(generatedTasks || []);
        } catch (err) {
            console.error(err);
            setTaskError(String(err));
        } finally {
            setIsArchitecting(false);
        }
    };

    const handleFinalize = async () => {
        if (!projectId || stagingTasks.length === 0) return;
        setIsFinalizing(true);
        try {
            await ScaffoldProjectTasks(projectId, stagingTasks as any);
            setTasks(stagingTasks);
            setIsScaffolded(true);
        } catch (err) {
            console.error(err);
            setTaskError(String(err));
        } finally {
            setIsFinalizing(false);
        }
    };

    const updateStagingTask = (taskId: string, field: string, value: any) => {
        setStagingTasks(prev => prev.map(t => t.id === taskId ? { ...t, [field]: value } : t));
    };

    const reassignDeployedTask = async (taskId: string, peerId: string) => {
        try {
            await UpdateTaskAssignee(projectId || "", taskId, peerId);
            const newAssignee = team.find(p => p.id === peerId);
            if (newAssignee) {
                setTasks(prev => prev.map(t =>
                    t.id === taskId ? { ...t, assignee: newAssignee } : t
                ));
            }
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="flex flex-col h-[calc(100vh-12rem)] bg-slate-50 overflow-hidden rounded-[2.5rem] border border-slate-200 shadow-xl overflow-hidden animate-fade-up">
            
            {/* Top Command Center - Strictly hidden once scaffolded to prevent destructive overwrites */}
            {!isScaffolded && (
                <div className="bg-white border-b border-slate-200 p-8 space-y-8 shadow-sm relative z-10 shrink-0">
                    <div className="flex items-center justify-between">
                        <div className="space-y-1">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-100">
                                    <KanbanIcon size={20} />
                                </div>
                                <h1 className="text-2xl font-black text-slate-900 tracking-tight">AI Modular Split-Up</h1>
                            </div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1">Deconstruct & Stage Architecture</p>
                        </div>

                        <div className="flex items-center gap-4">
                            <div className="flex -space-x-3 overflow-hidden">
                                {team.map((peer) => (
                                    <div
                                        key={peer.id}
                                        className="inline-block h-10 w-10 rounded-full ring-2 ring-white bg-emerald-50 text-emerald-700 flex items-center justify-center text-xs font-black uppercase cursor-help border border-emerald-100 shadow-sm"
                                        title={`${peer.name} (${peer.role})`}
                                    >
                                        {peer.name.split(' ').map(n => n[0]).join('')}
                                    </div>
                                ))}
                            </div>
                            <div className="h-8 w-px bg-slate-100 mx-2"></div>
                            <div className="flex flex-col items-end">
                                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Active Nodes</span>
                                <span className="text-sm font-black text-emerald-600">{team.length} Active</span>
                            </div>
                        </div>
                    </div>

                    <div className="flex gap-6 items-start">
                        <div className="flex-1 relative group">
                            <textarea
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                disabled={stagingTasks.length > 0}
                                placeholder={stagingTasks.length > 0 ? "Architecture generated. Review below to finalize..." : "Describe the project architecture (e.g., 'Build a multi-user inventory management system with real-time stock sync and a React dashboard...')"}
                                className={`w-full bg-slate-50/50 border border-slate-200 rounded-[2rem] px-8 py-6 text-sm font-bold text-slate-900 focus:outline-none focus:ring-8 focus:ring-emerald-500/5 focus:border-emerald-500 transition-all resize-none shadow-inner h-32 placeholder:text-slate-300 duration-300 ${stagingTasks.length > 0 ? 'opacity-50 cursor-not-allowed' : 'group-hover:bg-white'}`}
                            />
                            <div className="absolute top-4 right-4 text-slate-200 group-hover:text-emerald-500 transition-colors">
                                <Send size={20} />
                            </div>
                        </div>

                        {stagingTasks.length === 0 ? (
                            <button
                                onClick={handleArchitect}
                                disabled={isArchitecting || !prompt.trim()}
                                className={`h-32 px-10 rounded-[2rem] font-black text-[10px] uppercase tracking-[0.3em] transition-all flex flex-col items-center justify-center gap-4 shadow-2xl active:scale-95 min-w-[200px] ${isArchitecting || !prompt.trim()
                                    ? 'bg-slate-100 text-slate-300 cursor-not-allowed shadow-none'
                                    : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-100'
                                    }`}
                            >
                                {isArchitecting ? <Loader2 size={24} className="animate-spin" /> : <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center"><Users size={20} /></div>}
                                <span>{isArchitecting ? 'Analyzing...' : 'Generate Split-up'}</span>
                            </button>
                        ) : (
                            <button
                                onClick={handleFinalize}
                                disabled={isFinalizing}
                                className={`h-32 px-10 rounded-[2rem] font-black text-[10px] uppercase tracking-[0.3em] transition-all flex flex-col items-center justify-center gap-4 shadow-2xl active:scale-95 min-w-[200px] ${isFinalizing
                                    ? 'bg-slate-400 text-white shadow-none cursor-not-allowed'
                                    : 'bg-slate-900 text-white hover:bg-black shadow-slate-300'
                                    }`}
                            >
                                {isFinalizing ? <Loader2 size={24} className="animate-spin" /> : <div className="w-10 h-10 bg-white/10 rounded-xl flex items-center justify-center"><CheckCircle2 size={20} className="text-emerald-400" /></div>}
                                <span>{isFinalizing ? 'Scaffolding...' : 'Finalize & Allocate'}</span>
                            </button>
                        )}
                    </div>

                    {taskError && (
                        <div className="absolute inset-x-0 -bottom-1 flex justify-center z-20">
                            <div className="bg-rose-50 border border-rose-200 text-rose-600 text-[10px] font-black uppercase tracking-[0.2em] px-6 py-2 rounded-full shadow-lg flex items-center gap-3 animate-fade-up">
                                <AlertCircle size={14} />
                                Error: {taskError}
                                <button onClick={() => setTaskError(null)} className="ml-2 bg-rose-200 text-rose-700 rounded-full w-4 h-4 flex items-center justify-center">X</button>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* List Tracking Main Area */}
            <div className="flex-1 overflow-y-auto p-12 custom-scrollbar relative bg-slate-50">
                <div className="max-w-5xl mx-auto space-y-6">
                    {/* Header States */}
                    {isScaffolded ? (
                        <div className="mb-10 animate-fade-up flex justify-between items-center bg-white p-6 rounded-3xl border border-slate-200 shadow-sm">
                            <div className="flex items-center gap-4 text-emerald-600">
                                <CheckCircle2 size={28} />
                                <div>
                                    <h2 className="text-sm font-black uppercase tracking-widest text-slate-800">Scaffold Locked</h2>
                                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Split-up finalized natively. Allocations active.</p>
                                </div>
                            </div>
                            <div className="text-[10px] font-black uppercase text-slate-400 tracking-[0.3em] bg-slate-50 px-4 py-2 rounded-xl">Read-Only Structure</div>
                        </div>
                    ) : stagingTasks.length > 0 ? (
                        <div className="mb-10 animate-fade-up flex justify-between items-center">
                            <h2 className="text-xs font-black uppercase tracking-[0.3em] text-slate-400">Review AI Staging Nodes</h2>
                            <p className="text-[10px] font-bold text-slate-400 bg-white border border-slate-200 px-4 py-2 rounded-xl text-center uppercase tracking-widest shadow-sm">
                                Feel free to strictly modify logic or delegate ownership directly before locking.
                            </p>
                        </div>
                    ) : null}

                    {/* Task Cards Array */}
                    {(isScaffolded ? tasks : stagingTasks).map((task, i) => (
                        <div key={task.id || i} className="bg-white rounded-[2rem] border border-slate-200 p-8 shadow-sm hover:shadow-xl hover:shadow-slate-200/50 transition-all group animate-fade-up">
                            
                            <div className="flex gap-10">
                                {/* Left Form Module */}
                                <div className="flex-1 space-y-6">
                                    <div className="space-y-4">
                                        <div className="flex justify-between items-center">
                                            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 block ml-2">Module Payload Name</span>
                                            <span className="text-[9px] font-black uppercase tracking-widest bg-emerald-50 text-emerald-600 px-3 py-1 rounded-full border border-emerald-100">{task.difficulty || 'Medium'}</span>
                                        </div>
                                        {isScaffolded ? (
                                            <div className="px-6 py-4 bg-slate-50 rounded-2xl border border-slate-100 text-sm font-black text-slate-800">{task.title}</div>
                                        ) : (
                                            <input
                                                value={task.title}
                                                onChange={e => updateStagingTask(task.id, 'title', e.target.value)}
                                                className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-sm font-black text-slate-800 focus:outline-none focus:border-emerald-500 transition-all shadow-inner"
                                            />
                                        )}
                                    </div>
                                    
                                    <div className="space-y-4">
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 block ml-2">Structural Description</span>
                                        {isScaffolded ? (
                                            <div className="px-6 py-4 bg-slate-50 rounded-2xl border border-slate-100 text-[11px] font-bold text-slate-500 leading-relaxed min-h-[80px]">{task.description}</div>
                                        ) : (
                                            <textarea
                                                value={task.description}
                                                onChange={e => updateStagingTask(task.id, 'description', e.target.value)}
                                                className="w-full px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-[11px] font-bold text-slate-500 leading-relaxed focus:outline-none focus:border-emerald-500 transition-all shadow-inner h-24 resize-none custom-scrollbar"
                                            />
                                        )}
                                    </div>
                                </div>

                                {/* Right Allocation Module */}
                                <div className="w-[300px] shrink-0 space-y-6 flex flex-col">
                                    <div className="space-y-4">
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 block ml-2 flex items-center gap-2">
                                            <Users size={12} /> Target Delegate
                                        </span>
                                        <select
                                            value={task.assignee?.id || ''}
                                            onChange={e => isScaffolded 
                                                ? reassignDeployedTask(task.id, e.target.value) 
                                                : updateStagingTask(task.id, 'assignee', team.find(p => p.id === e.target.value))
                                            }
                                            className="w-full px-6 py-4 bg-emerald-50/50 border border-emerald-100 text-emerald-700 rounded-2xl text-xs font-black uppercase tracking-widest focus:outline-none focus:border-emerald-500 transition-all cursor-pointer appearance-none shadow-[inset_0_2px_4px_rgba(16,185,129,0.05)]"
                                        >
                                            {team.map(p => (
                                                <option key={p.id} value={p.id}>{p.name} ({p.role})</option>
                                            ))}
                                        </select>
                                    </div>
                                    
                                    <div className="space-y-4 flex-1 flex flex-col">
                                        <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 block ml-2 flex flex-col gap-1 items-start">
                                            <div className="flex items-center gap-2"><FileText size={12} /> Target File Scaffolding</div>
                                            <span className="text-[8px] opacity-60 ml-5">(Line separated paths)</span>
                                        </span>
                                        {isScaffolded ? (
                                            <div className="flex-1 px-6 py-4 bg-slate-50 border border-slate-100 rounded-2xl text-[10px] font-black text-slate-500 leading-relaxed min-h-[100px] overflow-y-auto custom-scrollbar uppercase tracking-widest">
                                                {(task.requiredFiles || []).map((f, idx) => (
                                                    <div key={idx} className="mb-2 last:mb-0 truncate hover:text-emerald-600 transition-colors">{f}</div>
                                                ))}
                                            </div>
                                        ) : (
                                            <textarea
                                                value={(task.requiredFiles || []).join('\n')}
                                                onChange={e => updateStagingTask(task.id, 'requiredFiles', e.target.value.split('\n'))}
                                                className="w-full flex-1 px-6 py-4 bg-slate-50 border border-slate-200 rounded-2xl text-[10px] font-black text-slate-500 uppercase tracking-widest focus:outline-none focus:border-emerald-500 transition-all shadow-inner resize-none custom-scrollbar min-h-[100px] leading-relaxed"
                                                placeholder="src/main.ts&#10;assets/style.css"
                                            />
                                        )}
                                    </div>
                                </div>
                            </div>
                        </div>
                    ))}

                    {!isScaffolded && stagingTasks.length === 0 && (
                        <div className="flex flex-col items-center justify-center py-20 opacity-30 pointer-events-none">
                            <KanbanIcon size={64} className="mb-6 grayscale" />
                            <h3 className="text-sm font-black uppercase tracking-[0.3em] text-slate-600">Awaiting Subnet Instructions</h3>
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
