import { useState, useCallback, useEffect } from 'react';
import ApplicationsPage from './components/ApplicationsPage';
import InfoPage from './components/InfoPage';
import TeamPage from './components/TeamPage';
import BroadcastPage from './components/BroadcastPage';
import { checkAuth, getApplications } from './api';

type Tab = 'applications' | 'info' | 'team' | 'broadcast';

interface TelegramWebApp {
  ready: () => void;
  expand: () => void;
  setHeaderColor: (color: string) => void;
  setBackgroundColor: (color: string) => void;
}

export function App() {
  const [activeTab, setActiveTab] = useState<Tab>('applications');
  const [updateKey, setUpdateKey] = useState(0);
  const [authorized, setAuthorized] = useState<boolean | null>(null);
  const [pendingCount, setPendingCount] = useState(0);
  const [connectionError, setConnectionError] = useState(false);

  const fetchPending = useCallback(async () => {
    try {
      const apps = await getApplications();
      setPendingCount(apps.filter(a => a.status === 'pending').length);
      setConnectionError(false);
    } catch {
      setConnectionError(true);
    }
  }, []);

  const triggerUpdate = useCallback(() => {
    setUpdateKey(k => k + 1);
    fetchPending();
  }, [fetchPending]);

  useEffect(() => {
    const init = async () => {
      try {
        const tg = (window as unknown as Record<string, unknown>).Telegram as { WebApp?: TelegramWebApp } | undefined;
        if (tg?.WebApp) {
          tg.WebApp.ready();
          tg.WebApp.expand();
          tg.WebApp.setHeaderColor('#06060b');
          tg.WebApp.setBackgroundColor('#06060b');
        }
      } catch { /* ignore */ }

      const isAuth = await checkAuth();
      setAuthorized(isAuth);
      if (isAuth) fetchPending();
    };
    init();

    const interval = setInterval(fetchPending, 5000);
    return () => clearInterval(interval);
  }, [fetchPending]);

  // Loading
  if (authorized === null) {
    return (
      <div className="min-h-screen bg-[#06060b] flex items-center justify-center bg-grid">
        <div className="flex flex-col items-center gap-5">
          <div className="w-20 h-20 rounded-3xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-2xl shadow-violet-500/30 status-dot">
            <span className="text-3xl">🎮</span>
          </div>
          <div className="w-10 h-10 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
          <p className="text-gray-500 text-sm font-medium">Подключение...</p>
        </div>
      </div>
    );
  }

  // Access Denied
  if (!authorized) {
    return (
      <div className="min-h-screen bg-[#06060b] flex items-center justify-center bg-grid p-6">
        <div className="text-center max-w-sm">
          <div className="w-24 h-24 rounded-3xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-6">
            <span className="text-4xl">🔒</span>
          </div>
          <h1 className="text-2xl font-bold text-white mb-3">Нет доступа</h1>
          <p className="text-gray-500 text-sm leading-relaxed mb-4">
            Эта панель доступна только администраторам LunacyMedia.
          </p>
          {connectionError && (
            <div className="bg-amber-500/10 border border-amber-500/20 rounded-2xl p-4 mt-4">
              <p className="text-amber-400 text-xs font-semibold mb-1.5">⚠️ Нет соединения с ботом</p>
              <p className="text-amber-300/60 text-[11px]">Убедитесь, что бот запущен (node bot.js)</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'applications' as Tab, label: 'Заявки', emoji: '📋', badge: pendingCount },
    { id: 'team' as Tab, label: 'Команда', emoji: '👥', badge: 0 },
    { id: 'broadcast' as Tab, label: 'Рассылка', emoji: '📢', badge: 0 },
    { id: 'info' as Tab, label: 'Статы', emoji: '📊', badge: 0 },
  ];

  return (
    <div className="min-h-screen bg-[#06060b] text-white bg-grid">
      {/* Header */}
      <div className="sticky top-0 z-50 backdrop-blur-2xl bg-[#06060b]/80 border-b border-white/[0.04]">
        <div className="px-4 py-3.5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-violet-500/30 status-dot">
              <span className="text-lg">🎮</span>
            </div>
            <div>
              <h1 className="text-sm font-bold leading-tight text-gradient">LunacyMedia</h1>
              <p className="text-[10px] text-gray-500 mt-0.5">Панель администратора</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {connectionError ? (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-red-500/10 border border-red-500/20">
                <div className="w-1.5 h-1.5 rounded-full bg-red-400" />
                <span className="text-red-400 text-[10px] font-semibold">Оффлайн</span>
              </div>
            ) : (
              <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                <span className="text-emerald-400 text-[10px] font-semibold">Онлайн</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div key={updateKey}>
        {activeTab === 'applications' && <ApplicationsPage onUpdate={triggerUpdate} />}
        {activeTab === 'info' && <InfoPage />}
        {activeTab === 'team' && <TeamPage onUpdate={triggerUpdate} />}
        {activeTab === 'broadcast' && <BroadcastPage />}
      </div>

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 z-50">
        <div className="bg-[#06060b]/90 backdrop-blur-2xl border-t border-white/[0.04]">
          <div className="flex justify-around py-2 px-2">
            {tabs.map(tab => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex flex-col items-center gap-0.5 py-1.5 px-3 rounded-2xl transition-all duration-300 relative ${
                    isActive ? 'text-white' : 'text-gray-600'
                  }`}
                >
                  {isActive && (
                    <div className="absolute -top-[1px] left-1/2 -translate-x-1/2 w-8 h-[2px] rounded-full bg-gradient-to-r from-violet-400 to-fuchsia-400" />
                  )}
                  <div className="relative">
                    <span className={`text-base block transition-all duration-300 ${isActive ? 'scale-110' : 'scale-100'}`}>
                      {tab.emoji}
                    </span>
                    {tab.badge > 0 && (
                      <span className="absolute -top-1.5 -right-3 min-w-[16px] h-4 px-1 rounded-full bg-gradient-to-r from-red-500 to-rose-500 text-[9px] font-bold flex items-center justify-center text-white shadow-lg shadow-red-500/30">
                        {tab.badge}
                      </span>
                    )}
                  </div>
                  <span className={`text-[10px] font-medium transition-all duration-300 ${isActive ? 'text-white' : 'text-gray-600'}`}>
                    {tab.label}
                  </span>
                </button>
              );
            })}
          </div>
          <div className="h-[env(safe-area-inset-bottom)]" />
        </div>
      </div>
    </div>
  );
}

export default App;
