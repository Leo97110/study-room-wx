import * as storage from '../../utils/storage';
import { apiHealth } from '../../utils/http';
import * as pomodoroApi from '../../utils/pomodoroApi';
import { pushProfileToServer, schedulePushProfile } from '../../utils/profileSync';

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
    serverPomo: null as number | null,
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
    const ok = await apiHealth();
    this.setData({ apiOk: ok });
    const id = storage.ensureDeviceId();
    if (ok && id) {
      const c = await pomodoroApi.fetchServerPomodoroToday(id);
      this.setData({ serverPomo: c });
    } else {
      this.setData({ serverPomo: null });
    }
  },

  onNickname(e: WechatMiniprogram.Input) {
    const v = e.detail.value || '';
    storage.setNickname(v);
    this.setData({ nickname: storage.getNickname() });
    schedulePushProfile();
  },

  onPresetWork(e: WechatMiniprogram.TouchEvent) {
    const m = Number(e.currentTarget.dataset.m);
    if (!Number.isFinite(m)) {
      return;
    }
    storage.setWorkMinutes(m);
    this.setData({ workMinutes: storage.getWorkMinutes() });
    schedulePushProfile();
  },

  onShortBreak(e: WechatMiniprogram.Input) {
    const n = parseInt(e.detail.value || '1', 10) || 1;
    storage.setShortBreak(n);
    this.setData({ shortBreakStr: String(storage.getShortBreak()) });
    schedulePushProfile();
  },

  onLongBreak(e: WechatMiniprogram.Input) {
    const n = parseInt(e.detail.value || '5', 10) || 5;
    storage.setLongBreak(n);
    this.setData({ longBreakStr: String(storage.getLongBreak()) });
    schedulePushProfile();
  },

  onResetGuide() {
    wx.showModal({
      title: '重新查看引导',
      content: '下次进入自习首页会再次显示新手说明。',
      success: r => {
        if (r.confirm) {
          storage.resetOnboarding();
          void pushProfileToServer();
          wx.showToast({ title: '已重置', icon: 'success' });
        }
      },
    });
  },
});
