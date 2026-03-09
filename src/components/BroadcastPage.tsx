import { useState, useEffect } from 'react';
import { BotUser } from '../types';
import { getBotUsers, broadcastMessage } from '../api';

export default function BroadcastPage() {
  const [message, setMessage] = useState('');
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<{ sent: number; failed: number } | null>(null);
  const [users, setUsers] = useState<BotUser[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const data = await getBotUsers();
        setUsers(data);
      } catch { /* ignore */ }
      setLoadingUsers(false);
    };
    fetchUsers();
  }, []);

  const handleSend = async () => {
    if (!message.trim()) return;
    
    setSending(true);
    setResult(null);
    try {
      const res = await broadcastMessage(message.trim());
      setResult(res);
      setMessage('');
      setShowPreview(false);
    } catch {
      setResult({ sent: 0, failed: users.length });
    }
    setSending(false);
  };

  const charCount = message.length;
  const maxChars = 4096;

  return (
    <div className="p-4 pb-28 animate-fade-in">
      {/* Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-orange-500 to-rose-600 flex items-center justify-center shadow-lg shadow-orange-500/25">
          <span className="text-2xl">📢</span>
        </div>
        <div>
          <h1 className="text-xl font-bold text-white">Рассылка</h1>
          <p className="text-xs text-gray-500 mt-0.5">Отправить сообщение всем пользователям</p>
        </div>
      </div>

      {/* Users count */}
      <div className="card-glass rounded-2xl p-4 mb-4 animate-slide-up">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-500/20 to-cyan-600/10 border border-blue-500/15 flex items-center justify-center">
              <span className="text-lg">👤</span>
            </div>
            <div>
              <p className="text-white font-semibold text-sm">Пользователи бота</p>
              <p className="text-[11px] text-gray-500 mt-0.5">Получат ваше сообщение</p>
            </div>
          </div>
          <div className="px-3.5 py-1.5 rounded-2xl bg-gradient-to-r from-blue-500/15 to-cyan-500/15 border border-blue-500/20">
            {loadingUsers ? (
              <div className="w-4 h-4 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin" />
            ) : (
              <span className="text-blue-300 text-sm font-bold">{users.length}</span>
            )}
          </div>
        </div>
      </div>

      {/* Message input */}
      <div className="card-glass rounded-2xl p-4 mb-4 animate-slide-up" style={{ animationDelay: '80ms' }}>
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <span className="text-sm">✏️</span>
            <p className="text-white font-semibold text-sm">Текст сообщения</p>
          </div>
          <span className={`text-[10px] font-mono ${charCount > maxChars ? 'text-red-400' : charCount > maxChars * 0.9 ? 'text-amber-400' : 'text-gray-600'}`}>
            {charCount}/{maxChars}
          </span>
        </div>
        <textarea
          value={message}
          onChange={(e) => {
            setMessage(e.target.value);
            setResult(null);
          }}
          placeholder="Введите сообщение для рассылки..."
          className="w-full h-40 bg-white/[0.03] border border-white/[0.06] rounded-xl p-3.5 text-white text-sm resize-none focus:outline-none focus:border-violet-500/40 focus:bg-white/[0.04] transition-all duration-300 placeholder:text-gray-600"
          maxLength={maxChars}
        />
        
        {/* Formatting tips */}
        <div className="mt-3 bg-white/[0.02] border border-white/[0.04] rounded-xl p-3">
          <p className="text-[10px] text-gray-500 font-medium mb-2">💡 Форматирование (Markdown):</p>
          <div className="grid grid-cols-2 gap-1.5 text-[10px] text-gray-600">
            <span><code className="text-violet-400/70 bg-violet-500/10 px-1 rounded">*жирный*</code> → <b className="text-gray-400">жирный</b></span>
            <span><code className="text-violet-400/70 bg-violet-500/10 px-1 rounded">_курсив_</code> → <i className="text-gray-400">курсив</i></span>
          </div>
        </div>
      </div>

      {/* Preview */}
      {message.trim() && (
        <div className="mb-4 animate-fade-in">
          <button
            onClick={() => setShowPreview(!showPreview)}
            className="flex items-center gap-2 text-xs text-gray-400 hover:text-gray-300 transition-colors mb-2 px-1"
          >
            <span>{showPreview ? '🔽' : '▶️'}</span>
            <span className="font-medium">{showPreview ? 'Скрыть превью' : 'Показать превью'}</span>
          </button>
          
          {showPreview && (
            <div className="card-glass rounded-2xl p-4 animate-slide-up">
              <div className="flex items-center gap-2 mb-3">
                <span className="text-sm">👁</span>
                <p className="text-white font-semibold text-xs">Предпросмотр</p>
              </div>
              <div className="bg-[#1a1a2e] border border-white/[0.06] rounded-xl p-4">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-full bg-gradient-to-br from-violet-500 to-fuchsia-600 flex items-center justify-center">
                    <span className="text-xs">🎮</span>
                  </div>
                  <div>
                    <p className="text-white text-xs font-semibold">LunacyMedia Bot</p>
                    <p className="text-[10px] text-gray-500">бот</p>
                  </div>
                </div>
                <p className="text-gray-200 text-sm leading-relaxed whitespace-pre-wrap break-words">
                  {message}
                </p>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Result */}
      {result && (
        <div className={`card-glass rounded-2xl p-4 mb-4 animate-slide-up ${
          result.sent > 0 && result.failed === 0
            ? 'border-emerald-500/20'
            : result.sent === 0
              ? 'border-red-500/20'
              : 'border-amber-500/20'
        }`}>
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center ${
              result.sent > 0 && result.failed === 0
                ? 'bg-emerald-500/15 border border-emerald-500/20'
                : result.sent === 0
                  ? 'bg-red-500/15 border border-red-500/20'
                  : 'bg-amber-500/15 border border-amber-500/20'
            }`}>
              <span className="text-lg">
                {result.sent > 0 && result.failed === 0 ? '✅' : result.sent === 0 ? '❌' : '⚠️'}
              </span>
            </div>
            <div>
              <p className="text-white font-semibold text-sm">
                {result.sent > 0 && result.failed === 0
                  ? 'Рассылка завершена!'
                  : result.sent === 0
                    ? 'Ошибка рассылки'
                    : 'Рассылка частично завершена'}
              </p>
              <p className="text-[11px] text-gray-500 mt-0.5">
                ✅ Отправлено: {result.sent} · ❌ Ошибок: {result.failed}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Send button */}
      <button
        onClick={handleSend}
        disabled={!message.trim() || sending || charCount > maxChars}
        className="w-full py-4 rounded-2xl bg-gradient-to-r from-violet-600 via-fuchsia-600 to-pink-600 hover:from-violet-500 hover:via-fuchsia-500 hover:to-pink-500 text-white font-bold text-sm transition-all duration-300 shadow-lg shadow-violet-500/25 disabled:opacity-40 disabled:cursor-not-allowed active:scale-[0.97] flex items-center justify-center gap-2.5 animate-slide-up"
        style={{ animationDelay: '160ms' }}
      >
        {sending ? (
          <>
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <span>Отправка...</span>
          </>
        ) : (
          <>
            <span className="text-lg">📨</span>
            <span>Отправить всем ({users.length})</span>
          </>
        )}
      </button>

      {/* Warning */}
      <div className="mt-4 bg-amber-500/[0.05] border border-amber-500/10 rounded-xl p-3.5 animate-slide-up" style={{ animationDelay: '240ms' }}>
        <div className="flex items-start gap-2">
          <span className="text-sm mt-0.5">⚠️</span>
          <div>
            <p className="text-amber-400 font-semibold text-xs">Внимание</p>
            <p className="text-[11px] text-amber-300/60 mt-1 leading-relaxed">
              Сообщение будет отправлено <b className="text-amber-300/80">всем пользователям</b>, которые когда-либо запускали бота. Убедитесь, что текст корректный.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
