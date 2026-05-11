import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { GetProject, GenerateText, DeconstructProject, SaveProjectTasks, GetAvailableNodes, GetLocalNode, UploadProjectFile, ListProjectFiles, UpdateTaskStatus, OpenFile } from '../../wailsjs/go/main/App';

type TabType = 'dashboard' | 'chat' | 'files' | 'planning';

export default function ProjectDetail() {
    const { projectId } = useParams();
    const navigate = useNavigate();
    const [project, setProject] = useState<any>(null);
    const [activeTab, setActiveTab] = useState<TabType>('dashboard');
    const [isLoading, setIsLoading] = useState(true);
    const [chatInput, setChatInput] = useState('');
    const [messages, setMessages] = useState<any[]>([]);
    const [isThinking, setIsThinking] = useState(false);

    useEffect(() => {
        if (projectId) {
            GetProject(projectId)
                .then(setProject)
                .catch(err => {
                    console.error(err);
                    navigate('/projects');
                })
                .finally(() => setIsLoading(false));
        }
    }, [projectId]);

    const handleSendMessage = async () => {
        if (!chatInput.trim()) return;
        const userMsg = { role: 'user', content: chatInput, time: new Date().toLocaleTimeString() };
        setMessages(prev => [...prev, userMsg]);
        setChatInput('');
        setIsThinking(true);

        try {
            const response = await GenerateText(`Project Context: ${projectId}\nQuery: ${chatInput}`, "Project AI Assistant");
            const aiMsg = { role: 'ai', content: response, time: new Date().toLocaleTimeString() };
            setMessages(prev => [...prev, aiMsg]);
        } catch (err) {
            console.error(err);
        } finally {
            setIsThinking(false);
        }
    };

    if (isLoading) return <div className="h-full flex items-center justify-center animate-pulse text-emerald-600 font-black">SYNCHRONIZING WORKSPACE...</div>;

    return (
        <div className="h-full flex flex-col space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Project Header */}
            <header className="flex items-center justify-between bg-white p-8 rounded-[2.5rem] border border-slate-200 shadow-sm relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-emerald-50 rounded-full -mr-32 -mt-16 opacity-50 border-8 border-white"></div>
                <div className="relative z-10 flex items-center gap-6">
                    <button
                        onClick={() => navigate('/projects')}
                        className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center hover:bg-slate-100 transition-all text-slate-400"
                    >
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M15 19l-7-7 7-7" />
                        </svg>
                    </button>
                    <div>
                        <div className="flex items-center gap-3 cursor-pointer group" onClick={() => navigate(`/workspace/${projectId}`)}>
                            <h1 className="text-3xl font-black text-slate-900 tracking-tight group-hover:text-emerald-600 transition-colors">{project?.name}</h1>
                            <span className="text-[10px] font-black bg-emerald-600 text-white px-3 py-1 rounded-full uppercase tracking-widest group-hover:bg-emerald-700 transition-all">Open Workspace</span>
                        </div>
                        <p className="text-xs font-bold text-slate-400 mt-1 max-w-lg line-clamp-2">
                            {project?.description || 'Collaborative Workspace Node'} • {project?.memberIds?.length || 0} Connected Nodes
                        </p>
                    </div>
                </div>

                <div className="relative z-10 flex border-2 border-slate-50 bg-slate-50 h-14 p-1 rounded-2xl">
                    <TabButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} label="Dashboard" />
                    <TabButton active={activeTab === 'planning'} onClick={() => setActiveTab('planning')} label="Plan & Delegate" />
                    <TabButton active={activeTab === 'chat'} onClick={() => setActiveTab('chat')} label="AI Chat" />
                    <TabButton active={activeTab === 'files'} onClick={() => setActiveTab('files')} label="Core Files" />
                </div>
            </header>

            {/* Content Area */}
            <main className="flex-1 min-h-0 bg-white rounded-[3rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col">
                {activeTab === 'dashboard' && <DashboardView project={project} onTaskUpdate={(id, status) => {
                    if (projectId) UpdateTaskStatus(projectId, id, status).then(() => GetProject(projectId).then(setProject));
                }} />}
                {activeTab === 'planning' && <PlanningView project={project} refreshProject={() => {
                    if (projectId) GetProject(projectId).then(setProject);
                }} />}
                {activeTab === 'chat' && (
                    <div className="flex-1 flex flex-col min-h-0">
                        <div className="flex-1 overflow-y-auto p-10 space-y-6 custom-scrollbar">
                            {messages.length === 0 && (
                                <div className="h-full flex flex-col items-center justify-center space-y-4 opacity-30 grayscale py-20">
                                    <span className="text-6xl">🤖</span>
                                    <p className="text-sm font-black text-slate-900">Project AI is Online</p>
                                    <p className="text-[10px] font-bold text-slate-400">Collaborate with local LLMs in your private mesh.</p>
                                </div>
                            )}
                            {messages.map((m, i) => (
                                <div key={i} className={`flex flex-col ${m.role === 'user' ? 'items-end' : 'items-start'}`}>
                                    <div className={`max-w-[80%] p-6 rounded-3xl text-sm font-bold shadow-sm ${m.role === 'user'
                                        ? 'bg-slate-900 text-white rounded-br-none'
                                        : 'bg-slate-50 text-slate-700 border border-slate-100 rounded-bl-none'
                                        }`}>
                                        {m.content}
                                    </div>
                                    <span className="text-[8px] font-black uppercase text-slate-300 mt-2 px-2">{m.role} • {m.time}</span>
                                </div>
                            ))}
                            {isThinking && (
                                <div className="flex items-start gap-2">
                                    <div className="p-4 bg-emerald-50 rounded-2xl rounded-bl-none">
                                        <div className="flex gap-1">
                                            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce"></div>
                                            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }}></div>
                                            <div className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-bounce" style={{ animationDelay: '0.4s' }}></div>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                        <div className="p-8 border-t border-slate-50 bg-slate-50/30">
                            <div className="relative group">
                                <input
                                    type="text"
                                    value={chatInput}
                                    onChange={(e) => setChatInput(e.target.value)}
                                    onKeyDown={(e) => e.key === 'Enter' && handleSendMessage()}
                                    placeholder="Consult your project synapse..."
                                    className="w-full bg-white border-2 border-slate-100 rounded-[2rem] px-8 py-5 text-sm font-bold focus:outline-none focus:border-emerald-500 transition-all pr-24 shadow-sm group-hover:border-slate-200"
                                />
                                <button
                                    onClick={handleSendMessage}
                                    className="absolute right-3 top-1/2 -translate-y-1/2 bg-emerald-600 text-white w-14 h-14 rounded-[1.5rem] flex items-center justify-center hover:bg-emerald-700 transition-all shadow-lg shadow-emerald-100"
                                >
                                    <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 10l7-7m0 0l7 7m-7-7v18" />
                                    </svg>
                                </button>
                            </div>
                        </div>
                    </div>
                )}
                {activeTab === 'files' && <FilesView projectName={projectId || ''} />}
            </main>
        </div>
    );
}

