"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchUserProfile = fetchUserProfile;
exports.putUserProfile = putUserProfile;
const http_1 = require('./http');
async function fetchUserProfile(deviceId) {
  try {
    return await http_1.requestJson(`/api/profile?deviceId=${encodeURIComponent(deviceId)}`);
  } catch (e) {
    if (e instanceof http_1.ApiError && e.status === 404) {
      return null;
    }
    throw e;
  }
}
function putUserProfile(deviceId, body) {
  return http_1.requestJson('/api/profile', 'PUT', {
    deviceId,
    nickname: body.nickname,
    workMinutes: body.workMinutes,
    shortBreak: body.shortBreak,
    longBreak: body.longBreak,
    onboardingDone: body.onboardingDone,
  });
}
