import { requestJson } from './http';

export async function recordPomodoroOnServer(deviceId: string): Promise<number | null> {
  try {
    const res = await requestJson<{ count: number }>('/api/stats/pomodoro', 'POST', {
      deviceId,
    });
    return res.count;
  } catch {
    return null;
  }
}

export async function fetchServerPomodoroToday(deviceId: string): Promise<number | null> {
  try {
    const res = await requestJson<{ count: number }>(
      `/api/stats/pomodoro?deviceId=${encodeURIComponent(deviceId)}`,
    );
    return res.count;
  } catch {
    return null;
  }
}
