import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
    LayoutDashboard,
    Split,
    MessageSquare,
    BookOpen,
    FileEdit,
    Cloud,
    Cpu,
    Share2,
    Send,
    Plus,
    FileText,
    Users,
    CheckSquare,
    Settings as SettingsIcon,
    ChevronRight,
    FolderOpen,
    Search,
    Download,
    Trash2,
    Save,
    MoreHorizontal,
    Check,
    Upload,
    Activity
} from 'lucide-react';
import { GetProject, GetAvailableNodes, UploadProjectFile, DownloadFile } from '../../wailsjs/go/main/App';
import { SubmitTask } from '../../wailsjs/go/main/TaskEngine';
import * as Workspace from '../../wailsjs/go/main/Workspace';
import * as Events from '../../wailsjs/runtime/runtime';
import TaskAllocator from './TaskAllocator';
import GroupChat from './GroupChat';
import CollabEditor from './CollabEditor';

type ViewType = 'dashboard' | 'tasks' | 'tasks-assigned' | 'chat' | 'knowledge' | 'files' | 'editor' | 'activity-log';

export default function ProjectWorkspace() {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const [activeView, setActiveView] = useState<ViewType>('dashboard');
    const [project, setProject] = useState<any>(null);
    const [nodes, setNodes] = useState<any[]>([]);
    const [messages, setMessages] = useState<any[]>([
        { sender: 'AI Node', content: 'Synapse Core initialized. All team messages are end-to-end encrypted through the project mesh.', isAI: true, time: '14:20' },
    ]);

    useEffect(() => {
        if (projectId) {
            GetProject(projectId).then(setProject);
            GetAvailableNodes().then(res => setNodes(res || []));
        }

        const syncUnsub = Events.EventsOn('sync-event', (data: any) => {
            if (data.project === projectId || !data.project) {
                if (projectId) GetProject(projectId).then(setProject);
                GetAvailableNodes().then(res => setNodes(res || []));
            }
        });

        const chatUnsub = Events.EventsOn('on-new-message', (data: any) => {
            // Optional: update local messages state if used for dashboard
            setMessages(prev => [...prev, data]);
        });

        return () => {
            syncUnsub();
            chatUnsub();
        };
    }, [projectId]);

    return (
        <div className="flex h-screen bg-slate-50 text-slate-900 font-sans selection:bg-emerald-100">
            {/* Sidebar Navigation */}
            <aside className="w-80 bg-white border-r border-slate-200/60 flex flex-col shadow-[20px_0_40px_rgba(0,0,0,0.02)] z-20">
                <div
                    onClick={() => navigate('/dashboard')}
                    className="p-10 border-b border-slate-50 flex items-center gap-4 cursor-pointer hover:bg-slate-50/50 transition-all group"
                >
                    <div className="w-12 h-12 bg-emerald-600 rounded-[1.25rem] flex items-center justify-center text-white font-black text-2xl shadow-xl shadow-emerald-100 group-hover:scale-110 transition-transform duration-500">S</div>
                    <div>
                        <span className="font-black tracking-tighter text-xl uppercase block leading-none text-slate-900">Synapse</span>
                        <span className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mt-1.5 block opactiy-80">Project Node</span>
                    </div>
                </div>

                <nav className="flex-1 p-6 space-y-1.5 overflow-y-auto custom-scrollbar">
                    <SidebarItem
                        icon={<LayoutDashboard size={20} />}
                        label="Project Dashboard"
                        active={activeView === 'dashboard'}
                        onClick={() => setActiveView('dashboard')}
                    />
                    <SidebarItem
                        icon={<Split size={20} />}
                        label="AI Task Allocator"
                        active={activeView === 'tasks'}
                        onClick={() => setActiveView('tasks')}
                    />
                    <SidebarItem
                        icon={<Check size={20} />}
                        label="My Tasks"
                        active={activeView === 'tasks-assigned'}
                        onClick={() => setActiveView('tasks-assigned')}
                    />
                    <SidebarItem
                        icon={<MessageSquare size={20} />}
                        label="Group Chat"
                        active={activeView === 'chat'}
                        onClick={() => setActiveView('chat')}
                    />
                    <SidebarItem
                        icon={<BookOpen size={20} />}
                        label="Knowledge Space"
                        active={activeView === 'knowledge'}
                        onClick={() => setActiveView('knowledge')}
                    />
                    <SidebarItem
                        icon={<Share2 size={20} />}
                        label="File Sharing"
                        active={activeView === 'files'}
                        onClick={() => setActiveView('files')}
                    />
                    <SidebarItem
                        icon={<Activity size={20} />}
                        label="Activity Logs"
                        active={activeView === 'activity-log'}
                        onClick={() => setActiveView('activity-log')}
                    />
                    <SidebarItem
                        icon={<FileEdit size={20} />}
                        label="Code Editor"
                        active={activeView === 'editor'}
                        onClick={() => setActiveView('editor')}
                    />
                </nav>

                <div className="p-8 border-t border-slate-50 bg-slate-50/30">
                    <button
                        onClick={() => navigate('/dashboard')}
                        className="w-full flex items-center justify-center gap-3 p-4 bg-white border border-slate-200 rounded-2xl text-slate-500 hover:text-emerald-700 hover:border-emerald-200 hover:shadow-lg hover:shadow-emerald-50 transition-all font-black text-[10px] uppercase tracking-[0.2em]"
                    >
                        <ChevronRight size={16} className="rotate-180" />
                        Return to Hub
                    </button>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 flex flex-col overflow-hidden">
                <header className="h-24 bg-white border-b border-slate-200 flex items-center justify-between px-10 shrink-0">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <span className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-100 uppercase tracking-widest">Active Mesh</span>
                            <span className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">ID: {projectId?.slice(0, 8)}</span>
                        </div>
                        <h1 className="text-3xl font-black text-slate-900 tracking-tight">{project?.name || 'Project Workspace'}</h1>
                    </div>

                    <div className="flex items-center gap-6">
                        <div className="flex -space-x-3">
                            {(nodes || []).slice(0, 3).map((node, i) => (
                                <div key={i} className="w-10 h-10 rounded-2xl border-4 border-white bg-slate-100 flex items-center justify-center text-xs font-black ring-1 ring-slate-100" title={node.displayName}>
                                    {node.displayName?.charAt(0) || '?'}
                                </div>
                            ))}
                            <div className="w-10 h-10 rounded-2xl border-4 border-white bg-emerald-50 text-emerald-700 flex items-center justify-center text-xs font-black ring-1 ring-emerald-100">
                                +{(nodes || []).length}
                            </div>
                        </div>
                        <button className="h-12 bg-emerald-600 text-white px-8 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-emerald-700 transition-all shadow-xl shadow-emerald-100 active:scale-95">
                            Sync Node
                        </button>
                    </div>
                </header>

                <div className="flex-1 overflow-hidden relative">
                    <div className="absolute inset-0 overflow-y-auto p-10 custom-scrollbar">
                        <div className="max-w-7xl mx-auto min-h-full pb-10">
                            {activeView === 'dashboard' && <DashboardView project={project} nodes={nodes} />}
                            {activeView === 'tasks' && <TaskAllocator projectId={projectId} />}
                            {activeView === 'tasks-assigned' && <AssignedTasksView project={project} />}
                            {activeView === 'chat' && <GroupChat projectId={projectId || ""} />}
                            {activeView === 'knowledge' && <KnowledgeView projectId={projectId || ""} />}
                            {activeView === 'files' && <FileSharingView projectId={projectId || ""} projectName={project?.name || ""} />}
                            {activeView === 'activity-log' && <ActivityLogView project={project} />}
                            {activeView === 'editor' && <CollabEditor project={project} />}
                        </div>
                    </div>
                </div>
            </main>
        </div>
    );
}

