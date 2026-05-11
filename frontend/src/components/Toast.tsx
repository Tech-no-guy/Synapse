import React, { useEffect, useState } from 'react';

export interface ToastProps {
    title: string;
    message: string;
    type?: 'info' | 'success' | 'warning' | 'error';
    onClose: () => void;
}

export default function Toast({ title, message, type = 'info', onClose }: ToastProps) {
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => {
            setVisible(false);
            setTimeout(onClose, 800);
        }, 5000);
        return () => clearTimeout(timer);
    }, [onClose]);

    const bgColors = {
        info: 'bg-blue-50 border-blue-200',
        success: 'bg-emerald-50 border-emerald-200',
        warning: 'bg-amber-50 border-amber-200',
        error: 'bg-rose-50 border-rose-200',
    };

    const textColors = {
        info: 'text-blue-800',
        success: 'text-emerald-800',
        warning: 'text-amber-800',
        error: 'text-rose-800',
    };

    return (
        <div className={`transition-all duration-500 ease-out transform ${visible ? 'translate-y-0 opacity-100 scale-100' : 'translate-y-4 opacity-0 scale-95'}`}>
            <div className={`p-4 rounded-2xl border ${bgColors[type]} shadow-2xl max-w-[320px] backdrop-blur-xl bg-opacity-90`}>
                <div className="flex gap-3">
                    <div className={`mt-0.5 rounded-full p-1 ${textColors[type]} bg-white bg-opacity-50`}>
                        {type === 'success' && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg>}
                        {type === 'info' && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>}
                        {type === 'warning' && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>}
                        {type === 'error' && <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>}
                    </div>
                    <div className="flex-1">
                        <h4 className={`font-bold ${textColors[type]} text-sm tracking-tight`}>{title}</h4>
                        <p className="text-slate-600 text-xs mt-0.5 leading-relaxed font-medium">{message}</p>
                    </div>
                    <button onClick={() => setVisible(false)} className="text-slate-400 hover:text-slate-600 transition-colors">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
                    </button>
                </div>
            </div>
        </div>
    );
}
