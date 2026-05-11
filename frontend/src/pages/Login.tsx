import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { GetUserProfile, SaveUserProfile, ClearAllProjects } from '../../wailsjs/go/main/App';

export default function Login() {
    const navigate = useNavigate();

    // Expanded Profile State
    const [fullName, setFullName] = useState('');
    const [displayName, setDisplayName] = useState('');
    const [role, setRole] = useState('');
    const [workspaceName, setWorkspaceName] = useState('');
    const [alias, setAlias] = useState('');
    const [password, setPassword] = useState('');

    // Runtime State
    const [inputPassword, setInputPassword] = useState('');
    const [isReturningUser, setIsReturningUser] = useState<boolean | null>(null);
    const [wasReturningUser, setWasReturningUser] = useState<boolean>(false); // Track if they ever had a profile
    const [step, setStep] = useState(1); // For registration steps
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');
    const [showProjectPrompt, setShowProjectPrompt] = useState(false);

    useEffect(() => {
        const checkUser = async () => {
            try {
                const profile = await GetUserProfile();
                if (profile && (profile.fullName || profile.displayName)) {
                    setFullName(profile.fullName);
                    setDisplayName(profile.displayName);
                    setIsReturningUser(true);
                    setWasReturningUser(true);
                } else {
                    setIsReturningUser(false);
                }
            } catch (err) {
                console.error("Failed to get profile:", err);
                setIsReturningUser(false);
            } finally {
                setLoading(false);
            }
        };
        checkUser();
    }, []);

    const handleCreateIdentity = async (e: React.FormEvent) => {
        e.preventDefault();

        // If they were returning user and are now creating a NEW identity, ask about projects
        if (wasReturningUser) {
            setShowProjectPrompt(true);
            return;
        }

        proceedWithIdentityCreation(false); // Default: don't clear (since none exist theoretically)
    };

    const proceedWithIdentityCreation = async (clearProjects: boolean) => {
        try {
            if (clearProjects) {
                await ClearAllProjects();
            }
            await SaveUserProfile(fullName, displayName, role, workspaceName, alias || 'Standard Node', password);
            navigate('/home');
        } catch (err) {
            console.error("Failed to save profile:", err);
            setError('Failed to create identity. Is Go running?');
        }
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const profile = await GetUserProfile();
            if (profile.password === inputPassword) {
                navigate('/home');
            } else {
                setError('Incorrect node password');
            }
        } catch (err) {
            setError('Authentication error');
        }
    };

    const handleSwitchUser = async () => {
        try {
            await SaveUserProfile("", "", "", "", "", "");
            setFullName('');
            setDisplayName('');
            setIsReturningUser(false);
            setStep(1);
            setError('');
        } catch (err) {
            console.error("Failed to clear profile:", err);
        }
    };

    const getInitials = (n: string) => {
        return (n || '?').split(' ').map(i => i[0]).join('').toUpperCase().slice(0, 2);
    };

    if (loading) {
        return (
            <div className="min-h-screen bg-slate-50 flex items-center justify-center">
                <div className="flex flex-col items-center gap-4">
                    <div className="w-12 h-12 border-4 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
                    <div className="text-emerald-600 font-bold text-sm uppercase tracking-widest">Waking Synapse...</div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-slate-50 flex flex-col justify-center items-center p-8 font-sans relative overflow-hidden">
            {/* Background Glows */}
            <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-white z-0"></div>
            <div className="absolute -top-24 -left-24 w-96 h-96 bg-emerald-50 rounded-full blur-[100px] opacity-60"></div>
            <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-blue-50 rounded-full blur-[100px] opacity-60"></div>

            {/* Project Clear Modal */}
            {showProjectPrompt && (
                <div className="absolute inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white p-10 rounded-3xl shadow-2xl max-w-md w-full border border-slate-100 animate-in zoom-in-95 duration-200">
                        <div className="w-16 h-16 bg-amber-50 rounded-2xl flex items-center justify-center mb-6 border border-amber-100/50">
                            <svg className="w-8 h-8 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
                            </svg>
                        </div>
                        <h3 className="text-2xl font-black text-slate-900 mb-2 tracking-tight">Existing Projects Found</h3>
                        <p className="text-sm font-medium text-slate-500 mb-8 leading-relaxed">
                            You are creating a new identity, but there are projects from the previous node identity. Do you want to keep them or start fresh?
                        </p>
                        <div className="space-y-3">
                            <button
                                onClick={() => proceedWithIdentityCreation(false)}
                                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-4 rounded-2xl shadow-lg shadow-emerald-200 transition-all active:scale-[0.98] uppercase tracking-widest text-xs"
                            >
                                Keep Projects & Continue
                            </button>
                            <button
                                onClick={() => proceedWithIdentityCreation(true)}
                                className="w-full bg-slate-100 hover:bg-red-50 hover:text-red-600 text-slate-500 font-black py-4 rounded-2xl transition-all active:scale-[0.98] uppercase tracking-widest text-xs border border-transparent hover:border-red-100"
                            >
                                Delete Projects & Start Fresh
                            </button>
                            <button
                                onClick={() => setShowProjectPrompt(false)}
                                className="w-full bg-transparent text-slate-400 hover:text-slate-600 font-bold py-3 rounded-xl transition-colors text-xs"
                            >
                                Cancel
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <div className="w-full max-w-xl z-10">

                {isReturningUser ? (
                    /* Returning User View */
                    <div className="bg-white p-16 rounded-[3rem] shadow-[0_20px_60px_rgba(0,0,0,0.03)] border border-slate-100 text-center space-y-10 animate-fade-up">
                        <div className="flex justify-center">
                            <div className="w-28 h-28 bg-emerald-50 text-emerald-700 rounded-[2.5rem] flex items-center justify-center text-4xl font-[900] border-4 border-white shadow-2xl shadow-emerald-100 ring-4 ring-emerald-50 transition-transform hover:scale-110 duration-700 cursor-default">
                                {getInitials(displayName || fullName)}
                            </div>
                        </div>

                        <div className="space-y-3">
                            <h1 className="text-4xl font-[900] text-slate-900 tracking-tight leading-none">Identity Confirmed.</h1>
                            <p className="text-slate-400 font-medium tracking-tight">Unlock node <span className="text-emerald-600 font-bold">{alias || 'Synapse-X'}</span> to proceed.</p>
                        </div>

                        <form onSubmit={handleLogin} className="space-y-8 text-left max-w-xs mx-auto">
                            <div className="space-y-3">
                                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-4">Node Master Key</label>
                                <input
                                    type="password"
                                    placeholder="••••••••"
                                    className="w-full px-8 py-6 rounded-3xl border border-slate-100 bg-slate-50/50 focus:outline-none focus:border-emerald-500 focus:ring-8 focus:ring-emerald-500/5 transition-all font-mono text-center text-lg tracking-widest"
                                    value={inputPassword}
                                    onChange={(e) => setInputPassword(e.target.value)}
                                    required
                                    autoFocus
                                />
                            </div>

                            {error && <p className="text-red-500 text-[10px] font-black uppercase tracking-widest text-center animate-pulse">{error}</p>}

                            <button
                                type="submit"
                                className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-black py-6 rounded-3xl shadow-2xl shadow-emerald-200 transition-all active:scale-95 uppercase tracking-[0.2em] text-xs"
                            >
                                Unlock Workspace
                            </button>
                        </form>

                        <button
                            onClick={handleSwitchUser}
                            className="text-slate-300 hover:text-red-400 text-[10px] font-black tracking-[0.2em] uppercase transition-colors"
                        >
                            Reset Node Identity
                        </button>
                    </div>
                ) : (
                    /* Multi-Step Registration View */
                    <div className="bg-white p-16 rounded-[3rem] shadow-[0_20px_60px_rgba(0,0,0,0.03)] border border-slate-100 animate-fade-up">
                        <div className="mb-12 flex justify-between items-start">
                            <div className="space-y-2">
                                <h1 className="text-4xl font-[900] text-slate-900 tracking-tight leading-none">
                                    {step === 1 ? 'Designation.' : 'Security Key.'}
                                </h1>
                                <p className="text-slate-400 font-medium tracking-tight">
                                    {step === 1 ? 'Configure your node identification.' : 'Finalize your decryption master key.'}
                                </p>
                            </div>
                            <div className="text-[10px] font-[900] text-emerald-600 bg-emerald-50 px-4 py-2 rounded-full uppercase tracking-widest border border-emerald-100">
                                Phase {step} of 2
                            </div>
                        </div>

                        <form onSubmit={step === 1 ? (e) => { e.preventDefault(); setStep(2); } : handleCreateIdentity} className="space-y-6">
                            {step === 1 ? (
                                <div className="space-y-8 animate-fade-up">
                                    <div className="grid md:grid-cols-2 gap-8">
                                        <div className="space-y-3">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-4">Full Name</label>
                                            <input
                                                type="text"
                                                placeholder="Johnathan Doe"
                                                className="w-full px-8 py-5 rounded-3xl border border-slate-100 bg-slate-50/50 focus:outline-none focus:border-emerald-500 focus:ring-8 focus:ring-emerald-500/5 transition-all text-sm font-bold"
                                                value={fullName}
                                                onChange={(e) => setFullName(e.target.value)}
                                                required
                                            />
                                        </div>
                                        <div className="space-y-3">
                                            <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-4">Mesh Alias</label>
                                            <input
                                                type="text"
                                                placeholder="jdoe_prime"
                                                className="w-full px-8 py-5 rounded-3xl border border-slate-100 bg-slate-50/50 focus:outline-none focus:border-emerald-500 focus:ring-8 focus:ring-emerald-500/5 transition-all text-sm font-bold"
                                                value={displayName}
                                                onChange={(e) => setDisplayName(e.target.value)}
                                                required
                                            />
                                        </div>
                                    </div>

                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-4">Professional Designation</label>
                                        <input
                                            type="text"
                                            placeholder="Lead Systems Engineer"
                                            className="w-full px-8 py-5 rounded-3xl border border-slate-100 bg-slate-50/50 focus:outline-none focus:border-emerald-500 focus:ring-8 focus:ring-emerald-500/5 transition-all text-sm font-bold"
                                            value={role}
                                            onChange={(e) => setRole(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="space-y-3">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.3em] ml-4">Primary Workspace Hub</label>
                                        <input
                                            type="text"
                                            placeholder="Nexus Core Lab"
                                            className="w-full px-8 py-5 rounded-3xl border border-slate-100 bg-slate-50/50 focus:outline-none focus:border-emerald-500 focus:ring-8 focus:ring-emerald-500/5 transition-all text-sm font-bold"
                                            value={workspaceName}
                                            onChange={(e) => setWorkspaceName(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <button
                                        type="submit"
                                        className="w-full bg-slate-900 hover:bg-black text-white font-black py-6 rounded-3xl shadow-[0_20px_40px_rgba(0,0,0,0.1)] transition-all active:scale-95 uppercase tracking-[0.2em] text-xs"
                                    >
                                        Continue to Security
                                    </button>
                                </div>
                            ) : (
                                <div className="space-y-6 animate-in fade-in slide-in-from-right-4 duration-300">
                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2 italic-none">Device Alias</label>
                                        <input
                                            type="text"
                                            placeholder="e.g. Orion-15 (MacBook Pro)"
                                            className="w-full px-6 py-4 rounded-2xl border border-slate-200 bg-slate-50/50 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all"
                                            value={alias}
                                            onChange={(e) => setAlias(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-2 italic-none">Master Node Password</label>
                                        <input
                                            type="password"
                                            placeholder="Create a strong key"
                                            className="w-full px-6 py-4 rounded-2xl border border-slate-200 bg-slate-50/50 focus:outline-none focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all font-mono"
                                            value={password}
                                            onChange={(e) => setPassword(e.target.value)}
                                            required
                                        />
                                        <p className="text-[10px] text-slate-400 font-bold ml-2">This password encrypts your local index. Keep it safe.</p>
                                    </div>

                                    {error && <p className="text-red-500 text-xs font-bold text-center">{error}</p>}

                                    <div className="flex gap-4">
                                        <button
                                            type="button"
                                            onClick={() => setStep(1)}
                                            className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-600 font-black py-5 rounded-2xl transition-all active:scale-[0.98] uppercase tracking-widest text-xs"
                                        >
                                            Back
                                        </button>
                                        <button
                                            type="submit"
                                            className="flex-[2] bg-emerald-600 hover:bg-emerald-700 text-white font-black py-5 rounded-2xl shadow-xl shadow-emerald-200 transition-all active:scale-[0.98] uppercase tracking-widest text-xs"
                                        >
                                            Confirm Node Initialization
                                        </button>
                                    </div>
                                </div>
                            )}
                        </form>
                    </div>
                )}

                <div className="mt-12 flex justify-center items-center gap-12 text-[10px] font-black text-slate-300 uppercase tracking-[0.3em]">
                    <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full shadow-lg shadow-emerald-500/50"></div>
                        De-Centralized Node
                    </div>
                    <div className="flex items-center gap-2">
                        <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full shadow-lg shadow-emerald-500/50"></div>
                        Encrypted Storage
                    </div>
                </div>
            </div>
        </div>
    );
}
