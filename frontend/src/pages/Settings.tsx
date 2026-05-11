import React, { useState, useEffect } from 'react';
import {
    Cpu,
    Globe,
    Database,
    Shield,
    CheckCircle2,
    Loader2,
    Save,
    Zap,
    Layout,
    Key,
    HardDrive,
    Server
} from 'lucide-react';
import { GetGlobalConfig, SaveGlobalConfig } from '../../wailsjs/go/main/SettingsEngine';
import { TestAIConnection } from '../../wailsjs/go/main/AIGateway';

interface AIConfig {
    activeProvider: string;
    ollamaUrl: string;
    ollamaModel: string;
    bitNetPath: string;
    bitNetModel: string;
    openRouterKey: string;
    openRouterVerifierKey: string;
    openRouterUrl: string;
    openRouterModel: string;
    openRouterVerifierModel: string;
    huggingFaceToken: string;
    huggingFaceModel: string;
    contextLimit: number;
    networkPort: number;
    autoDiscovery: boolean;
    storagePath: string;
    autoCleanup: boolean;
    encryptionKey: string;
}

type TabType = 'ai' | 'network' | 'storage';

export default function Settings() {
    const [activeTab, setActiveTab] = useState<TabType>('ai');
    const [config, setConfig] = useState<AIConfig>({
        activeProvider: 'openrouter',
        ollamaUrl: 'http://localhost:11434',
        ollamaModel: 'llama3',
        bitNetPath: '',
        bitNetModel: 'bitnet-1.58b',
        openRouterKey: '',
        openRouterVerifierKey: '',
        openRouterUrl: 'https://openrouter.ai/api/v1',
        openRouterModel: 'meta-llama/llama-3.3-70b-instruct:free',
        openRouterVerifierModel: 'nvidia/nemotron-3-super-120b-a12b:free',
        huggingFaceToken: '',
        huggingFaceModel: '',
        contextLimit: 4096,
        networkPort: 8080,
        autoDiscovery: true,
        storagePath: './synapse_data',
        autoCleanup: false,
        encryptionKey: ''
    });
    const [isSaving, setIsSaving] = useState(false);
    const [testStatus, setTestStatus] = useState<{ [key: string]: 'idle' | 'testing' | 'success' | 'error' }>({});
    const [showToast, setShowToast] = useState(false);

    useEffect(() => {
        GetGlobalConfig().then((data: any) => setConfig(prev => ({ ...prev, ...data }))).catch(console.error);
    }, []);

    const handleSave = async () => {
        setIsSaving(true);
        try {
            await SaveGlobalConfig(config);
            setShowToast(true);
            setTimeout(() => setShowToast(false), 3000);
        } catch (err) {
            console.error(err);
        } finally {
            setIsSaving(false);
        }
    };

    const handleTestConnection = async (provider: string) => {
        setTestStatus(prev => ({ ...prev, [provider]: 'testing' }));
        try {
            const success = await TestAIConnection(provider);
            setTestStatus(prev => ({ ...prev, [provider]: success ? 'success' : 'error' }));
        } catch (err) {
            setTestStatus(prev => ({ ...prev, [provider]: 'error' }));
        }
    };

    const TabItem = ({ id, label, icon: Icon }: { id: TabType, label: string, icon: any }) => (
        <button
            onClick={() => setActiveTab(id)}
            className={`flex items-center gap-2 px-6 py-3 transition-all border-b-2 ${activeTab === id
                ? 'border-emerald-600 text-emerald-700 font-black'
                : 'border-transparent text-slate-400 hover:text-slate-600 font-bold'
                }`}
        >
            <Icon size={16} />
            <span className="text-[10px] uppercase tracking-[0.2em]">{label}</span>
        </button>
    );

    return (
        <div className="flex flex-col h-full bg-slate-50 overflow-hidden rounded-[2.5rem] border border-slate-200 shadow-xl animate-fade-up relative">
            <header className="bg-white border-b border-slate-200 px-10 pt-8 shrink-0">
                <div className="flex items-center justify-between mb-8">
                    <div className="flex items-center gap-4">
                        <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white shadow-lg shadow-emerald-100">
                            <Layout size={20} />
                        </div>
                        <div>
                            <h2 className="text-xl font-black text-slate-900 tracking-tight">Node Configuration</h2>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Global Synapse Settings</p>
                        </div>
                    </div>
                </div>

                <nav className="flex items-center gap-2 -mb-px">
                    <TabItem id="ai" label="AI Providers" icon={Cpu} />
                    <TabItem id="network" label="Mesh Network" icon={Globe} />
                    <TabItem id="storage" label="Storage" icon={Database} />
                </nav>
            </header>

            <main className="flex-1 overflow-y-auto p-12 custom-scrollbar pb-32">
                <div className="max-w-4xl mx-auto">
                    {activeTab === 'ai' && (
                        <div className="space-y-12">
                            <section className="space-y-4">
                                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest">Smart AI Gateway</h3>
                                <p className="text-sm font-bold text-slate-500 leading-relaxed">
                                    Intelligent routing for local models and cloud providers. High-density context optimization is enabled.
                                </p>
                            </section>

                            <div className="grid grid-cols-3 gap-6">
                                {['ollama', 'bitnet', 'openrouter'].map((p) => (
                                    <button
                                        key={p}
                                        onClick={() => setConfig({ ...config, activeProvider: p })}
                                        className={`p-6 rounded-[2rem] border-2 transition-all text-left flex flex-col gap-4 relative group ${config.activeProvider === p
                                            ? 'border-emerald-600 bg-white shadow-xl shadow-emerald-100'
                                            : 'border-slate-100 bg-slate-50 hover:bg-white hover:border-slate-200'
                                            }`}
                                    >
                                        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shadow-sm ${config.activeProvider === p ? 'bg-emerald-600 text-white' : 'bg-white text-slate-400'
                                            }`}>
                                            {p === 'ollama' ? <Zap size={24} /> : p === 'bitnet' ? <Database size={24} /> : <Globe size={24} />}
                                        </div>
                                        <div>
                                            <p className="text-sm font-black text-slate-900 uppercase tracking-widest">{p === 'openrouter' ? 'OpenRouter API' : p}</p>
                                            <p className="text-[10px] font-bold text-slate-400 mt-1 uppercase tracking-tight">
                                                {p === 'ollama' ? 'Local Llama' : p === 'bitnet' ? 'Local Quantized' : 'Cloud Models'}
                                            </p>
                                        </div>
                                        {config.activeProvider === p && (
                                            <div className="absolute top-6 right-6 text-emerald-600 animate-in zoom-in">
                                                <CheckCircle2 size={24} />
                                            </div>
                                        )}
                                    </button>
                                ))}
                            </div>

                            <div className="space-y-8 animate-fade-up">
                                {config.activeProvider === 'ollama' && (
                                    <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-8">
                                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] italic-none">Ollama Configuration</h4>
                                        <div className="grid grid-cols-2 gap-8">
                                            <div className="space-y-3">
                                                <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-1">Endpoint URL</label>
                                                <input
                                                    type="text"
                                                    value={config.ollamaUrl}
                                                    onChange={(e) => setConfig({ ...config, ollamaUrl: e.target.value })}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 transition-all shadow-inner"
                                                />
                                            </div>
                                            <div className="space-y-3">
                                                <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-1">Model Name</label>
                                                <input
                                                    type="text"
                                                    value={config.ollamaModel}
                                                    onChange={(e) => setConfig({ ...config, ollamaModel: e.target.value })}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 transition-all shadow-inner"
                                                    placeholder="e.g. llama3"
                                                />
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleTestConnection('ollama')}
                                            className="w-full flex items-center justify-center gap-3 bg-slate-100 text-slate-700 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all border border-slate-200 mt-4"
                                        >
                                            {testStatus.ollama === 'testing' ? <Loader2 size={16} className="animate-spin" /> : <Zap size={16} />}
                                            {testStatus.ollama === 'success' ? 'Link Active' : testStatus.ollama === 'error' ? 'Retry Link' : 'Test Connection'}
                                        </button>
                                    </div>
                                )}

                                {config.activeProvider === 'bitnet' && (
                                    <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-8">
                                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] italic-none">BitNet Runtime</h4>
                                        <div className="grid grid-cols-2 gap-8">
                                            <div className="space-y-3">
                                                <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-1">Executable Path</label>
                                                <input
                                                    type="text"
                                                    value={config.bitNetPath}
                                                    onChange={(e) => setConfig({ ...config, bitNetPath: e.target.value })}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 transition-all shadow-inner"
                                                    placeholder="/path/to/bitnet/run"
                                                />
                                            </div>
                                            <div className="space-y-3">
                                                <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-1">Model Name</label>
                                                <input
                                                    type="text"
                                                    value={config.bitNetModel}
                                                    onChange={(e) => setConfig({ ...config, bitNetModel: e.target.value })}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 transition-all shadow-inner"
                                                    placeholder="e.g. bitnet-1.58b"
                                                />
                                            </div>
                                        </div>
                                        <button
                                            onClick={() => handleTestConnection('bitnet')}
                                            className="w-full flex items-center justify-center gap-3 bg-slate-100 text-slate-700 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all border border-slate-200 mt-4"
                                        >
                                            {testStatus.bitnet === 'testing' ? <Loader2 size={16} className="animate-spin" /> : <Database size={16} />}
                                            {testStatus.bitnet === 'success' ? 'Runtime Verified' : testStatus.bitnet === 'error' ? 'Validation Failed' : 'Test Runtime Check'}
                                        </button>
                                    </div>
                                )}

                                {config.activeProvider === 'openrouter' && (
                                    <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-8">
                                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] italic-none">OpenRouter Configuration</h4>
                                        <div className="space-y-6">
                                            <div className="space-y-3">
                                                <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-1">API Endpoint URL</label>
                                                <input
                                                    type="text"
                                                    value={config.openRouterUrl}
                                                    onChange={(e) => setConfig({ ...config, openRouterUrl: e.target.value })}
                                                    className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 transition-all shadow-inner"
                                                    placeholder="https://openrouter.ai/api/v1"
                                                />
                                            </div>

                                            {/* Keys Row */}
                                            <div className="grid grid-cols-2 gap-6">
                                                <div className="space-y-3">
                                                    <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-1 flex items-center gap-2"><Key size={12} className="text-emerald-500" /> Generator API Key</label>
                                                    <input
                                                        type="password"
                                                        value={config.openRouterKey}
                                                        onChange={(e) => setConfig({ ...config, openRouterKey: e.target.value })}
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 transition-all shadow-inner font-mono"
                                                        placeholder="sk-or-v1-..."
                                                    />
                                                </div>
                                                <div className="space-y-3">
                                                    <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-1 flex items-center gap-2"><Shield size={12} className="text-amber-500" /> Verifier API Key</label>
                                                    <input
                                                        type="password"
                                                        value={(config as any).openRouterVerifierKey || ''}
                                                        onChange={(e) => setConfig({ ...config, openRouterVerifierKey: e.target.value } as any)}
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 transition-all shadow-inner font-mono"
                                                        placeholder="sk-or-v1-... (optional, falls back to Generator Key)"
                                                    />
                                                </div>
                                            </div>

                                            {/* Models Row */}
                                            <div className="grid grid-cols-2 gap-6">
                                                <div className="space-y-3">
                                                    <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-1">Generator Model</label>
                                                    <input
                                                        type="text"
                                                        value={config.openRouterModel}
                                                        onChange={(e) => setConfig({ ...config, openRouterModel: e.target.value })}
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 transition-all shadow-inner"
                                                        placeholder="meta-llama/llama-3.3-70b-instruct:free"
                                                    />
                                                    <p className="text-[10px] text-slate-400 font-bold pl-2">Used for Step 1: Task generation</p>
                                                </div>
                                                <div className="space-y-3">
                                                    <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-1">Verifier Model</label>
                                                    <input
                                                        type="text"
                                                        value={(config as any).openRouterVerifierModel || ''}
                                                        onChange={(e) => setConfig({ ...config, openRouterVerifierModel: e.target.value } as any)}
                                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 transition-all shadow-inner"
                                                        placeholder="nvidia/nemotron-3-super-120b-a12b:free"
                                                    />
                                                    <p className="text-[10px] text-slate-400 font-bold pl-2">Used for Step 2: JSON verification & correction</p>
                                                </div>
                                            </div>

                                            <button
                                                onClick={() => handleTestConnection('openrouter')}
                                                className="w-full flex items-center justify-center gap-3 bg-slate-100 text-slate-700 px-6 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-200 transition-all border border-slate-200"
                                            >
                                                {testStatus.openrouter === 'testing' ? <Loader2 size={16} className="animate-spin" /> : <Globe size={16} />}
                                                {testStatus.openrouter === 'success' ? 'Keys Verified' : testStatus.openrouter === 'error' ? 'Validation Failed' : 'Verify Connection'}
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-8">
                                    <div className="flex justify-between items-center px-1">
                                        <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest italic-none">Smart Context Threshold</h4>
                                        <span className="text-emerald-700 font-black text-sm">{config.contextLimit} TKN</span>
                                    </div>
                                    <div className="space-y-6">
                                        <input
                                            type="range"
                                            min="512"
                                            max="32768"
                                            step="512"
                                            value={config.contextLimit}
                                            onChange={(e) => setConfig({ ...config, contextLimit: parseInt(e.target.value) })}
                                            className="w-full h-2 bg-slate-100 rounded-lg appearance-none cursor-pointer accent-emerald-600"
                                        />
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'network' && (
                        <div className="space-y-12 animate-fade-up">
                            <section className="space-y-4">
                                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2"><Server size={18} /> Mesh Network Configuration</h3>
                                <p className="text-sm font-bold text-slate-500 leading-relaxed">
                                    Configure how this node interacts with other peers in the local network context.
                                </p>
                            </section>
                            <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-8">
                                <div className="grid grid-cols-2 gap-8">
                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-1">Listening Port</label>
                                        <input
                                            type="number"
                                            value={config.networkPort}
                                            onChange={(e) => setConfig({ ...config, networkPort: parseInt(e.target.value) || 8080 })}
                                            className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 transition-all shadow-inner"
                                        />
                                    </div>
                                    <div className="space-y-3 flex flex-col justify-center pt-5">
                                        <label className="flex items-center gap-3 cursor-pointer">
                                            <div className="relative">
                                                <input
                                                    type="checkbox"
                                                    className="sr-only"
                                                    checked={config.autoDiscovery}
                                                    onChange={(e) => setConfig({ ...config, autoDiscovery: e.target.checked })}
                                                />
                                                <div className={`block w-14 h-8 rounded-full transition-colors ${config.autoDiscovery ? 'bg-emerald-500' : 'bg-slate-200'}`}></div>
                                                <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${config.autoDiscovery ? 'transform translate-x-6' : ''}`}></div>
                                            </div>
                                            <div className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Enable Auto Discovery (mDNS)</div>
                                        </label>
                                        <p className="text-[10px] text-slate-400 mt-2 font-bold pl-2">Automatically advertise and discover peers in the subnet.</p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}

                    {activeTab === 'storage' && (
                        <div className="space-y-12 animate-fade-up">
                            <section className="space-y-4">
                                <h3 className="text-sm font-black text-slate-900 uppercase tracking-widest flex items-center gap-2"><HardDrive size={18} /> Storage & Data Policy</h3>
                                <p className="text-sm font-bold text-slate-500 leading-relaxed">
                                    Manage where synced projects and persistent node logs are stored locally.
                                </p>
                            </section>
                            <div className="bg-white p-10 rounded-[2.5rem] border border-slate-200 shadow-sm space-y-8">
                                <div className="space-y-3">
                                    <label className="text-[10px] font-black text-slate-900 uppercase tracking-widest px-1">Storage Path</label>
                                    <input
                                        type="text"
                                        value={config.storagePath}
                                        onChange={(e) => setConfig({ ...config, storagePath: e.target.value })}
                                        className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-6 py-4 text-sm font-bold text-slate-900 focus:outline-none focus:border-emerald-500 transition-all shadow-inner"
                                    />
                                    <p className="text-[10px] text-slate-400 mt-2 font-bold pl-2">Absolute or relative path to persist synapse context.</p>
                                </div>
                                <div className="space-y-3 pt-4">
                                    <label className="flex items-center gap-3 cursor-pointer">
                                        <div className="relative">
                                            <input
                                                type="checkbox"
                                                className="sr-only"
                                                checked={config.autoCleanup}
                                                onChange={(e) => setConfig({ ...config, autoCleanup: e.target.checked })}
                                            />
                                            <div className={`block w-14 h-8 rounded-full transition-colors ${config.autoCleanup ? 'bg-emerald-500' : 'bg-slate-200'}`}></div>
                                            <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${config.autoCleanup ? 'transform translate-x-6' : ''}`}></div>
                                        </div>
                                        <div className="text-[10px] font-black text-slate-900 uppercase tracking-widest">Enable Auto-Cleanup</div>
                                    </label>
                                    <p className="text-[10px] text-slate-400 mt-2 font-bold pl-2">Automatically prune cached data older than 30 days to free up space.</p>
                                </div>
                            </div>
                        </div>
                    )}


                </div>
            </main>

            <div className="absolute bottom-10 inset-x-0 flex justify-center pointer-events-none">
                <button
                    onClick={handleSave}
                    disabled={isSaving}
                    className={`pointer-events-auto px-12 py-5 rounded-[2rem] flex items-center gap-4 transition-all shadow-2xl active:scale-95 ${isSaving
                        ? 'bg-slate-200 text-slate-400'
                        : 'bg-emerald-600 text-white hover:bg-emerald-700 shadow-emerald-200'
                        }`}
                >
                    {isSaving ? <Loader2 size={24} className="animate-spin" /> : <Save size={24} />}
                    <span className="text-xs font-black uppercase tracking-[0.2em]">{isSaving ? 'Synchronizing...' : 'Save Configuration'}</span>
                </button>
            </div>

            <div className={`fixed bottom-12 left-1/2 -translate-x-1/2 bg-slate-900 text-white px-8 py-4 rounded-full shadow-2xl flex items-center gap-4 transition-all duration-500 z-50 ${showToast ? 'translate-y-0 opacity-100' : 'translate-y-20 opacity-0 pointer-events-none'
                }`}>
                <CheckCircle2 size={20} className="text-emerald-500" />
                <span className="text-xs font-black uppercase tracking-widest">Settings Synchronized</span>
            </div>
        </div>
    );
}
