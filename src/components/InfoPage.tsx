import { useState, useEffect } from 'react';
import { Stats } from '../types';
import { getStats } from '../api';

export default function InfoPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const data = await getStats();
        setStats(data);
      } catch { /* ignore */ }
      setLoading(false);
    };
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <div className="w-12 h-12 border-2 border-violet-500/30 border-t-violet-500 rounded-full animate-spin" />
      </div>
    );
  }

  const s = stats || { totalPaid: 0, payoutsProcessed: 0, payoutsPending: 0, totalMembers: 0, totalApplications: 0, pendingJoins: 0, pendingPayouts: 0 };

  const statCards = [
    {
      emoji: '💰',
      label: 'Всего выплачено',
      value: `${s.totalPaid.toLocaleString()}₽`,
      gradient: 'from-emerald-500/20 to-green-600/10',
      border: 'border-emerald-500/15',
      text: 'text-emerald-400',
      full: true,
    },
    {
      emoji: '✅',
      label: 'Выплат обработано',
      value: s.payoutsProcessed.toString(),
      gradient: 'from-blue-500/20 to-cyan-600/10',
      border: 'border-blue-500/15',
      text: 'text-blue-400',
    },
    {
      emoji: '⏳',
      label: 'Ожидает выплат',
      value: s.payoutsPending.toString(),
      gradient: 'from-amber-500/20 to-yellow-600/10',
      border: 'border-amber-500/15',
      text: 'text-amber-400',
    },
    {
      emoji: '👥',
      label: 'В команде',
      value: s.totalMembers.toString(),
      gradient: 'from-violet-500/20 to-purple-600/10',
      border: 'border-violet-500/15',
      text: 'text-violet-400',
    },
    {
      emoji: '📋',
      label: 'Заявок ожидает',
      value: s.totalApplications.toString(),
      gradient: 'from-rose-500/20 to-pink-600/10',
      border: 'border-rose-500/15',
      text: 'text-rose-400',
    },
  ];

  return (
    <div className="p-4 pb-28 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center shadow-lg shadow-cyan-500/25">
          <span className="text-2xl">📊</span>
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">Статистика</h1>
          <p className="text-xs text-gray-500 mt-0.5">Данные проекта</p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-3">
        {statCards.map((card, i) => (
          <div
            key={i}
            className={`${card.full ? 'col-span-2' : ''} card-glass rounded-2xl p-5 animate-slide-up`}
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <div className={`w-11 h-11 rounded-xl bg-gradient-to-br ${card.gradient} border ${card.border} flex items-center justify-center mb-3`}>
              <span className="text-lg">{card.emoji}</span>
            </div>
            <p className={`${card.full ? 'text-3xl' : 'text-2xl'} font-extrabold ${card.text}`}>{card.value}</p>
            <p className="text-xs text-gray-500 mt-1.5">{card.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
