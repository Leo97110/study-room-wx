import * as storage from './storage';
import * as userProfileApi from './userProfileApi';

let pushTimer: ReturnType<typeof setTimeout> | null = null;

/** 启动时从服务端拉取资料到本地（无记录则保持本地默认） */
export async function pullProfileFromServer(): Promise<void> {
  const deviceId = storage.ensureDeviceId();
  try {
    const p = await userProfileApi.fetchUserProfile(deviceId);
    if (p) {
      storage.applyServerProfile(p);
    }
  } catch {
    // 离线或服务不可用时静默，仍用本地缓存
  }
}

/** 将当前本地资料推到服务端 */
export async function pushProfileToServer(): Promise<void> {
  const deviceId = storage.ensureDeviceId();
  try {
    await userProfileApi.putUserProfile(deviceId, {
      nickname: storage.getNickname(),
      workMinutes: storage.getWorkMinutes(),
      shortBreak: storage.getShortBreak(),
      longBreak: storage.getLongBreak(),
      onboardingDone: storage.hasCompletedOnboarding(),
    });
  } catch {
    // 静默失败
  }
}

/** 输入类变更防抖上传，避免 bindinput 过于频繁 */
export function schedulePushProfile(): void {
  if (pushTimer) {
    clearTimeout(pushTimer);
  }
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void pushProfileToServer();
  }, 600);
}