function SidebarItem({ icon, label, active, onClick }: { icon: any, label: string, active: boolean, onClick: () => void }) {
    return (
        <button
            onClick={onClick}
            className={`w-full flex items-center gap-4 p-4 rounded-2xl transition-all group font-bold ${active
                ? 'bg-emerald-600 text-white shadow-lg shadow-emerald-100'
                : 'text-slate-400 hover:bg-slate-100 hover:text-slate-900'
                }`}
        >
            <div className={`${active ? 'text-white' : 'text-slate-400 group-hover:text-emerald-600'} transition-colors`}>
                {icon}
            </div>
            <span className="text-xs uppercase tracking-widest">{label}</span>
        </button>
    );
}

interface WhitePanelProps {
    children: React.ReactNode;
    title?: string;
    className?: string;
    headerAction?: React.ReactNode;
}

function WhitePanel({ children, title, className = "", headerAction }: WhitePanelProps) {
    return (
        <div className={`bg-white rounded-[2.5rem] border border-slate-200/60 shadow-[0_8px_30px_rgb(0,0,0,0.02)] overflow-hidden flex flex-col hover:shadow-[0_20px_50px_rgba(0,0,0,0.04)] transition-shadow duration-700 ${className}`}>
            {title && (
                <div className="px-10 py-8 border-b border-slate-50/80 flex items-center justify-between">
                    <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.25em]">{title}</h3>
                    {headerAction}
                </div>
            )}
            <div className="flex-1">
                {children}
            </div>
        </div>
    );
}