function TabButton({ active, onClick, label }: { active: boolean, onClick: () => void, label: string }) {
    return (
        <button
            onClick={onClick}
            className={`flex items-center gap-2 px-6 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all font-outfit ${active ? 'bg-white text-emerald-600 shadow-sm' : 'text-slate-400 hover:text-slate-600'
                }`}
        >
            {label}
        </button>
    );
}

function DashboardView({ project, onTaskUpdate }: { project: any, onTaskUpdate: (id: string, status: string) => void }) {
    const tasks = project?.tasks || [];
    const completedTasks = tasks.filter((t: any) => t.status === 'Completed').length;
    const progress = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0;

    return (
        <div className="p-10 space-y-10 overflow-y-auto custom-scrollbar">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <StatCard label="Mesh Completion" value={`${progress}%`} sub={tasks.length > 0 ? `${completedTasks}/${tasks.length} Tasks` : 'Awaiting Plan'} color="emerald" progres={progress} />
                <StatCard label="Node Activity" value={`${project?.memberIds?.length || 0} Peers`} sub="Connected Nodes" color="blue" />
                <StatCard label="Memory Mesh" value="2.4 GB" sub="Shared Intelligence" color="orange" />
            </div>

            <div className="grid lg:grid-cols-2 gap-10">
                <div className="space-y-6 bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full pulsate"></div>
                        Active Directives
                    </h3>
                    <div className="space-y-4">
                        {tasks.length > 0 ? tasks.map((t: any) => (
                            <div key={t.id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center justify-between group">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest">{t.assigneeId}</p>
                                    <p className="text-sm font-bold text-slate-700">{t.title}</p>
                                </div>
                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={() => onTaskUpdate(t.id, t.status === 'Completed' ? 'Pending' : 'Completed')}
                                        className={`text-[8px] font-black uppercase px-2 py-1 rounded-full transition-all ${t.status === 'Completed' ? 'bg-emerald-600 text-white' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'
                                            }`}
                                    >
                                        {t.status}
                                    </button>
                                </div>
                            </div>
                        )) : (
                            <div className="py-10 text-center opacity-30 grayscale italic text-[10px] font-bold">
                                No tasks assigned. Use the 'Plan & Delegate' tab to generate a roadmap.
                            </div>
                        )}
                    </div>
                </div>

                <div className="space-y-6 bg-slate-50 p-8 rounded-[2.5rem] border border-slate-100">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Active Mesh Nodes</h3>
                    <div className="space-y-2">
                        {project?.memberIds?.map((m: string) => (
                            <div key={m} className="bg-white px-5 py-4 rounded-2xl border border-slate-100 flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                                    <span className="text-sm font-bold text-slate-700">{m}</span>
                                </div>
                                <span className="text-[10px] font-black text-slate-300 uppercase">Synchronized</span>
                            </div>
                        ))}
                        {(!project?.memberIds || project.memberIds.length === 0) && (
                            <p className="text-[10px] font-bold text-slate-400 italic text-center py-10">No remote nodes configured.</p>
                        )}
                    </div>
                </div>
            </div>
        </div >
    );
}

function StatCard({ label, value, sub, color, progres }: any) {
    const colorMap = {
        emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
        blue: 'bg-blue-50 text-blue-600 border-blue-100',
        orange: 'bg-orange-50 text-orange-600 border-orange-100'
    };
    return (
        <div className={`p-8 rounded-[2.5rem] border space-y-6 bg-white shadow-sm`}>
            <div className="space-y-1">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{label}</p>
                <h4 className="text-4xl font-black text-slate-900 leading-none">{value}</h4>
                <p className="text-[10px] font-bold text-slate-400 uppercase">{sub}</p>
            </div>
            {progres !== undefined && (
                <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${progres}%` }}></div>
                </div>
            )}
        </div>
    );
}
function PlanningView({ project, refreshProject }: { project: any, refreshProject: () => void }) {
    const [prompt, setPrompt] = useState('');
    const [isGenerating, setIsGenerating] = useState(false);
    const [planNodes, setPlanNodes] = useState<any[]>([]);

    useEffect(() => {
        // Fetch full node details for display/assignment
        Promise.all([GetAvailableNodes(), GetLocalNode()]).then(([nodes, local]) => {
            const all = [local, ...(nodes || [])].filter(n => project.memberIds.includes(n.id));
            setPlanNodes(all);
        });
    }, [project.memberIds]);

    const handleGenerateTasks = async () => {
        if (!prompt.trim()) return;
        setIsGenerating(true);
        try {
            const membersInfo = planNodes.map(n => `- ${n.displayName} (ID: ${n.id}, Role: ${n.role})`).join('\n');
            const aiPrompt = `Project Name: ${project.name}
Project Context: ${project.description}
Project Goal: ${prompt}

Members:
${membersInfo}

Split the project into 4-6 specific actionable tasks. Assign each task to one of the members based on their role.
Return the result strictly as a JSON array of tasks with this format:
[
  { "id": "task-1", "title": "Task title", "description": "Task details", "assigneeId": "MemberID", "status": "Pending" }
]
Only return the JSON. No preamble.`;

            const response: any = await DeconstructProject(prompt);
            const tasks = response.tasks || response; // Handle variations in AI output

            await SaveProjectTasks(project.name, tasks);
            refreshProject();
            setPrompt('');
        } catch (err) {
            console.error(err);
            alert("AI Generation failed. Check AI provider settings or connectivity.");
        } finally {
            setIsGenerating(false);
        }
    };

    return (
        <div className="flex-1 flex flex-col min-h-0 bg-slate-50/50">
            <div className="max-w-4xl mx-auto w-full p-12 space-y-10">
                <div className="space-y-2">
                    <h2 className="text-2xl font-black text-slate-900 tracking-tight">Plan & Delegate</h2>
                    <p className="text-sm font-bold text-slate-500">Provide a detailed project scope to let AI distribute the workload across the mesh.</p>
                </div>

                <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-8">
                    <div className="space-y-2">
                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">Project Directives / Scoping Prompt</label>
                        <textarea
                            value={prompt}
                            onChange={(e) => setPrompt(e.target.value)}
                            placeholder="Example: We need to build a secure P2P chat app with end-to-end encryption and a sleek emerald UI..."
                            rows={6}
                            className="w-full bg-slate-50 border border-slate-200 rounded-3xl px-8 py-6 text-sm font-bold text-slate-900 focus:outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-emerald-500 transition-all resize-none"
                        />
                    </div>

                    <button
                        onClick={handleGenerateTasks}
                        disabled={isGenerating || !prompt.trim()}
                        className={`w-full py-5 rounded-[2rem] font-black text-xs uppercase tracking-[0.2em] transition-all shadow-xl flex items-center justify-center gap-3 ${isGenerating || !prompt.trim()
                            ? 'bg-slate-100 text-slate-400 cursor-not-allowed shadow-none'
                            : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-100'
                            }`}
                    >
                        {isGenerating ? (
                            <>
                                <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin"></div>
                                AI is Reasoning...
                            </>
                        ) : (
                            <>
                                <span className="text-xl">🚀</span>
                                Split Tasks & Synchronize Mesh
                            </>
                        )}
                    </button>
                </div>

                <div className="space-y-6">
                    <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest px-2">Local Workspace Nodes ({planNodes.length})</h3>
                    <div className="grid grid-cols-2 gap-4">
                        {planNodes.map(n => (
                            <div key={n.id} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm flex items-center gap-4">
                                <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-lg">👤</div>
                                <div>
                                    <p className="text-sm font-black text-slate-900 leading-none">{n.displayName}</p>
                                    <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-tighter">{n.role}</p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}
function FilesView({ projectName }: { projectName: string }) {
    const [files, setFiles] = useState<any[]>([]);
    const [isRefreshing, setIsRefreshing] = useState(false);

    const refreshFiles = async () => {
        setIsRefreshing(true);
        try {
            const tree = await ListProjectFiles(projectName);
            setFiles(tree || []);
        } catch (err) {
            console.error(err);
        } finally {
            setIsRefreshing(false);
        }
    };

    const handleUpload = async () => {
        try {
            await UploadProjectFile(projectName);
            refreshFiles();
        } catch (err) {
            console.error(err);
        }
    };

    useEffect(() => {
        refreshFiles();
    }, [projectName]);

    return (
        <div className="flex-1 flex flex-col min-h-0 bg-slate-50/50">
            <div className="max-w-4xl mx-auto w-full p-12 space-y-10">
                <div className="flex items-center justify-between">
                    <div className="space-y-1">
                        <h2 className="text-2xl font-black text-slate-900 tracking-tight">Core Files</h2>
                        <p className="text-sm font-bold text-slate-500">Shared project artifacts and mesh-synchronized documentation.</p>
                    </div>
                    <button
                        onClick={handleUpload}
                        className="bg-slate-900 text-white px-6 py-3 rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-xl shadow-slate-200 hover:bg-black transition-all"
                    >
                        Upload Artifact
                    </button>
                </div>

                <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden flex flex-col min-h-[400px]">
                    <div className="p-6 border-b border-slate-50 bg-slate-50/30 flex justify-between items-center">
                        <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Project Repository</span>
                        <button onClick={refreshFiles} className={`text-[10px] font-black text-emerald-600 uppercase tracking-widest ${isRefreshing ? 'animate-pulse' : ''}`}>Refresh</button>
                    </div>

                    <div className="p-8 space-y-2 overflow-y-auto max-h-[500px] custom-scrollbar">
                        {files.length > 0 ? (
                            files.map((node, i) => (
                                <FileTreeItem key={i} node={node} level={0} />
                            ))
                        ) : (
                            <div className="py-20 text-center space-y-4 opacity-30 grayscale">
                                <span className="text-5xl block">📂</span>
                                <p className="text-sm font-black text-slate-900">Repository Empty</p>
                                <p className="text-[10px] font-bold text-slate-400">Upload your first artifact to sync it with the mesh.</p>
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}

function FileTreeItem({ node, level }: { node: any, level: number }) {
    const [isOpen, setIsOpen] = useState(false);

    const handleClick = () => {
        if (node.isDir) {
            setIsOpen(!isOpen);
        } else {
            OpenFile(node.path).catch(err => {
                console.error("Failed to open file:", err);
            });
        }
    };

    return (
        <div className="space-y-1">
            <div
                onClick={handleClick}
                className={`flex items-center gap-3 p-3 rounded-xl transition-all cursor-pointer hover:bg-slate-50 ${!node.isDir ? 'hover:bg-emerald-50/50 group' : ''}`}
                style={{ paddingLeft: `${level * 24 + 12}px` }}
            >
                <span className="text-lg">{node.isDir ? (isOpen ? '📂' : '📁') : '📄'}</span>
                <div className="flex-1">
                    <p className={`text-sm font-bold transition-colors ${!node.isDir ? 'text-slate-700 group-hover:text-emerald-700' : 'text-slate-700'}`}>{node.name}</p>
                    {!node.isDir && <p className="text-[8px] font-black text-slate-300 uppercase">{(node.size / 1024).toFixed(1)} KB</p>}
                </div>
                {node.isDir && (
                    <svg className={`w-3 h-3 text-slate-300 transition-transform ${isOpen ? 'rotate-180' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M19 9l-7 7-7-7" />
                    </svg>
                )}
            </div>
            {node.isDir && isOpen && node.children && (
                <div className="space-y-1">
                    {node.children.map((child: any, i: number) => (
                        <FileTreeItem key={i} node={child} level={level + 1} />
                    ))}
                </div>
            )}
        </div>
    );
}
