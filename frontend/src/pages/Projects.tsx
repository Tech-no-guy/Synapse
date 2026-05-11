import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { ListProjects } from '../../wailsjs/go/main/App';
import * as Events from '../../wailsjs/runtime/runtime';
import { Plus, Search, ArrowUpRight } from 'lucide-react';

export default function Projects() {
    const navigate = useNavigate();
    const [projects, setProjects] = useState<string[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');

    const fetchProjects = async () => {
        setIsLoading(true);
        try {
            const list = await ListProjects();
            setProjects(list || []);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    useEffect(() => {
        fetchProjects();
        const unregister = Events.EventsOn('sync-event', (data: any) => {
            if (data.type === 'project' || data.type === 'task' || data.type === 'file') {
                fetchProjects();
            }
        });
        return unregister;
    }, []);

    const filteredProjects = projects.filter(p =>
        p.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <div className="space-y-16 animate-fade-up">
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-10">
                <div className="space-y-3">
                    <p className="text-[11px] font-black text-emerald-600 uppercase tracking-[0.3em]">Mesh Repositories</p>
                    <h1 className="text-5xl font-[900] text-slate-900 tracking-tight leading-none">Your Projects.</h1>
                </div>
                <button
                    onClick={() => navigate('/create')}
                    className="bg-emerald-600 text-white px-10 py-5 rounded-[2rem] font-black text-[10px] uppercase tracking-[0.25em] hover:bg-emerald-700 transition-all shadow-2xl shadow-emerald-100 flex items-center gap-3 active:scale-95 transform hover:-translate-y-1"
                >
                    <Plus size={18} /> Initialize Node
                </button>
            </header>

            <div className="space-y-10">
                <div className="relative max-w-lg group">
                    <input
                        type="text"
                        placeholder="Search active project nodes..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        className="w-full bg-white border border-slate-200/60 rounded-[1.75rem] px-8 py-5 text-sm font-bold text-slate-900 focus:outline-none focus:ring-8 focus:ring-emerald-500/5 focus:border-emerald-500 transition-all pl-14 shadow-sm"
                    />
                    <div className="absolute left-6 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-500 transition-colors">
                        <Search size={20} />
                    </div>
                </div>

                {isLoading ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {[1, 2, 3].map(i => (
                            <div key={i} className="h-48 bg-slate-100 rounded-[2.5rem] animate-pulse"></div>
                        ))}
                    </div>
                ) : filteredProjects.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                        {filteredProjects.map(project => (
                            <button
                                key={project}
                                onClick={() => navigate(`/workspace/${encodeURIComponent(project)}`)}
                                className="bg-white p-10 rounded-[3rem] border border-slate-200/60 shadow-[0_8px_30px_rgb(0,0,0,0.02)] hover:shadow-[0_20px_50px_rgba(0,0,0,0.05)] hover:border-emerald-200 transition-all text-left group relative flex flex-col justify-between aspect-square transform hover:-translate-y-2 duration-500"
                            >
                                <div className="space-y-6">
                                    <div className="w-16 h-16 bg-slate-50 text-slate-400 rounded-3xl flex items-center justify-center text-3xl group-hover:bg-emerald-600 group-hover:text-white transition-all duration-500 shadow-inner">📁</div>
                                    <div className="space-y-2">
                                        <h3 className="text-2xl font-[900] text-slate-900 leading-tight tracking-tight group-hover:text-emerald-700 transition-colors">{project}</h3>
                                        <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.2em] leading-none">Encrypted Mesh Node</p>
                                    </div>
                                </div>
                                <div className="flex items-center justify-between pt-8 border-t border-slate-50">
                                    <div className="flex -space-x-3">
                                        {[1, 2].map(i => (
                                            <div key={i} className="w-8 h-8 rounded-xl bg-slate-100 border-2 border-white flex items-center justify-center text-[10px] font-black text-slate-400 shadow-sm">👤</div>
                                        ))}
                                    </div>
                                    <span className="text-[10px] font-black text-emerald-600 uppercase tracking-[0.25em] group-hover:translate-x-2 transition-transform inline-flex items-center gap-2">
                                        Access Hub
                                        <ArrowUpRight size={14} />
                                    </span>
                                </div>
                            </button>
                        ))}
                    </div>
                ) : (
                    <div className="py-32 text-center bg-white rounded-[3rem] border border-dashed border-slate-200">
                        <div className="max-w-xs mx-auto space-y-4 opacity-50 grayscale">
                            <span className="text-6xl block">📂</span>
                            <div className="space-y-2">
                                <h3 className="text-lg font-black text-slate-900 leading-tight">No Projects Found</h3>
                                <p className="text-xs font-medium text-slate-500 leading-relaxed">
                                    Start a new collaborative mesh by clicking the button above to create your first project.
                                </p>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
