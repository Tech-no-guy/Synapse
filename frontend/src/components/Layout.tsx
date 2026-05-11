import { useEffect, useState } from 'react';
import { Outlet } from 'react-router-dom';
import Sidebar from './Sidebar';
import Toast from './Toast';
import { EventsOn } from '../../wailsjs/runtime/runtime';

export default function Layout() {
    const [notifications, setNotifications] = useState<any[]>([]);

    useEffect(() => {
        const unregisterNotify = EventsOn('show-notification', (data: any) => {
            const id = Date.now();
            setNotifications(prev => [...prev, { id, title: data.title, message: data.message, type: 'info' }]);
        });

        const unregisterSync = EventsOn('sync-event', (data: any) => {
            if (data.type === 'chat') return;
            const id = Date.now();
            setNotifications(prev => [...prev, {
                id,
                title: `Mesh Sync: ${data.type.toUpperCase()}`,
                message: `${data.sender} updated ${data.project || 'the system'}`,
                type: 'success'
            }]);
        });

        return () => {
            unregisterNotify();
            unregisterSync();
        };
    }, []);

    const removeNotification = (id: number) => {
        setNotifications(prev => prev.filter(n => n.id !== id));
    };

    return (
        <div className="flex min-h-screen bg-slate-50 font-sans selection:bg-emerald-100">
            {/* Professional Sidebar Navigation */}
            <Sidebar />

            {/* Main Content Scrollable Area */}
            <main className="flex-1 flex flex-col overflow-hidden relative">
                <div className="flex-1 overflow-y-auto w-full max-w-[1600px] mx-auto">
                    <div className="p-8 lg:p-12">
                        <Outlet />
                    </div>
                </div>

                {/* Toast Notification Container */}
                <div className="fixed bottom-0 right-0 p-6 flex flex-col gap-3 pointer-events-none z-[9999]">
                    {notifications.map(n => (
                        <div key={n.id} className="pointer-events-auto">
                            <Toast
                                title={n.title}
                                message={n.message}
                                type={n.type}
                                onClose={() => removeNotification(n.id)}
                            />
                        </div>
                    ))}
                </div>
            </main>
        </div>
    );
}
