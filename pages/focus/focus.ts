import * as storage from '../../utils/storage';
import * as pomodoroApi from '../../utils/pomodoroApi';

type Phase = 'work' | 'shortBreak' | 'longBreak';

Page({
  data: {
    roomName: '独立专注 · 随时开始',
    phase: 'work' as Phase,
    phaseLabel: '专注中',
    phaseSub: '保持专注，遇见更好的自己',
    remaining: 25 * 60,
    totalSec: 25 * 60,
    timeStr: '25:00',
    progressPct: 100,
    running: false,
    isBreak: false,
    pomodorosToday: 0,
  },

  tickTimer: null as ReturnType<typeof setInterval> | null,
  workStreak: 0,

  onShow() {
    storage.ensureTodayPomodoro();
    const last = storage.getLastFocusRoom();
    this.setData({
      roomName: last.name || '独立专注 · 随时开始',
      pomodorosToday: storage.getPomodorosToday(),
    });
    if (!this.data.running) {
      this.resetPhaseFromSettings();
    }
  },

  onHide() {
    this.clearTick();
  },

  onUnload() {
    this.clearTick();
  },

  clearTick() {
    if (this.tickTimer) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  },

  resetPhaseFromSettings() {
    const phase = this.data.phase;
    const work = storage.getWorkMinutes() * 60;
    const shortBreak = storage.getShortBreak() * 60;
    const longBreak = storage.getLongBreak() * 60;
    const totalSec =
      phase === 'work' ? work : phase === 'shortBreak' ? shortBreak : longBreak;
    const phaseLabel =
      phase === 'work' ? '专注中' : phase === 'shortBreak' ? '短休息' : '长休息';
    const phaseSub =
      phase === 'work' ? '保持专注，遇见更好的自己' : '放松一下眼睛和肩颈';
    const isBreak = phase !== 'work';
    this.setData({
      totalSec,
      remaining: totalSec,
      timeStr: this.formatTime(totalSec),
      progressPct: 100,
      phaseLabel,
      phaseSub,
      isBreak,
    });
  },

  formatTime(sec: number): string {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  },

  updateTickDisplay(remaining: number, totalSec: number) {
    const pct = totalSec > 0 ? Math.round((remaining / totalSec) * 100) : 0;
    this.setData({
      remaining,
      timeStr: this.formatTime(remaining),
      progressPct: pct,
    });
  },

  onToggle() {
    if (this.data.running) {
      this.setData({ running: false });
      this.clearTick();
      return;
    }
    this.setData({ running: true });
    this.clearTick();
    this.tickTimer = setInterval(() => {
      const totalSec = this.data.totalSec;
      const r = this.data.remaining - 1;
      if (r <= 0) {
        this.clearTick();
        this.setData({ running: false, remaining: 0, timeStr: '00:00', progressPct: 0 });
        setTimeout(() => this.advancePhase(), 0);
        return;
      }
      this.updateTickDisplay(r, totalSec);
    }, 1000);
  },

  advancePhase() {
    const phase = this.data.phase;
    if (phase === 'work') {
      storage.bumpPomodoroLocal();
      const id = storage.ensureDeviceId();
      void pomodoroApi.recordPomodoroOnServer(id);
      this.workStreak += 1;
      const next: Phase = this.workStreak % 4 === 0 ? 'longBreak' : 'shortBreak';
      this.setData({ phase: next }, () => {
        this.resetPhaseFromSettings();
        this.setData({ pomodorosToday: storage.getPomodorosToday() });
      });
      return;
    }
    this.setData({ phase: 'work' }, () => {
      this.resetPhaseFromSettings();
    });
  },

  onSkipBreak() {
    if (this.data.phase === 'work') {
      return;
    }
    this.clearTick();
    this.setData({ running: false, phase: 'work' }, () => {
      this.resetPhaseFromSettings();
    });
  },
});
