import React, { useState, useEffect, useRef } from 'react';
import {
    FolderTree,
    FileCode,
    Folder,
    ChevronRight,
    ChevronDown,
    Save,
    Share2,
    RefreshCw,
    File,
    Terminal,
    Users,
    FilePlus,
    FolderPlus,
    X,
    Check
} from 'lucide-react';
import {
    GetProjectSourceFiles,
    ReadFileContent,
    SaveFileContent,
    BroadcastFileChange,
    CreateNewFile,
    CreateNewFolder
} from '../../wailsjs/go/main/EditorEngine';
import { GetAvailableNodes } from '../../wailsjs/go/main/App';
import * as Events from '../../wailsjs/runtime/runtime';

interface FileNode {
    name: string;
    path: string;
    isDir: boolean;
    children?: FileNode[];
}

interface EditorDelta {
    filePath: string;
    content: string;
    timestamp: number;
    peerId: string;
}

export default function CollabEditor({ project }: { project: any }) {
    const [fileTree, setFileTree] = useState<FileNode[]>([]);
    const [activeFilePath, setActiveFilePath] = useState<string>('');
    const [editorContent, setEditorContent] = useState<string>('');
    const [isSaving, setIsSaving] = useState(false);
    const [selectedNode, setSelectedNode] = useState<FileNode | null>(null);
    const [activePeers, setActivePeers] = useState<string[]>([]);

    // Creation State
    const [creationType, setCreationType] = useState<'file' | 'folder' | null>(null);
    const [newName, setNewName] = useState('');

    const broadcastTimer = useRef<any>(null);

    const refreshTree = async () => {
        if (!project || !project.name) return;
        try {
            const tree = await GetProjectSourceFiles(project.name);
            setFileTree(tree);
        } catch (err) {
            console.error(err);
        }
    };

    // Load file tree and active peers on mount
    useEffect(() => {
        refreshTree();

        // Load active peers from network
        GetAvailableNodes().then(nodes => {
            const peerNames = Object.values(nodes).map((n: any) => n.displayName || n.alias || 'Peer');
            setActivePeers(peerNames);
        }).catch(console.error);
    }, [project?.name]);

    // Listen for collaborative file changes
    useEffect(() => {
        const unsub = Events.EventsOn('on-file-changed', (delta: EditorDelta) => {
            if (delta.filePath === activeFilePath) {
                setEditorContent(delta.content);
            }
        });

        return () => {
            unsub();
            if (broadcastTimer.current) clearTimeout(broadcastTimer.current);
        };
    }, [activeFilePath]);

    const handleNodeClick = async (node: FileNode) => {
        setSelectedNode(node);
        if (!node.isDir) {
            try {
                const content = await ReadFileContent(project.name, node.path);
                setActiveFilePath(node.path);
                setEditorContent(content);
            } catch (err) {
                console.error(err);
            }
        }
    };

    const handleTextChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
        const newContent = e.target.value;
        setEditorContent(newContent);

        if (broadcastTimer.current) clearTimeout(broadcastTimer.current);
        broadcastTimer.current = setTimeout(() => {
            if (activeFilePath) {
                BroadcastFileChange(project.name, activeFilePath, newContent);
            }
        }, 500);
    };

    const handleSave = async () => {
        if (!activeFilePath) return;
        setIsSaving(true);
        try {
            await SaveFileContent(project.name, activeFilePath, editorContent);
            await BroadcastFileChange(project.name, activeFilePath, editorContent);
        } catch (err) {
            console.error(err);
        } finally {
            setIsSaving(false);
        }
    };

    const handleCreate = async () => {
        if (!newName) return;

        let parentDir = '';
        if (selectedNode) {
            parentDir = selectedNode.isDir ? selectedNode.path : selectedNode.path.split(/[\\/]/).slice(0, -1).join('/');
        }

        try {
            // Target path is relative to the project src directory
            const targetPath = parentDir
                ? `${parentDir}/${newName}`
                : newName;

            if (creationType === 'file') {
                await CreateNewFile(project.name, targetPath);
            } else {
                await CreateNewFolder(project.name, targetPath);
            }
            setNewName('');
            setCreationType(null);
            await refreshTree();
        } catch (err) {
            console.error(err);
        }
    };

    return (
        <div className="flex h-[calc(100vh-12rem)] bg-white rounded-[2.5rem] border border-slate-200 shadow-2xl overflow-hidden animate-fade-up">
            {/* Sidebar: File Explorer */}
            <aside className="w-72 bg-white border-r border-slate-100 flex flex-col shrink-0">
                <div className="p-6 border-b border-slate-50 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <FolderTree size={18} className="text-emerald-600" />
                        <h3 className="text-[10px] font-black text-slate-900 uppercase tracking-widest leading-none">Explorer</h3>
                    </div>
                    <div className="flex items-center gap-2">
                        <button
                            onClick={() => setCreationType(creationType === 'file' ? null : 'file')}
                            className={`p-1.5 rounded-lg transition-all ${creationType === 'file' ? 'bg-emerald-50 text-emerald-600' : 'text-slate-400 hover:text-emerald-600 hover:bg-slate-50'}`}
                            title="New File"
                        >
                            <FilePlus size={16} />
                        </button>
                        <button
                            onClick={() => setCreationType(creationType === 'folder' ? null : 'folder')}
                            className={`p-1.5 rounded-lg transition-all ${creationType === 'folder' ? 'bg-emerald-50 text-emerald-600' : 'text-slate-400 hover:text-emerald-600 hover:bg-slate-50'}`}
                            title="New Folder"
                        >
                            <FolderPlus size={16} />
                        </button>
                    </div>
                </div>

                {creationType && (
                    <div className="p-4 bg-slate-50 border-b border-slate-100 animate-in slide-in-from-top-2 duration-300">
                        <div className="relative">
                            <input
                                type="text"
                                value={newName}
                                onChange={(e) => setNewName(e.target.value)}
                                placeholder={creationType === 'file' ? "filename.txt" : "folder name"}
                                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                                className="w-full bg-white border border-slate-200 rounded-xl px-4 py-2.5 text-xs font-bold focus:outline-none focus:border-emerald-500 transition-all font-mono pr-10 shadow-sm"
                                autoFocus
                            />
                            <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                                <button onClick={handleCreate} className="text-emerald-600 hover:bg-emerald-50 p-1 rounded-md transition-colors">
                                    <Check size={14} />
                                </button>
                                <button onClick={() => setCreationType(null)} className="text-slate-400 hover:bg-slate-100 p-1 rounded-md transition-colors">
                                    <X size={14} />
                                </button>
                            </div>
                        </div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] mt-3 px-1">
                            Creating in: <span className="text-slate-600 font-mono italic-none">{selectedNode ? (selectedNode.isDir ? selectedNode.name : 'same dir') : 'root'}</span>
                        </p>
                    </div>
                )}

                <div className="flex-1 overflow-y-auto p-4 custom-scrollbar">
                    <FileTreeList
                        nodes={fileTree}
                        onNodeClick={handleNodeClick}
                        activePath={activeFilePath}
                        selectedPath={selectedNode?.path || ''}
                    />
                </div>
            </aside>

            {/* Editor Canvas */}
            <main className="flex-1 flex flex-col bg-slate-900">
                <header className="h-14 bg-slate-800 border-b border-slate-700 flex items-center justify-between px-6 shrink-0">
                    <div className="flex items-center gap-4">
                        <FileCode size={16} className="text-emerald-400" />
                        <span className="text-[10px] font-mono font-bold text-slate-400 truncate max-w-sm tracking-tight">
                            {activeFilePath || 'Select a file to begin editing'}
                        </span>
                    </div>

                    <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                            <div className="flex -space-x-2">
                                {activePeers.length > 0 ? activePeers.map((peer, i) => (
                                    <div
                                        key={i}
                                        className="w-6 h-6 rounded-full border-2 border-slate-800 bg-emerald-500 flex items-center justify-center text-[8px] font-black text-white shadow-sm"
                                        title={peer}
                                    >
                                        {peer[0]}
                                    </div>
                                )) : (
                                    <div className="w-6 h-6 rounded-full border-2 border-slate-800 bg-slate-700 flex items-center justify-center text-[8px] font-black text-slate-400">
                                        P
                                    </div>
                                )}
                            </div>
                            <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest">Mesh Active</span>
                        </div>

                        <button
                            onClick={handleSave}
                            disabled={!activeFilePath || isSaving}
                            className={`flex items-center gap-2 px-6 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${isSaving || !activeFilePath
                                ? 'bg-slate-700 text-slate-500'
                                : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-lg shadow-emerald-900/40'
                                }`}
                        >
                            <Save size={14} />
                            {isSaving ? 'Syncing...' : 'Save & Sync'}
                        </button>
                    </div>
                </header>

                <div className="flex-1 relative group">
                    {!activeFilePath ? (
                        <div className="absolute inset-0 flex flex-col items-center justify-center text-slate-700 pointer-events-none opacity-20">
                            <Terminal size={64} className="mb-6" />
                            <p className="text-xs font-black uppercase tracking-[0.3em]">Synapse Terminal Standby</p>
                        </div>
                    ) : (
                        <textarea
                            value={editorContent}
                            onChange={handleTextChange}
                            className="w-full h-full bg-transparent text-slate-100 font-mono text-sm p-12 focus:outline-none resize-none leading-relaxed selection:bg-emerald-500/30 custom-scrollbar"
                            spellCheck={false}
                            placeholder="// Start coding..."
                        />
                    )}
                </div>
            </main>
        </div>
    );
}

