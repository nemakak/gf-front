import { api } from './api.js';

export function bonusLabel(n) {
  const x = Math.abs(n) % 100;
  const unit = x % 10;
  const form = x >= 11 && x <= 14 ? 'бонусов' : unit === 1 ? 'бонус' : unit >= 2 && unit <= 4 ? 'бонуса' : 'бонусов';
  return `${n} ${form}`;
}

// Decisions about credit and reset dates always come from the server.
export function readStatus(data) {
  const amounts = ['available', 'balance', 'monthlyEarned', 'monthlyLimit', 'dailyReward', 'friendReward', 'convertCost'];
  if (!data?.success || !amounts.every(key => Number.isSafeInteger(data[key]) && data[key] >= 0)
      || data.convertCost === 0 || data.monthlyLimit === 0 || data.available > data.balance
      || typeof data.canClaim !== 'boolean' || typeof data.claimedToday !== 'boolean') {
    throw new Error('Invalid club status');
  }
  return {
    ...data,
    canClaim: data.canClaim && !data.claimedToday && data.monthlyEarned < data.monthlyLimit,
  };
}

export async function postClub(path, body = {}, signal) {
  const response = await api(path, { method: 'POST', body, signal });
  const result = response.body;
  if (!response.ok || !result?.success) {
    const error = new Error('Club request failed');
    if (response.status >= 400 && response.status < 500) {
      error.rejected = true;
      error.hint = typeof result?.error === 'string' ? result.error : '';
    }
    throw error;
  }
  return result;
}
