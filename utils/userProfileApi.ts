import { ApiError, requestJson } from './http';

/** 与 server GET/PUT /api/profile 对齐 */
export interface UserProfile {
  nickname: string;
  workMinutes: number;
  shortBreak: number;
  longBreak: number;
  onboardingDone: boolean;
}

/** 无服务端记录时返回 null（404） */
export async function fetchUserProfile(deviceId: string): Promise<UserProfile | null> {
  try {
    return await requestJson<UserProfile>(
      `/api/profile?deviceId=${encodeURIComponent(deviceId)}`,
    );
  } catch (e) {
    if (e instanceof ApiError && e.status === 404) {
      return null;
    }
    throw e;
  }
}

/** 全量写入或合并更新 */
export function putUserProfile(deviceId: string, body: UserProfile): Promise<UserProfile> {
  return requestJson<UserProfile>('/api/profile', 'PUT', {
    deviceId,
    nickname: body.nickname,
    workMinutes: body.workMinutes,
    shortBreak: body.shortBreak,
    longBreak: body.longBreak,
    onboardingDone: body.onboardingDone,
  });
}