// --- VIEW COMPONENTS ---

function getRelativeTime(timestamp: number) {
    if (!timestamp) return 'Just now';
    const diff = Math.floor((Date.now() / 1000) - timestamp);
    if (diff < 60) return `${diff}s ago`;
    if (diff < 3600) return `${Math.floor(diff/60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff/3600)}h ago`;
    return `${Math.floor(diff/86400)}d ago`;
}

function DashboardView({ project, nodes }: any) {
    return (
        <div className="space-y-10 animate-fade-up">
            <div className="grid md:grid-cols-4 gap-8">
                <MetricCard icon={<LayoutDashboard size={20} />} label="Task Progress" value={`${Math.round((project?.progress || 0) * 100)}%`} color="emerald" />
                <MetricCard icon={<Users size={20} />} label="Active Nodes" value={(nodes || []).length.toString()} color="slate" />
                <MetricCard icon={<Cpu size={20} />} label="Mesh Load" value="12%" color="slate" />
                <MetricCard icon={<Cloud size={20} />} label="Sync Health" value="OPTIMAL" color="emerald" />
            </div>

            <div className="grid md:grid-cols-12 gap-8 h-[500px]">
                <WhitePanel title="Mission Overview" className="col-span-8 p-10">
                    <div className="space-y-8">
                        <div className="space-y-4">
                            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">Global Synchronization</p>
                            <div className="h-4 bg-slate-50 rounded-full overflow-hidden border border-slate-100">
                                <div className="h-full bg-emerald-500 rounded-full transition-all duration-1000 shadow-[0_0_15px_rgba(16,185,129,0.3)]" style={{ width: `${(project?.progress || 0) * 100}%` }}></div>
                            </div>
                        </div>
                        <div className="grid grid-cols-2 gap-10">
                            <div className="space-y-4 p-8 bg-slate-50 rounded-3xl border border-slate-100">
                                <h4 className="text-xs font-black text-slate-900 uppercase">Recent Metrics</h4>
                                <div className="space-y-3">
                                    <div className="flex justify-between text-xs font-bold"><span className="text-slate-400">P2P Uplink</span> <span className="text-emerald-600">Active</span></div>
                                    <div className="flex justify-between text-xs font-bold"><span className="text-slate-400">Encrypted Latency</span> <span className="text-slate-900">0.4ms</span></div>
                                    <div className="flex justify-between text-xs font-bold"><span className="text-slate-400">Node Availability</span> <span className="text-slate-900">99.9%</span></div>
                                </div>
                            </div>
                            <div className="space-y-4 p-8 bg-emerald-600 rounded-3xl shadow-xl shadow-emerald-100 text-white">
                                <h4 className="text-xs font-black uppercase text-emerald-100">AI Recommendation</h4>
                                <p className="text-sm font-bold leading-relaxed">"The project architecture would benefit from a dedicated security audit of the P2P layers."</p>
                            </div>
                        </div>
                    </div>
                </WhitePanel>

                <WhitePanel title="Recent Activity" className="col-span-4">
                    <div className="p-8 space-y-6 max-h-[420px] overflow-y-auto custom-scrollbar">
                        {project?.logs && project.logs.length > 0 ? project.logs.map((log: any, i: number) => (
                            <div key={i} className="flex gap-4 group">
                                <div className="w-8 h-8 rounded-xl bg-slate-50 flex shrink-0 items-center justify-center group-hover:bg-emerald-50 text-slate-400 group-hover:text-emerald-600 transition-colors">
                                    {log.action.includes('File') || log.action.includes('Saved') || log.action.includes('Upload') ? <FileText size={14} /> : 
                                     log.action.includes('Task') ? <CheckSquare size={14} /> : 
                                     log.action.includes('Project') ? <LayoutDashboard size={14} /> : 
                                     <Activity size={14} />}
                                </div>
                                <div>
                                    <p className="text-xs font-bold text-slate-700 line-clamp-2">
                                        {log.action} <span className="font-normal opacity-70">by</span> <span className="text-emerald-600 font-extrabold">{log.user}</span>
                                    </p>
                                    <p className="text-[10px] font-bold text-slate-300 uppercase mt-0.5">{getRelativeTime(log.timestamp)}</p>
                                </div>
                            </div>
                        )) : (
                            <div className="py-10 text-center opacity-30 grayscale space-y-4">
                                <Activity size={32} className="mx-auto text-slate-400" />
                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">No activity yet</p>
                            </div>
                        )}
                    </div>
                </WhitePanel>
            </div>
        </div>
    );
}