function FileTreeList({ nodes, onNodeClick, activePath, selectedPath, depth = 0 }: {
    nodes: FileNode[],
    onNodeClick: (node: FileNode) => void,
    activePath: string,
    selectedPath: string,
    depth?: number
}) {
    // Sort nodes: directories first, then files
    const sortedNodes = [...(nodes || [])].sort((a, b) => {
        if (a.isDir && !b.isDir) return -1;
        if (!a.isDir && b.isDir) return 1;
        return a.name.localeCompare(b.name);
    });

    return (
        <div className="space-y-0.5">
            {sortedNodes.map((node) => (
                <div key={node.path}>
                    <button
                        onClick={() => onNodeClick(node)}
                        className={`w-full flex items-center gap-2.5 py-1.5 px-3 rounded-xl transition-all group ${selectedPath === node.path
                            ? 'bg-emerald-50 text-emerald-700'
                            : activePath === node.path
                                ? 'bg-slate-50 text-slate-900 border border-slate-100'
                                : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                            }`}
                        style={{ paddingLeft: `${depth * 16 + 12}px` }}
                    >
                        {node.isDir ? (
                            <Folder size={14} className={selectedPath === node.path ? 'text-emerald-600' : 'text-slate-300 group-hover:text-amber-400'} />
                        ) : (
                            <File size={14} className={activePath === node.path ? 'text-emerald-600' : 'text-slate-300 group-hover:text-emerald-400'} />
                        )}
                        <span className={`text-[11px] truncate ${activePath === node.path || selectedPath === node.path ? 'font-black' : 'font-bold'}`}>
                            {node.name}
                        </span>
                    </button>
                    {node.isDir && node.children && (
                        <FileTreeList
                            nodes={node.children}
                            onNodeClick={onNodeClick}
                            activePath={activePath}
                            selectedPath={selectedPath}
                            depth={depth + 1}
                        />
                    )}
                </div>
            ))}
        </div>
    );
}
