import { Application, TeamMember, Stats, BotUser } from './types';

// На Railway фронтенд и бот на одном домене (бот раздаёт dist/)
// Локально: localhost:3001
// В продакшене: тот же домен откуда загружена страница
const API_BASE = window.location.origin;

function getTelegramId(): string {
  try {
    const tg = (window as unknown as Record<string, unknown>).Telegram as { WebApp?: { initDataUnsafe?: { user?: { id?: number } } } } | undefined;
    if (tg?.WebApp?.initDataUnsafe?.user?.id) {
      return tg.WebApp.initDataUnsafe.user.id.toString();
    }
  } catch { /* ignore */ }
  
  const params = new URLSearchParams(window.location.search);
  const idParam = params.get('tg_id');
  if (idParam) return idParam;
  
  return '7822594120';
}

async function apiRequest(path: string, options?: RequestInit) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      'X-Telegram-Id': getTelegramId(),
      ...(options?.headers || {}),
    },
  });
  
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: 'Ошибка сервера' }));
    throw new Error(err.error || 'Ошибка');
  }
  
  return res.json();
}

export async function checkAuth(): Promise<boolean> {
  try {
    const data = await apiRequest('/api/check');
    return data.ok === true;
  } catch {
    return false;
  }
}

export async function getApplications(): Promise<Application[]> {
  return apiRequest('/api/applications');
}

export async function getTeam(): Promise<TeamMember[]> {
  return apiRequest('/api/team');
}

export async function getStats(): Promise<Stats> {
  return apiRequest('/api/stats');
}

export async function approveApplication(id: string, type: 'join' | 'payout'): Promise<void> {
  await apiRequest('/api/approve', {
    method: 'POST',
    body: JSON.stringify({ id, type }),
  });
}

export async function rejectApplication(id: string, type: 'join' | 'payout'): Promise<void> {
  await apiRequest('/api/reject', {
    method: 'POST',
    body: JSON.stringify({ id, type }),
  });
}

export async function kickMember(telegramId: number): Promise<void> {
  await apiRequest('/api/kick', {
    method: 'POST',
    body: JSON.stringify({ telegramId }),
  });
}

export async function getBotUsers(): Promise<BotUser[]> {
  return apiRequest('/api/users');
}

export async function broadcastMessage(message: string): Promise<{ sent: number; failed: number }> {
  return apiRequest('/api/broadcast', {
    method: 'POST',
    body: JSON.stringify({ message }),
  });
}
