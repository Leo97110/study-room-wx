"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.recordPomodoroOnServer = recordPomodoroOnServer;
exports.fetchServerPomodoroToday = fetchServerPomodoroToday;
const http_1 = require('./http');
async function recordPomodoroOnServer(deviceId) {
  try {
    const res = await http_1.requestJson('/api/stats/pomodoro', 'POST', {
      deviceId,
    });
    return res.count;
  } catch {
    return null;
  }
}
async function fetchServerPomodoroToday(deviceId) {
  try {
    const res = await http_1.requestJson(
      `/api/stats/pomodoro?deviceId=${encodeURIComponent(deviceId)}`,
    );
    return res.count;
  } catch {
    return null;
  }
}
