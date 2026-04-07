"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.pullProfileFromServer = pullProfileFromServer;
exports.pushProfileToServer = pushProfileToServer;
exports.schedulePushProfile = schedulePushProfile;
const storage = require('./storage');
const userProfileApi = require('./userProfileApi');
let pushTimer = null;
async function pullProfileFromServer() {
  const deviceId = storage.ensureDeviceId();
  try {
    const p = await userProfileApi.fetchUserProfile(deviceId);
    if (p) {
      storage.applyServerProfile(p);
    }
  } catch {
    // 静默
  }
}
async function pushProfileToServer() {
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
    // 静默
  }
}
function schedulePushProfile() {
  if (pushTimer) {
    clearTimeout(pushTimer);
  }
  pushTimer = setTimeout(() => {
    pushTimer = null;
    void pushProfileToServer();
  }, 600);
}
