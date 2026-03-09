import { useState, useEffect } from 'react';
import { TeamMember } from '../types';
import { getTeam, kickMember } from '../api';

export default function TeamPage({ onUpdate }: { onUpdate: () => void }) {
  const [team, setTeam] = useState<TeamMember[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [filterPlatform, setFilterPlatform] = useState<'all' | 'youtube' | 'tiktok'>('all');
  const [confirmKickId, setConfirmKickId] = useState<number | null>(null);
  const [kicking, setKicking] = useState(false);

  const fetchTeam = async () => {
    try {
      const data = await getTeam();
      setTeam(data);
    } catch { /* ignore */ }
    setLoading(false);
  };

  useEffect(() => {
    fetchTeam();
    const interval = setInterval(fetchTeam, 8000);
    return () => clearInterval(interval);
  }, []);

  const handleKick = async (member: TeamMember) => {
    if (confirmKickId === member.telegramId) {
      setKicking(true);
      try {
        await kickMember(member.telegramId);
        await fetchTeam();
        onUpdate();
      } catch { /* ignore */ }
      setConfirmKickId(null);
      setKicking(false);
    } else {
      setConfirmKickId(member.telegramId);
      setTimeout(() => setConfirmKickId(null), 4000);
    }
  };

  const filtered = team.filter(u => {
    if (filterPlatform !== 'all' && u.platform !== filterPlatform) return false;
    return true;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-12 h-12 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="p-4 pb-28 animate-fade-in">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center shadow-lg shadow-indigo-500/25">
            <span className="text-2xl">👥</span>
          </div>
          <div>
            <h1 className="text-xl font-bold text-white">Команда</h1>
            <p className="text-xs text-gray-500 mt-0.5">{team.length} участников</p>
          </div>
        </div>
        <div className="px-3.5 py-1.5 rounded-2xl bg-gradient-to-r from-indigo-500/15 to-purple-500/15 border border-indigo-500/20">
          <span className="text-indigo-300 text-sm font-bold">{team.length}</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-1 scrollbar-hide">
        {([
          { id: 'all' as const, label: 'Все', emoji: '📑' },
          { id: 'youtube' as const, label: 'YouTube', emoji: '🎬' },
          { id: 'tiktok' as const, label: 'TikTok', emoji: '🎵' },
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
                    : 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                : 'bg-white/[0.03] text-gray-500 border border-white/[0.05] hover:bg-white/[0.06]'
            }`}
          >
            <span>{f.emoji}</span> {f.label}
          </button>
        ))}
      </div>

      {/* Team List */}
      {filtered.length === 0 ? (
        <div className="text-center py-20 animate-fade-in">
          <div className="w-24 h-24 rounded-3xl bg-gradient-to-br from-white/[0.03] to-white/[0.01] border border-white/[0.06] flex items-center justify-center mx-auto mb-5">
            <span className="text-4xl opacity-40">👤</span>
          </div>
          <p className="text-gray-400 text-sm font-medium">Нет участников</p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((member, i) => {
            const isExpanded = expandedId === member.telegramId;
            const isConfirmKick = confirmKickId === member.telegramId;

            const gradients = [
              'from-violet-500 to-purple-600',
              'from-blue-500 to-cyan-600',
              'from-emerald-500 to-green-600',
              'from-rose-500 to-pink-600',
              'from-amber-500 to-orange-600',
              'from-indigo-500 to-blue-600',
            ];
            const grad = gradients[member.name.charCodeAt(0) % gradients.length];

            return (
              <div
                key={member.telegramId}
                className="card-glass rounded-2xl overflow-hidden animate-slide-up"
                style={{ animationDelay: `${i * 60}ms` }}
              >
                <div
                  className="p-4 flex items-center justify-between cursor-pointer active:bg-white/[0.02] transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : member.telegramId)}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${grad} flex items-center justify-center shadow-lg`}>
                      <span className="text-white font-bold text-base">
                        {member.name.charAt(0).toUpperCase()}
                      </span>
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">{member.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[11px] text-gray-500">{member.username}</span>
                        <span className={`text-[10px] px-2 py-0.5 rounded-lg font-semibold ${
                          member.platform === 'youtube'
                            ? 'bg-red-500/15 text-red-400'
                            : 'bg-pink-500/15 text-pink-400'
                        }`}>
                          {member.platform === 'youtube' ? '▶ YT' : '♪ TT'}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-emerald-400 text-xs font-bold bg-emerald-500/10 px-2.5 py-1 rounded-xl">
                      {member.totalEarned.toLocaleString()}₽
                    </span>
                    <div className={`w-7 h-7 rounded-xl bg-white/[0.05] flex items-center justify-center transition-transform duration-300 ${isExpanded ? 'rotate-180' : ''}`}>
                      <span className="text-gray-500 text-[10px]">▼</span>
                    </div>
                  </div>
                </div>

                {isExpanded && (
                  <div className="px-4 pb-4 animate-fade-in">
                    <div className="border-t border-white/[0.05] pt-4">
                      <div className="grid grid-cols-2 gap-2.5 mb-4">
                        <StatMini label="Подписчики" value={member.subscribers.toLocaleString()} emoji="👥" />
                        <StatMini label="Ср. просмотры" value={member.avgViews.toLocaleString()} emoji="👁" />
                        <StatMini label="Выплат получено" value={member.payoutsReceived.toString()} emoji="✅" />
                        <StatMini label="Ожидает" value={member.payoutsPending.toString()} emoji="⏳" />
                      </div>

                      <div className="space-y-2.5 mt-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-gray-500">🆔 Telegram ID</span>
                          <span className="text-xs text-gray-300 font-mono">{member.telegramId}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-gray-500">📅 Вступил</span>
                          <span className="text-xs text-gray-300">{member.joinDate}</span>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] text-gray-500">🔗 Профиль</span>
                          <a href={member.profileLink} target="_blank" rel="noopener" className="text-xs text-violet-400 hover:text-violet-300 transition-colors underline underline-offset-2 decoration-violet-400/30">
                            Открыть ↗
                          </a>
                        </div>
                      </div>

                      <button
                        onClick={(e) => { e.stopPropagation(); handleKick(member); }}
                        disabled={kicking}
                        className={`w-full mt-5 flex items-center justify-center gap-2 py-3.5 rounded-2xl font-semibold text-sm transition-all duration-300 active:scale-[0.97] ${
                          isConfirmKick
                            ? 'bg-gradient-to-r from-red-600 to-rose-600 text-white shadow-lg shadow-red-500/30 animate-pulse'
                            : 'bg-red-500/10 border border-red-500/15 text-red-400 hover:bg-red-500/20'
                        }`}
                      >
                        {isConfirmKick ? '⚠️ Нажмите ещё раз для подтверждения' : '🚫 Исключить из команды'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function StatMini({ label, value, emoji }: { label: string; value: string; emoji: string }) {
  return (
    <div className="bg-white/[0.03] border border-white/[0.05] rounded-xl p-3">
      <div className="flex items-center gap-1.5 mb-1">
        <span className="text-xs">{emoji}</span>
        <span className="text-[10px] text-gray-500">{label}</span>
      </div>
      <p className="text-white font-bold text-sm">{value}</p>
    </div>
  );
}
