"use strict";
const storage = require('../../utils/storage');
const http_1 = require('../../utils/http');
const pomodoroApi = require('../../utils/pomodoroApi');
const profileSync = require('../../utils/profileSync');
const WORK_PRESETS = [15, 25, 45];
Page({
  data: {
    nickname: '同学',
    apiBase: '',
    apiOk: false,
    deviceId: '',
    workMinutes: 25,
    workPresets: WORK_PRESETS,
    shortBreakStr: '5',
    longBreakStr: '15',
    pomodorosToday: 0,
    serverPomo: null,
  },
  onShow() {
    const app = getApp();
    storage.ensureTodayPomodoro();
    storage.ensureDeviceId();
    this.setData({
      apiBase: app.globalData.apiBase || '',
      nickname: storage.getNickname(),
      deviceId: storage.ensureDeviceId(),
      workMinutes: storage.getWorkMinutes(),
      shortBreakStr: String(storage.getShortBreak()),
      longBreakStr: String(storage.getLongBreak()),
      pomodorosToday: storage.getPomodorosToday(),
    });
    void this.refreshHealth();
  },
  async refreshHealth() {
    const ok = await http_1.apiHealth();
    this.setData({ apiOk: ok });
    const id = storage.ensureDeviceId();
    if (ok && id) {
      const c = await pomodoroApi.fetchServerPomodoroToday(id);
      this.setData({ serverPomo: c });
    } else {
      this.setData({ serverPomo: null });
    }
  },
  onNickname(e) {
    const v = e.detail.value || '';
    storage.setNickname(v);
    this.setData({ nickname: storage.getNickname() });
    profileSync.schedulePushProfile();
  },
  onPresetWork(e) {
    const m = Number(e.currentTarget.dataset.m);
    if (!Number.isFinite(m)) {
      return;
    }
    storage.setWorkMinutes(m);
    this.setData({ workMinutes: storage.getWorkMinutes() });
    profileSync.schedulePushProfile();
  },
  onShortBreak(e) {
    const n = parseInt(e.detail.value || '1', 10) || 1;
    storage.setShortBreak(n);
    this.setData({ shortBreakStr: String(storage.getShortBreak()) });
    profileSync.schedulePushProfile();
  },
  onLongBreak(e) {
    const n = parseInt(e.detail.value || '5', 10) || 5;
    storage.setLongBreak(n);
    this.setData({ longBreakStr: String(storage.getLongBreak()) });
    profileSync.schedulePushProfile();
  },
  onResetGuide() {
    wx.showModal({
      title: '重新查看引导',
      content: '下次进入自习首页会再次显示新手说明。',
      success: r => {
        if (r.confirm) {
          storage.resetOnboarding();
          void profileSync.pushProfileToServer();
          wx.showToast({ title: '已重置', icon: 'success' });
        }
      },
    });
  },
});
