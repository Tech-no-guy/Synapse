import { useState, useEffect } from 'react';

import { GetAvailableNodes } from '../../wailsjs/go/main/App';

export default function Network() {
    const [isScanning, setIsScanning] = useState(false);
    const [peers, setPeers] = useState<any[]>([]);

    const handleScan = async () => {
        setIsScanning(true);
        try {
            const nodes = await GetAvailableNodes();
            setPeers(nodes || []);
        } catch (err) {
            console.error(err);
        } finally {
            // Artificial delay for UX feel
            setTimeout(() => setIsScanning(false), 800);
        }
    };

    useEffect(() => {
        handleScan();
        const interval = setInterval(handleScan, 5000);
        return () => clearInterval(interval);
    }, []);

    return (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-500">
            <header className="flex flex-col md:flex-row md:items-end justify-between gap-6">
                <div className="space-y-1">
                    <p className="text-xs font-black text-emerald-600 uppercase tracking-[0.2em]">P2P Mesh Network</p>
                    <h1 className="text-4xl font-black text-slate-900 tracking-tight">Peer Discovery</h1>
                </div>
                <button
                    onClick={handleScan}
                    disabled={isScanning}
                    className={`px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest transition-all shadow-lg flex items-center gap-2 ${isScanning ? 'bg-slate-100 text-slate-400 cursor-not-allowed' : 'bg-slate-900 text-white hover:bg-black shadow-slate-200'
                        }`}
                >
                    {isScanning ? (
                        <>
                            <div className="w-4 h-4 border-2 border-slate-300 border-t-slate-600 rounded-full animate-spin"></div>
                            Scanning Mesh...
                        </>
                    ) : (
                        <>
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                            </svg>
                            Refresh Mesh
                        </>
                    )}
                </button>
            </header>

            <div className="grid lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 space-y-6">
                    <div className="bg-white rounded-[2.5rem] border border-slate-200 shadow-sm overflow-hidden">
                        <table className="w-full text-left">
                            <thead>
                                <tr className="bg-slate-50/50 border-b border-slate-100">
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Node Name</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Role</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">IP Address</th>
                                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Status</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-50">
                                {peers.length > 0 ? peers.map((peer) => (
                                    <tr key={peer.id} className="hover:bg-slate-50 transition-colors group">
                                        <td className="px-8 py-6">
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-xs group-hover:bg-emerald-100 group-hover:text-emerald-700 transition-colors">🖥️</div>
                                                <span className="text-sm font-bold text-slate-900">{peer.displayName}</span>
                                            </div>
                                        </td>
                                        <td className="px-8 py-6 text-sm font-medium text-slate-500">{peer.role}</td>
                                        <td className="px-8 py-6 text-xs font-bold text-slate-400">{peer.ipAddress}</td>
                                        <td className="px-8 py-6 text-right">
                                            <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tight bg-emerald-50 text-emerald-600`}>
                                                <div className={`w-1 h-1 rounded-full bg-emerald-500 animate-pulse`}></div>
                                                Active
                                            </span>
                                        </td>
                                    </tr>
                                )) : (
                                    <tr>
                                        <td colSpan={4} className="px-8 py-20 text-center">
                                            <div className="flex flex-col items-center gap-3 opacity-30">
                                                <span className="text-4xl">📡</span>
                                                <p className="text-sm font-bold text-slate-500">No peers discovered yet.</p>
                                            </div>
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>

                <div className="space-y-6">
                    <div className="bg-emerald-600 p-8 rounded-[2.5rem] text-white shadow-xl shadow-emerald-100 relative overflow-hidden group">
                        <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-bl-full -mr-10 -mt-10"></div>
                        <div className="relative z-10 space-y-6">
                            <div className="space-y-2">
                                <h3 className="text-lg font-black tracking-tight">Identity Broadcast</h3>
                                <p className="text-xs text-emerald-100 font-medium leading-relaxed">
                                    Your node is currently broadcasting its identity securely to the local network. Others can see you as a collaborator.
                                </p>
                            </div>
                            <div className="flex items-center gap-4">
                                <div className="flex-1 h-1.5 bg-emerald-700 rounded-full overflow-hidden">
                                    <div className="h-full bg-white w-1/2 animate-pulse"></div>
                                </div>
                                <span className="text-[10px] font-black border border-white/20 px-2 py-1 rounded">UDP PORT 9999</span>
                            </div>
                            <button className="w-full bg-white text-emerald-700 py-3 rounded-xl font-black text-xs uppercase tracking-widest hover:bg-emerald-50 transition-all shadow-lg">
                                Stop Broadcasting
                            </button>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