function ActivityLogView({ project }: { project: any }) {
    return (
        <div className="space-y-10 animate-fade-up">
            <header className="space-y-3">
                <p className="text-[11px] font-black text-emerald-600 uppercase tracking-[0.3em]">System Records</p>
                <h2 className="text-4xl font-black text-slate-900 tracking-tight leading-none">Project Activity Log.</h2>
            </header>

            <WhitePanel title="Full Audit Trail">
                <div className="p-8 space-y-6 max-h-[600px] overflow-y-auto custom-scrollbar">
                    {project?.logs && project.logs.length > 0 ? project.logs.map((log: any, i: number) => (
                        <div key={i} className="flex gap-4 group items-center border-b border-slate-50 pb-6 last:border-0 last:pb-0">
                            <div className="w-12 h-12 rounded-2xl bg-slate-50 flex shrink-0 items-center justify-center text-slate-400 group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
                                {log.action?.includes('File') || log.action?.includes('Upload') ? <FileText size={18} /> :
                                 log.action?.includes('Task') ? <CheckSquare size={18} /> :
                                 log.action?.includes('Project') ? <LayoutDashboard size={18} /> :
                                 <Activity size={18} />}
                            </div>
                            <div className="flex-1">
                                <p className="text-sm font-bold text-slate-700">
                                    {log.action} <span className="font-normal opacity-70">by</span> <span className="text-emerald-600 font-extrabold">{log.user}</span>
                                </p>
                            </div>
                            <div className="text-right">
                                <p className="text-[11px] font-black text-emerald-600 bg-emerald-50 px-3 py-1 rounded inline-block uppercase tracking-widest">{getRelativeTime(log.timestamp)}</p>
                                <p className="text-[9px] font-bold text-slate-300 mt-1 uppercase tracking-widest">{new Date(log.timestamp * 1000).toLocaleString()}</p>
                            </div>
                        </div>
                    )) : (
                        <div className="py-20 text-center opacity-30 grayscale space-y-4">
                            <Activity size={40} className="mx-auto text-slate-300" />
                            <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">No activity recorded yet</p>
                        </div>
                    )}
                </div>
            </WhitePanel>
        </div>
    );
}



