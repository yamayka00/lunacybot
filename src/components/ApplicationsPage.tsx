import { useState, useEffect } from 'react';
import { Application, JoinApplication, PayoutApplication } from '../types';
import { getApplications, approveApplication, rejectApplication } from '../api';

type FilterType = 'all' | 'join' | 'payout';
type FilterPlatform = 'all' | 'youtube' | 'tiktok';

export default function ApplicationsPage({ onUpdate }: { onUpdate: () => void }) {
  const [apps, setApps] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterType, setFilterType] = useState<FilterType>('all');
  const [filterPlatform, setFilterPlatform] = useState<FilterPlatform>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [processing, setProcessing] = useState<string | null>(null);

  const fetchApps = async () => {
    try {
      const data = await getApplications();
      setApps(data);
    } catch {
      // offline
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApps();
    const interval = setInterval(fetchApps, 5000);
    return () => clearInterval(interval);
  }, []);

  const pending = apps.filter(a => a.status === 'pending');
  const history = apps.filter(a => a.status !== 'pending');

  const filtered = pending.filter(a => {
    if (filterType !== 'all' && a.type !== filterType) return false;
    if (filterPlatform !== 'all' && a.platform !== filterPlatform) return false;
    return true;
  });

  const handleApprove = async (app: Application) => {
    setProcessing(app.id);
    try {
      await approveApplication(app.id, app.type);
      await fetchApps();
      onUpdate();
    } catch { /* ignore */ }
    setProcessing(null);
  };

  const handleReject = async (app: Application) => {
    setProcessing(app.id);
    try {
      await rejectApplication(app.id, app.type);
      await fetchApps();
      onUpdate();
    } catch { /* ignore */ }
    setProcessing(null);
  };

  const formatDate = (d: string) => {
    try {
      return new Date(d).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    } catch { return d; }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="flex flex-col items-center gap-3">
          <div className="w-12 h-12 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
          <p className="text-gray-500 text-sm">Загрузка заявок...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 pb-28 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center shadow-lg shadow-violet-500/25">
            <span className="text-2xl">📋</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Заявки</h1>
            <p className="text-xs text-gray-500 mt-0.5">
              {pending.length > 0 ? `${pending.length} ожидают решения` : 'Все обработаны ✓'}
            </p>
          </div>
        </div>
        {pending.length > 0 && (
          <div className="px-3.5 py-1.5 rounded-2xl bg-gradient-to-r from-violet-500/15 to-fuchsia-500/15 border border-violet-500/20">
            <span className="text-violet-300 text-sm font-bold">{pending.length}</span>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-3 overflow-x-auto pb-1 scrollbar-hide">
        {([
          { id: 'all' as FilterType, label: 'Все', emoji: '📑' },
          { id: 'join' as FilterType, label: 'Вступление', emoji: '📝' },
          { id: 'payout' as FilterType, label: 'Выплаты', emoji: '💸' },
        ]).map(f => (
          <button
            key={f.id}
            onClick={() => setFilterType(f.id)}
            className={`px-4 py-2.5 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all duration-300 flex items-center gap-1.5 ${
              filterType === f.id
                ? 'bg-violet-500/20 text-violet-300 border border-violet-500/30 shadow-lg shadow-violet-500/10'
                : 'bg-white/[0.03] text-gray-500 border border-white/[0.05] hover:bg-white/[0.06]'
            }`}
          >
            <span>{f.emoji}</span> {f.label}
          </button>
        ))}
      </div>

      <div className="flex gap-2 mb-6 overflow-x-auto pb-1 scrollbar-hide">
        {([
          { id: 'all' as FilterPlatform, label: 'Все платформы' },
          { id: 'youtube' as FilterPlatform, label: 'YouTube', emoji: '🎬' },
          { id: 'tiktok' as FilterPlatform, label: 'TikTok', emoji: '🎵' },
        ]).map(f => (
          <button
            key={f.id}
            onClick={() => setFilterPlatform(f.id)}
            className={`px-4 py-2.5 rounded-2xl text-xs font-semibold whitespace-nowrap transition-all duration-300 flex items-center gap-1.5 ${
              filterPlatform === f.id
                ? f.id === 'youtube'
                  ? 'bg-red-500/20 text-red-300 border border-red-500/30'
                  : f.id === 'tiktok'
                    ? 'bg-pink-500/20 text-pink-300 border border-pink-500/30'
                    : 'bg-violet-500/20 text-violet-300 border border-violet-500/30'
                : 'bg-white/[0.03] text-gray-500 border border-white/[0.05] hover:bg-white/[0.06]'
            }`}
          >
            {'emoji' in f && f.emoji && <span>{f.emoji}</span>} {f.label}
          </button>
        ))}
      </div>

      {/* Applications */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 animate-fade-in">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-white/[0.03] to-white/[0.01] border border-white/[0.06] flex items-center justify-center mx-auto mb-5">
            <span className="text-4xl opacity-40">📭</span>
          </div>
          <p className="text-gray-400 text-sm font-medium">Нет заявок</p>
          <p className="text-gray-600 text-xs mt-1.5">Новые заявки появятся автоматически</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((app, i) => {
            const isExpanded = expandedId === app.id;
            const isJoin = app.type === 'join';
            const isProc = processing === app.id;

            return (
              <div
                key={app.id}
                className="card-glass rounded-2xl overflow-hidden animate-slide-up"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div
                  className="p-4 flex items-center justify-between cursor-pointer active:bg-white/[0.02] transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : app.id)}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                      isJoin
                        ? 'bg-gradient-to-br from-emerald-500/20 to-green-600/10 border border-emerald-500/20'
                        : 'bg-gradient-to-br from-amber-500/20 to-yellow-600/10 border border-amber-500/20'
                    }`}>
                      <span className="text-xl">{isJoin ? '📝' : '💰'}</span>
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">{app.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[11px] text-gray-500">{app.username}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-lg font-semibold ${
                          app.platform === 'youtube'
                            ? 'bg-red-500/15 text-red-400'
                            : 'bg-pink-500/15 text-pink-400'
                        }`}>
                          {app.platform === 'youtube' ? '▶ YT' : '♪ TT'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {!isJoin && (
                      <span className="text-amber-400 font-bold text-sm bg-amber-500/10 px-2.5 py-1 rounded-xl">
                        {(app as PayoutApplication).amount}₽
                      </span>
                    )}
                    <div className={`w-7 h-7 rounded-xl bg-white/[0.05] flex items-center justify-center transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
                      <span className="text-gray-500 text-[10px]">▼</span>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 animate-fade-in">
                    <div className="border-t border-white/[0.05] pt-4">
                      <div className="flex items-center gap-1.5 mb-3">
                        <span className="text-[11px] text-gray-600">🕐 {formatDate(app.createdAt)}</span>
                      </div>

                      {isJoin ? (
                        <div className="space-y-2.5">
                          <InfoRow label="🔗 Профиль" value={(app as JoinApplication).profileLink} isLink />
                          <InfoRow label="👥 Подписчики" value={(app as JoinApplication).subscribers.toLocaleString()} />
                          <InfoRow label="👁 Ср. просмотры" value={(app as JoinApplication).avgViews.toLocaleString()} />
                          <InfoRow label="🆔 Telegram ID" value={app.telegramId.toString()} />
                          <div className="mt-3">
                            <p className="text-[11px] text-gray-500 mb-1.5">💬 Почему хочет к нам:</p>
                            <div className="bg-white/[0.03] border border-white/[0.06] rounded-xl p-3">
                              <p className="text-gray-300 text-sm leading-relaxed">{(app as JoinApplication).reason}</p>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-2.5">
                          <InfoRow label="👁 Просмотры" value={(app as PayoutApplication).views.toLocaleString()} />
                          <InfoRow label="💰 Сумма" value={`${(app as PayoutApplication).amount}₽`} highlight />
                          <InfoRow label="💳 Реквизиты" value={(app as PayoutApplication).requisites} />
                          <InfoRow label="🔗 Видео" value={(app as PayoutApplication).videoLink} isLink />
                          <InfoRow label="🆔 Telegram ID" value={app.telegramId.toString()} />
                        </div>
                      )}

                      <div className="flex gap-2.5 mt-5">
                        <button
                          onClick={(e) => { e.stopPropagation(); handleApprove(app); }}
                          disabled={isProc}
                          className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-emerald-600 to-green-600 hover:from-emerald-500 hover:to-green-500 text-white font-semibold text-sm transition-all duration-200 shadow-lg shadow-emerald-500/25 disabled:opacity-50 active:scale-[0.97]"
                        >
                          {isProc ? (
                            <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                          ) : (
                            <>✅ Одобрить</>
                          )}
                        </button>
                        <button
                          onClick={(e) => { e.stopPropagation(); handleReject(app); }}
                          disabled={isProc}
                          className="flex-1 flex items-center justify-center gap-2 py-3.5 rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-500 hover:to-rose-500 text-white font-semibold text-sm transition-all duration-200 shadow-lg shadow-red-500/25 disabled:opacity-50 active:scale-[0.97]"
                        >
                          ❌ Отклонить
                        </button>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div className="mt-8">
          <div className="flex items-center gap-2 mb-4">
            <span className="text-sm">📜</span>
            <h2 className="text-sm font-semibold text-gray-400">История</h2>
            <div className="flex-1 h-px bg-gradient-to-r from-white/[0.06] to-transparent" />
          </div>
          <div className="space-y-2">
            {history.slice(-15).reverse().map(app => (
              <div key={app.id} className="bg-white/[0.02] border border-white/[0.04] rounded-xl px-4 py-3 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className={`w-2.5 h-2.5 rounded-full ${app.status === 'approved' ? 'bg-emerald-400 shadow-sm shadow-emerald-400/50' : 'bg-red-400 shadow-sm shadow-red-400/50'}`} />
                  <span className="text-white text-sm font-medium">{app.name}</span>
                  <span className="text-gray-600 text-[11px]">
                    {app.type === 'join' ? 'вступление' : `выплата ${(app as PayoutApplication).amount}₽`}
                  </span>
                </div>
                <span className="text-xs">{app.status === 'approved' ? '✅' : '❌'}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value, isLink, highlight }: { label: string; value: string; isLink?: boolean; highlight?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <span className="text-[11px] text-gray-500 shrink-0">{label}</span>
      {isLink ? (
        <a href={value} target="_blank" rel="noopener" className="text-violet-400 text-xs truncate max-w-[200px] hover:text-violet-300 transition-colors underline underline-offset-2 decoration-violet-400/30">
          {value.length > 35 ? value.substring(0, 35) + '...' : value}
        </a>
      ) : (
        <span className={`text-xs font-medium truncate max-w-[200px] ${highlight ? 'text-amber-400' : 'text-gray-300'}`}>
          {value}
        </span>
      )}
    </div>
  );
}
