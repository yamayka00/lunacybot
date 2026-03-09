export interface JoinApplication {
  id: string;
  type: 'join';
  telegramId: number;
  name: string;
  username: string;
  platform: 'youtube' | 'tiktok';
  profileLink: string;
  subscribers: number;
  avgViews: number;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export interface PayoutApplication {
  id: string;
  type: 'payout';
  telegramId: number;
  name: string;
  username: string;
  platform: 'youtube' | 'tiktok';
  views: number;
  requisites: string;
  videoLink: string;
  amount: number;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
}

export type Application = JoinApplication | PayoutApplication;

export interface TeamMember {
  telegramId: number;
  name: string;
  username: string;
  platform: 'youtube' | 'tiktok';
  profileLink: string;
  subscribers: number;
  avgViews: number;
  joinDate: string;
  totalEarned: number;
  payoutsReceived: number;
  payoutsPending: number;
}

export interface Stats {
  totalPaid: number;
  payoutsProcessed: number;
  payoutsPending: number;
  totalMembers: number;
  totalApplications: number;
  pendingJoins: number;
  pendingPayouts: number;
}

export interface BotUser {
  telegramId: number;
  name: string;
  username: string;
  totalEarned: number;
  payoutsReceived: number;
  payoutsPending: number;
  status: string;
  joinDate: string;
}
