import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GetAvailableNodes, GetLocalNode, CreateProject as CreateProjectAPI } from '../../wailsjs/go/main/App';
import { Plus, RefreshCw, Monitor, Check } from 'lucide-react';

export default function CreateProject() {
    const navigate = useNavigate();
    const [step, setStep] = useState(1);
    const [projectName, setProjectName] = useState('');
    const [projectDescription, setProjectDescription] = useState('');
    const [availableNodes, setAvailableNodes] = useState<any[]>([]);
    const [localNode, setLocalNode] = useState<any>(null);
    const [selectedNodes, setSelectedNodes] = useState<string[]>([]);
    const [isCreating, setIsCreating] = useState(false);
    const [isLoadingNodes, setIsLoadingNodes] = useState(false);

    const refreshNodes = async () => {
        setIsLoadingNodes(true);
        try {
            const [nodes, local] = await Promise.all([
                GetAvailableNodes(),
                GetLocalNode()
            ]);
            setAvailableNodes(nodes || []);
            setLocalNode(local);

            // Auto-select local node if not already selected
            if (local && !selectedNodes.includes(local.id)) {
                setSelectedNodes(prev => [...new Set([...prev, local.id])]);
            }
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoadingNodes(false);
        }
    };

    useEffect(() => {
        if (step === 2) {
            refreshNodes();
            const interval = setInterval(refreshNodes, 3000);
            return () => clearInterval(interval);
        }
    }, [step]);

    const toggleNode = (id: string) => {
        setSelectedNodes(prev =>
            prev.includes(id) ? prev.filter(n => n !== id) : [...prev, id]
        );
    };

    const handleCreate = async () => {
        if (!projectName.trim()) return;
        setIsCreating(true);
        try {
            await CreateProjectAPI(projectName, projectDescription, selectedNodes);
            navigate(`/workspace/${encodeURIComponent(projectName)}`);
        } catch (err) {
            console.error(err);
        } finally {
            setIsCreating(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto space-y-16 animate-fade-up">
            <header className="space-y-4">
                <p className="text-[11px] font-black text-emerald-600 uppercase tracking-[0.3em]">Project Initiation Hub • Phase {step} of 2</p>
                <h1 className="text-5xl font-[900] text-slate-900 tracking-tight leading-none">
                    {step === 1 ? 'Define Parameters.' : 'Establish Mesh.'}
                </h1>
            </header>

            {step === 1 ? (
                /* Step 1: Name and Description */
                <div className="bg-white p-16 rounded-[3rem] border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.02)] space-y-10 max-w-3xl">
                    <div className="space-y-8">
                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-4">Deployment Name</label>
                            <input
                                type="text"
                                value={projectName}
                                onChange={(e) => setProjectName(e.target.value)}
                                placeholder="Sync-Nexus-01"
                                className="w-full bg-slate-50 border border-slate-100 rounded-[2rem] px-8 py-6 text-sm font-bold text-slate-900 focus:outline-none focus:ring-8 focus:ring-emerald-500/5 focus:border-emerald-500 transition-all shadow-inner"
                            />
                        </div>
                        <div className="space-y-3">
                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-4">Operational Brief</label>
                            <textarea
                                value={projectDescription}
                                onChange={(e) => setProjectDescription(e.target.value)}
                                placeholder="Describe the focus of this decentralized workspace..."
                                rows={4}
                                className="w-full bg-slate-50 border border-slate-100 rounded-[2rem] px-8 py-6 text-sm font-bold text-slate-900 focus:outline-none focus:ring-8 focus:ring-emerald-500/5 focus:border-emerald-500 transition-all resize-none shadow-inner"
                            />
                        </div>
                    </div>

                    <div className="pt-6">
                        <button
                            onClick={() => setStep(2)}
                            disabled={!projectName.trim()}
                            className={`w-full py-6 rounded-[2rem] font-black text-[10px] uppercase tracking-[0.3em] transition-all shadow-2xl active:scale-95 ${!projectName.trim()
                                ? 'bg-slate-100 text-slate-300 cursor-not-allowed shadow-none'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-100'
                                }`}
                        >
                            Next: Node Calibration
                        </button>
                    </div>
                </div>
            ) : (
                /* Step 2: Member Selection */
                <div className="grid lg:grid-cols-2 gap-10">
                    <div className="space-y-10 bg-white p-16 rounded-[3rem] border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.02)] flex flex-col justify-between">
                        <div className="space-y-8">
                            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] border-b border-slate-50 pb-6">Deployment Spec</h3>
                            <div className="space-y-6">
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.2em]">Target ID</p>
                                    <p className="text-2xl font-[900] text-slate-900 tracking-tight">{projectName}</p>
                                </div>
                                <div className="space-y-1">
                                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em]">Purpose</p>
                                    <p className="text-sm font-bold text-slate-500 leading-relaxed">{projectDescription || 'Pure collaborative research.'}</p>
                                </div>
                            </div>
                        </div>

                        <div className="pt-10 flex gap-4">
                            <button
                                onClick={() => setStep(1)}
                                className="flex-1 py-5 rounded-[1.5rem] font-black text-[10px] uppercase tracking-[0.2em] bg-slate-50 text-slate-400 hover:bg-slate-100 transition-all active:scale-95"
                            >
                                Re-Configure
                            </button>
                            <button
                                onClick={handleCreate}
                                disabled={isCreating}
                                className="flex-[2] py-5 rounded-[1.5rem] font-black text-[10px] uppercase tracking-[0.2em] bg-emerald-600 text-white hover:bg-emerald-700 shadow-2xl shadow-emerald-100 transition-all active:scale-95 flex items-center justify-center gap-3"
                            >
                                {isCreating ? 'Calibrating...' : 'Initialize Mesh'}
                            </button>
                        </div>
                    </div>

                    <div className="space-y-8 bg-white p-12 rounded-[3rem] border border-slate-100 shadow-[0_20px_50px_rgba(0,0,0,0.02)] flex flex-col min-h-[550px]">
                        <div className="flex justify-between items-center border-b border-slate-50 pb-6">
                            <h3 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em]">Nearby Mesh Nodes</h3>
                            <button onClick={refreshNodes} className="text-[10px] font-black text-emerald-600 hover:text-emerald-700 transition-colors uppercase tracking-widest flex items-center gap-2">
                                <RefreshCw size={12} className={isLoadingNodes ? 'animate-spin' : ''} />
                                Rescan
                            </button>
                        </div>

                        <div className="flex-1 space-y-4 overflow-y-auto max-h-[450px] pr-4 custom-scrollbar mt-4">
                            {localNode && (
                                <div className="w-full p-6 rounded-[2rem] border-2 border-emerald-500 bg-emerald-50/30 flex items-center justify-between shadow-sm">
                                    <div className="flex items-center gap-5">
                                        <div className="w-12 h-12 rounded-2xl bg-emerald-600 text-white flex items-center justify-center shadow-lg">
                                            <Monitor size={24} />
                                        </div>
                                        <div className="text-left space-y-0.5">
                                            <div className="flex items-center gap-2">
                                                <p className="text-base font-[900] text-slate-900 leading-tight">{localNode.displayName}</p>
                                                <span className="text-[8px] font-black bg-emerald-200 text-emerald-800 px-2 py-0.5 rounded-full uppercase">Local</span>
                                            </div>
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{localNode.role}</p>
                                        </div>
                                    </div>
                                    <div className="w-7 h-7 rounded-full bg-emerald-500 shadow-lg shadow-emerald-200 flex items-center justify-center text-white">
                                        <Check size={16} strokeWidth={4} />
                                    </div>
                                </div>
                            )}

                            {availableNodes.length > 0 ? availableNodes.map(node => (
                                <button
                                    key={node.id}
                                    onClick={() => toggleNode(node.id)}
                                    className={`w-full p-6 rounded-[2rem] border-2 transition-all flex items-center justify-between group transform hover:-translate-y-1 duration-300 ${selectedNodes.includes(node.id)
                                        ? 'border-emerald-500 bg-emerald-50/30 shadow-md'
                                        : 'border-slate-50 bg-slate-50/50 hover:bg-white hover:border-slate-200 shadow-sm'
                                        }`}
                                >
                                    <div className="flex items-center gap-5">
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center transition-all duration-500 shadow-md ${selectedNodes.includes(node.id) ? 'bg-emerald-600 text-white' : 'bg-white text-slate-300 grayscale group-hover:grayscale-0'
                                            }`}>
                                            <Monitor size={24} />
                                        </div>
                                        <div className="text-left space-y-0.5">
                                            <p className="text-base font-[900] text-slate-900 leading-tight group-hover:text-emerald-700 transition-colors">{node.displayName}</p>
                                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none">{node.role} • {node.ipAddress}</p>
                                        </div>
                                    </div>
                                    <div className={`w-7 h-7 rounded-full border-2 transition-all flex items-center justify-center ${selectedNodes.includes(node.id) ? 'border-emerald-500 bg-emerald-500 text-white shadow-lg shadow-emerald-100' : 'border-slate-200 bg-white'
                                        }`}>
                                        {selectedNodes.includes(node.id) && <Check size={16} strokeWidth={4} />}
                                    </div>
                                </button>
                            )) : (
                                <div className="py-24 text-center space-y-6 opacity-30 grayscale">
                                    <div className="w-20 h-20 bg-slate-100 rounded-full mx-auto flex items-center justify-center">
                                        <RefreshCw size={32} className="animate-spin duration-slow" />
                                    </div>
                                    <div className="space-y-2">
                                        <p className="text-sm font-black text-slate-900 uppercase tracking-widest">Scanning Subnet</p>
                                        <p className="text-[10px] font-bold text-slate-400 max-w-[200px] mx-auto leading-relaxed">Establish Mesh points by activating Synapse on other local nodes.</p>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}