function KnowledgeView({ projectId }: { projectId: string }) {
    const [sources, setSources] = useState<any[]>([]);
    const [isIngesting, setIsIngesting] = useState(false);
    const [query, setQuery] = useState('');
    const [isQuerying, setIsQuerying] = useState(false);
    const [history, setHistory] = useState<{ q: string; a: string }[]>([]);
    const [ingestStatus, setIngestStatus] = useState('');

    const refreshSources = () => {
        Workspace.ListKBSources(projectId)
            .then((res: any) => setSources(res || []))
            .catch(console.error);
    };

    useEffect(() => {
        refreshSources();
    }, [projectId]);

    const handleIngest = async () => {
        setIsIngesting(true);
        setIngestStatus('Opening file picker...');
        try {
            await Workspace.SelectAndIngestDocument(projectId);
            setIngestStatus('Document indexed successfully.');
            refreshSources();
        } catch (e: any) {
            setIngestStatus('Failed: ' + String(e));
        } finally {
            setIsIngesting(false);
            setTimeout(() => setIngestStatus(''), 4000);
        }
    };

    const handleQuery = async () => {
        if (!query.trim()) return;
        const q = query.trim();
        setQuery('');
        setIsQuerying(true);
        setHistory(prev => [...prev, { q, a: '...' }]);
        try {
            const answer: any = await Workspace.QueryKnowledge(projectId, q);
            setHistory(prev => {
                const updated = [...prev];
                updated[updated.length - 1].a = String(answer);
                return updated;
            });
        } catch (e: any) {
            setHistory(prev => {
                const updated = [...prev];
                updated[updated.length - 1].a = 'Error: ' + String(e);
                return updated;
            });
        } finally {
            setIsQuerying(false);
        }
    };

    const handleDelete = async (source: string) => {
        await Workspace.DeleteKBSource(projectId, source);
        refreshSources();
    };

    return (
        <div className="grid md:grid-cols-12 gap-8 h-[680px] animate-fade-up">

            {/* ── LEFT: Document Index ── */}
            <WhitePanel className="col-span-4 flex flex-col h-full border-t-[6px] border-t-emerald-600">
                <div className="px-8 py-6 border-b border-slate-100 space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="w-8 h-8 bg-emerald-600 rounded-xl flex items-center justify-center text-white">
                            <FileText size={16} />
                        </div>
                        <div>
                            <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Knowledge Index</h3>
                            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{sources.length} document{sources.length !== 1 ? 's' : ''} indexed</p>
                        </div>
                    </div>

                    <button
                        onClick={handleIngest}
                        disabled={isIngesting}
                        className={`w-full flex items-center justify-center gap-2 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all border-2 border-dashed
                        ${isIngesting
                            ? 'border-emerald-400 bg-emerald-50 text-emerald-600 animate-pulse'
                            : 'border-slate-200 text-slate-500 hover:border-emerald-400 hover:text-emerald-600 hover:bg-emerald-50'}`}
                    >
                        <Upload size={14} />
                        {isIngesting ? 'Indexing...' : 'Upload & Index Document'}
                    </button>

                    {ingestStatus && (
                        <p className="text-[10px] font-bold text-emerald-600 text-center animate-pulse">{ingestStatus}</p>
                    )}
                </div>

                <div className="flex-1 overflow-y-auto custom-scrollbar p-4 space-y-2">
                    {sources.length === 0 ? (
                        <div className="py-12 flex flex-col items-center gap-4 text-slate-300">
                            <Cloud size={40} className="opacity-30" />
                            <p className="text-[10px] font-black uppercase tracking-widest text-center">
                                No documents indexed yet.<br />Upload a file to get started.
                            </p>
                        </div>
                    ) : (
                        sources.map((s: any, i: number) => (
                            <div key={i} className="flex items-center justify-between p-4 bg-slate-50 rounded-2xl border border-slate-100 group">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-emerald-600 shadow-sm border border-slate-100 shrink-0">
                                        <FileText size={14} />
                                    </div>
                                    <div className="min-w-0">
                                        <p className="text-xs font-black text-slate-800 truncate">{s.source}</p>
                                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{s.chunks} chunks</p>
                                    </div>
                                </div>
                                <button
                                    onClick={() => handleDelete(s.source)}
                                    className="opacity-0 group-hover:opacity-100 w-7 h-7 rounded-xl bg-red-50 text-red-400 flex items-center justify-center hover:bg-red-100 transition-all shrink-0 ml-2"
                                >
                                    <Trash2 size={12} />
                                </button>
                            </div>
                        ))
                    )}
                </div>

                <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/50 rounded-b-[2.5rem]">
                    <div className="flex items-center gap-2">
                        <div className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></div>
                        <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Synced across mesh nodes</p>
                    </div>
                </div>
            </WhitePanel>

            {/* ── RIGHT: RAG Query Interface ── */}
            <WhitePanel className="col-span-8 flex flex-col h-full relative">
                {/* Header */}
                <div className="px-10 py-6 border-b border-slate-100 flex items-center gap-4 shrink-0">
                    <div className="w-10 h-10 bg-gradient-to-br from-emerald-500 to-emerald-700 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-emerald-100">
                        <Cpu size={18} />
                    </div>
                    <div>
                        <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Project Knowledge AI</h3>
                        <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Ask anything about your indexed documents</p>
                    </div>
                </div>

                {/* Conversation history */}
                <div className="flex-1 overflow-y-auto custom-scrollbar p-8 space-y-6">
                    {history.length === 0 ? (
                        <div className="h-full flex flex-col items-center justify-center text-slate-200 gap-6">
                            <Search size={48} className="opacity-30" />
                            <div className="text-center space-y-2">
                                <p className="text-sm font-black uppercase tracking-widest text-slate-400">Ask your project documents anything</p>
                                <p className="text-[10px] font-bold text-slate-300 uppercase tracking-widest">
                                    e.g. "What is the authentication flow?" or "Summarize the architecture"
                                </p>
                            </div>
                            <div className="grid grid-cols-2 gap-3 w-full max-w-md mt-4">
                                {[
                                    'Summarize this project',
                                    'What are the main components?',
                                    'List all API endpoints',
                                    'Explain the data model',
                                ].map(hint => (
                                    <button
                                        key={hint}
                                        onClick={() => setQuery(hint)}
                                        className="p-3 bg-slate-50 rounded-xl text-left text-[10px] font-bold text-slate-500 border border-slate-100 hover:bg-emerald-50 hover:border-emerald-200 hover:text-emerald-700 transition-all"
                                    >
                                        {hint}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : (
                        history.map((item, i) => (
                            <div key={i} className="space-y-4">
                                {/* User query */}
                                <div className="flex justify-end">
                                    <div className="max-w-[75%] bg-emerald-600 text-white px-6 py-4 rounded-2xl rounded-tr-md shadow-lg shadow-emerald-100">
                                        <p className="text-sm font-bold leading-relaxed">{item.q}</p>
                                    </div>
                                </div>
                                {/* AI answer */}
                                <div className="flex justify-start gap-3">
                                    <div className="w-8 h-8 bg-slate-900 rounded-xl flex items-center justify-center text-white shrink-0 mt-1">
                                        <Cpu size={14} />
                                    </div>
                                    <div className="max-w-[80%] bg-slate-50 border border-slate-100 px-6 py-5 rounded-2xl rounded-tl-md">
                                        {item.a === '...' ? (
                                            <div className="flex items-center gap-2 text-slate-400">
                                                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                                                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                                                <div className="w-2 h-2 bg-slate-300 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                                            </div>
                                        ) : (
                                            <p className="text-sm text-slate-700 font-medium leading-relaxed whitespace-pre-wrap">{item.a}</p>
                                        )}
                                    </div>
                                </div>
                            </div>
                        ))
                    )}
                </div>

                {/* Query input */}
                <div className="px-8 py-6 border-t border-slate-100 bg-white/80 backdrop-blur shrink-0">
                    {sources.length === 0 && (
                        <p className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mb-3 text-center">
                            ⚠ Upload documents first to enable AI-powered answers
                        </p>
                    )}
                    <div className="flex gap-3">
                        <input
                            value={query}
                            onChange={e => setQuery(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && !e.shiftKey && handleQuery()}
                            placeholder="Ask anything about your project documents..."
                            disabled={isQuerying}
                            className="flex-1 bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 placeholder-slate-300 focus:outline-none focus:border-emerald-500 transition-all shadow-inner disabled:opacity-50"
                        />
                        <button
                            onClick={handleQuery}
                            disabled={isQuerying || !query.trim()}
                            className="w-14 h-14 bg-emerald-600 text-white rounded-2xl flex items-center justify-center hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95"
                        >
                            {isQuerying ? <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Send size={20} />}
                        </button>
                    </div>
                </div>
            </WhitePanel>
        </div>
    );
}


function FileSharingView({ projectId, projectName }: { projectId: string, projectName: string }) {
    const [files, setFiles] = useState<any[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const refreshFiles = () => {
        if (projectId) {
            setIsLoading(true);
            Workspace.ListArtifacts(projectName).then(res => {
                setFiles(res || []);
                setIsLoading(false);
            }).catch(e => {
                console.error(e);
                setIsLoading(false);
            });
        }
    };

    useEffect(() => {
        refreshFiles();
        const unsub = Events.EventsOn('sync-event', (data: any) => {
            if (data.type === 'file' && data.project === projectName) {
                refreshFiles();
            }
        });
        return unsub;
    }, [projectId, projectName]);

    const handleUpload = async () => {
        try {
            await UploadProjectFile(projectName);
            refreshFiles();
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <WhitePanel
            title="Project Asset Vault"
            className="animate-fade-up"
            headerAction={
                <button
                    onClick={handleUpload}
                    className="bg-emerald-600 text-white px-6 py-2 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 transition-all flex items-center gap-2"
                >
                    <Plus size={14} /> Upload Artifact
                </button>
            }
        >
            <div className="overflow-x-auto">
                <table className="w-full text-left">
                    <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/50">
                            <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Asset Name</th>
                            <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Size</th>
                            <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Contributor</th>
                            <th className="px-10 py-6 text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Encryption</th>
                            <th className="px-10 py-6"></th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                        {isLoading ? (
                            <tr>
                                <td colSpan={5} className="px-10 py-20 text-center text-xs font-bold text-slate-400 uppercase tracking-widest">Scanning project mesh...</td>
                            </tr>
                        ) : files.length > 0 ? files.map((file, i) => (
                            <tr key={i} className="hover:bg-slate-50 transition-colors group">
                                <td className="px-10 py-6">
                                    <div className="flex items-center gap-4">
                                        <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400 group-hover:bg-emerald-50 group-hover:text-emerald-600 transition-colors">
                                            <FileText size={20} />
                                        </div>
                                        <span className="text-sm font-bold text-slate-700">{file.name}</span>
                                    </div>
                                </td>
                                <td className="px-10 py-6 text-[11px] font-black text-slate-400">{Math.round(file.size / 1024)} KB</td>
                                <td className="px-10 py-6 text-xs font-bold text-slate-600">Architect</td>
                                <td className="px-10 py-6">
                                    <span className="text-[9px] font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded uppercase tracking-widest">AES-256</span>
                                </td>
                                <td className="px-10 py-6 text-right space-x-3">
                                    <button
                                        onClick={() => DownloadFile(projectName, file.name).catch(console.error)}
                                        title="Decrypt & Download"
                                        className="text-slate-300 hover:text-emerald-600 transition-colors"
                                    >
                                        <Download size={16} />
                                    </button>
                                    <button className="text-slate-300 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
                                </td>
                            </tr>
                        )) : (
                            <tr>
                                <td colSpan={5} className="px-10 py-20 text-center text-xs font-bold text-slate-400 uppercase tracking-widest">No artifacts detected in mesh vault.</td>
                            </tr>
                        )}
                    </tbody>
                </table>
            </div>
        </WhitePanel>
    );
}
function AssignedTasksView({ project }: { project: any }) {
    const [profile, setProfile] = useState<any>(null);
    const [submittingTask, setSubmittingTask] = useState<string | null>(null);
    const [submissionContent, setSubmissionContent] = useState<{ [filename: string]: string }>({});

    useEffect(() => {
        import('../../wailsjs/go/main/App').then(m => m.GetUserProfile().then(setProfile));
    }, []);

    const myTasks = project?.tasks?.filter((t: any) => t.assigneeId === profile?.alias || t.assigneeId === profile?.displayName) || [];

    const handleFileContentChange = (filename: string, content: string) => {
        setSubmissionContent(prev => ({ ...prev, [filename]: content }));
    };

    const handleSubmit = async (taskId: string) => {
        if (Object.keys(submissionContent).length === 0) return;
        try {
            await SubmitTask(project.name, taskId, submissionContent as any);
            setSubmittingTask(null);
            setSubmissionContent({});
            // Project will refresh via sync listener in ProjectWorkspace
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="space-y-10 animate-fade-up">
            <header className="space-y-3">
                <p className="text-[11px] font-black text-emerald-600 uppercase tracking-[0.3em]">Personal Node Queue</p>
                <h2 className="text-4xl font-black text-slate-900 tracking-tight leading-none">Your Assigned Tasks.</h2>
            </header>

            <div className="grid gap-6">
                {myTasks.length > 0 ? myTasks.map((task: any) => (
                    <WhitePanel key={task.id} className="p-8">
                        <div className="flex items-start justify-between">
                            <div className="space-y-4 flex-1">
                                <div className="flex items-center gap-3">
                                    <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-widest ${task.status === 'Done' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                                        }`}>
                                        {task.status}
                                    </span>
                                    <h3 className="text-lg font-black text-slate-900">{task.title}</h3>
                                </div>
                                <p className="text-sm font-medium text-slate-500 leading-relaxed max-w-2xl">{task.description}</p>

                                {submittingTask === task.id ? (
                                    <div className="space-y-6 animate-fade-up pt-4">
                                        {(task.requiredFiles && task.requiredFiles.length > 0 ? task.requiredFiles : [task.title + " Output.txt"]).map((file: string, idx: number) => (
                                            <div key={idx} className="space-y-4">
                                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                                                    <FileText size={14} className="text-emerald-500" /> Complete File: {file}
                                                </label>
                                                <textarea
                                                    value={submissionContent[file] || ""}
                                                    onChange={(e) => handleFileContentChange(file, e.target.value)}
                                                    placeholder={`Paste the completed code for ${file} here...`}
                                                    className="w-full bg-slate-50 border border-slate-100 rounded-2xl p-6 text-sm font-mono focus:outline-none focus:border-emerald-500 transition-all min-h-[150px] shadow-inner"
                                                />
                                            </div>
                                        ))}

                                        <div className="flex gap-4 pt-2">
                                            <button
                                                onClick={() => handleSubmit(task.id)}
                                                className="bg-emerald-600 text-white px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-emerald-700 shadow-xl shadow-emerald-100"
                                            >
                                                Initialize Submission
                                            </button>
                                            <button
                                                onClick={() => {
                                                    setSubmittingTask(null);
                                                    setSubmissionContent({});
                                                }}
                                                className="bg-slate-100 text-slate-400 px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-slate-200"
                                            >
                                                Cancel
                                            </button>
                                        </div>
                                    </div>
                                ) : (
                                    task.status !== 'Done' && (
                                        <button
                                            onClick={() => setSubmittingTask(task.id)}
                                            className="bg-slate-900 text-white px-8 py-3 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-black transition-all"
                                        >
                                            Submit Completed Part
                                        </button>
                                    )
                                )}
                            </div>
                        </div>
                    </WhitePanel>
                )) : (
                    <div className="py-20 text-center opacity-30 grayscale space-y-4">
                        <Check size={48} className="mx-auto" />
                        <p className="text-xs font-black uppercase tracking-widest">No tasks assigned to your node.</p>
                    </div>
                )}
            </div>
        </div>
    );
}

// --- SHARED UI COMPONENTS ---

function MetricCard({ icon, label, value, color }: any) {
    const colorClasses: any = {
        emerald: 'bg-emerald-50 text-emerald-600 ring-emerald-100',
        slate: 'bg-slate-50 text-slate-600 ring-slate-100',
    };
    return (
        <div className="bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm flex items-center justify-between group hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-500">
            <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
                <h4 className="text-3xl font-black text-slate-900 tracking-tight leading-none">{value}</h4>
            </div>
            <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-all ${colorClasses[color]} ring-4 shadow-inner`}>
                {icon}
            </div>
        </div>
    );
}

function KanbanColumn({ title, tasks, color }: any) {
    const colorClasses: any = {
        slate: 'bg-slate-50 text-slate-600 border-slate-100',
        blue: 'bg-blue-50/50 text-blue-600 border-blue-50',
        orange: 'bg-orange-50/50 text-orange-600 border-orange-50',
        emerald: 'bg-emerald-50/50 text-emerald-600 border-emerald-50'
    };
    return (
        <div className="flex flex-col space-y-6">
            <div className={`p-4 rounded-2xl border flex items-center justify-between ${colorClasses[color]}`}>
                <span className="text-[10px] font-black uppercase tracking-widest">{title}</span>
                <span className="text-[10px] font-black opacity-50">{tasks.length} Nodes</span>
            </div>
            <div className="flex-1 space-y-4 overflow-y-auto custom-scrollbar pb-10">
                {tasks.map((task: any, i: number) => (
                    <div key={i} className="bg-white p-6 rounded-3xl border border-slate-200 shadow-sm hover:border-emerald-200 hover:shadow-xl hover:shadow-slate-200/50 transition-all group cursor-pointer">
                        <div className="flex items-center justify-between mb-4">
                            <span className="text-[9px] font-black text-emerald-600 uppercase tracking-widest bg-emerald-50 px-2 py-0.5 rounded leading-none">{task.assigneeId || 'AI Node'}</span>
                            <MoreHorizontal size={14} className="text-slate-300" />
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 group-hover:text-emerald-700 transition-colors leading-tight mb-2">{task.title}</h4>
                        <p className="text-[10px] font-medium text-slate-400 line-clamp-2 leading-relaxed">{task.description}</p>
                    </div>
                ))}
                {tasks.length === 0 && (
                    <div className="py-20 text-center border-2 border-dashed border-slate-100 rounded-[2rem] text-slate-300 text-[10px] font-black uppercase tracking-widest">Empty Space</div>
                )}
            </div>
        </div>
    );
}
