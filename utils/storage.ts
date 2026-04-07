import type { StudyRoom } from './models';

const K = {
  deviceId: 'study_device_id',
  nickname: 'study_nickname',
  workMinutes: 'study_work_min',
  shortBreak: 'study_short_break',
  longBreak: 'study_long_break',
  pomodorosToday: 'study_pomo_today',
  pomodoroDateKey: 'study_pomo_date',
  lastFocusRoomId: 'study_last_room_id',
  lastFocusRoomName: 'study_last_room_name',
  seatByRoomId: 'study_seat_by_room',
  onboarding: 'study_onboarding_done',
  roomsCache: 'study_rooms_cache',
  lastSyncOk: 'study_last_sync_ok',
};

function todayKey(): string {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

/** 生成匿名设备 id（UUID v4 形态） */
export function ensureDeviceId(): string {
  let id = wx.getStorageSync(K.deviceId) as string | undefined;
  if (id && typeof id === 'string') {
    return id;
  }
  const hex = '0123456789abcdef';
  let raw = '';
  for (let i = 0; i < 32; i++) {
    raw += hex[Math.floor(Math.random() * 16)];
  }
  id = `${raw.slice(0, 8)}-${raw.slice(8, 12)}-${raw.slice(12, 16)}-${raw.slice(16, 20)}-${raw.slice(20)}`;
  wx.setStorageSync(K.deviceId, id);
  return id;
}

export function getNickname(): string {
  const v = wx.getStorageSync(K.nickname);
  return typeof v === 'string' && v.trim() ? v.trim() : '同学';
}

export function setNickname(n: string): void {
  wx.setStorageSync(K.nickname, (n || '同学').trim() || '同学');
}

export function getWorkMinutes(): number {
  const v = Number(wx.getStorageSync(K.workMinutes));
  return Number.isFinite(v) && v >= 1 ? Math.min(90, v) : 25;
}

export function setWorkMinutes(m: number): void {
  wx.setStorageSync(K.workMinutes, Math.min(90, Math.max(1, m)));
}

export function getShortBreak(): number {
  const v = Number(wx.getStorageSync(K.shortBreak));
  return Number.isFinite(v) && v >= 1 ? Math.min(30, v) : 5;
}

export function setShortBreak(m: number): void {
  wx.setStorageSync(K.shortBreak, Math.min(30, Math.max(1, m)));
}

export function getLongBreak(): number {
  const v = Number(wx.getStorageSync(K.longBreak));
  return Number.isFinite(v) && v >= 5 ? Math.min(45, v) : 15;
}

export function setLongBreak(m: number): void {
  wx.setStorageSync(K.longBreak, Math.min(45, Math.max(5, m)));
}

export function ensureTodayPomodoro(): void {
  const key = todayKey();
  const saved = wx.getStorageSync(K.pomodoroDateKey) as string | undefined;
  if (saved !== key) {
    wx.setStorageSync(K.pomodoroDateKey, key);
    wx.setStorageSync(K.pomodorosToday, 0);
  }
}

export function getPomodorosToday(): number {
  ensureTodayPomodoro();
  const v = Number(wx.getStorageSync(K.pomodorosToday));
  return Number.isFinite(v) ? v : 0;
}

export function bumpPomodoroLocal(): void {
  ensureTodayPomodoro();
  const n = getPomodorosToday() + 1;
  wx.setStorageSync(K.pomodorosToday, n);
}

export function setLastFocusRoom(id: string | null, name: string | null): void {
  if (id == null) {
    wx.removeStorageSync(K.lastFocusRoomId);
    wx.removeStorageSync(K.lastFocusRoomName);
    return;
  }
  wx.setStorageSync(K.lastFocusRoomId, id);
  wx.setStorageSync(K.lastFocusRoomName, name ?? '');
}

export function getLastFocusRoom(): { id: string | null; name: string | null } {
  const id = wx.getStorageSync(K.lastFocusRoomId) as string | undefined;
  const name = wx.getStorageSync(K.lastFocusRoomName) as string | undefined;
  return {
    id: id && typeof id === 'string' ? id : null,
    name: name && typeof name === 'string' ? name : null,
  };
}

export function getSeatByRoomId(): Record<string, string> {
  try {
    const raw = wx.getStorageSync(K.seatByRoomId) as string | undefined;
    if (!raw) {
      return {};
    }
    const o = JSON.parse(raw) as Record<string, string>;
    return typeof o === 'object' && o ? o : {};
  } catch {
    return {};
  }
}

export function setSeatForRoom(roomId: string, seatId: string | null): void {
  const cur = getSeatByRoomId();
  if (seatId == null) {
    delete cur[roomId];
  } else {
    cur[roomId] = seatId;
  }
  wx.setStorageSync(K.seatByRoomId, JSON.stringify(cur));
}

export function hasCompletedOnboarding(): boolean {
  return Boolean(wx.getStorageSync(K.onboarding));
}

export function completeOnboarding(): void {
  wx.setStorageSync(K.onboarding, 1);
}

export function resetOnboarding(): void {
  wx.removeStorageSync(K.onboarding);
}

/** 用服务端返回的资料覆盖本地（启动拉取后调用） */
export function applyServerProfile(p: {
  nickname: string;
  workMinutes: number;
  shortBreak: number;
  longBreak: number;
  onboardingDone: boolean;
}): void {
  setNickname(p.nickname);
  setWorkMinutes(p.workMinutes);
  setShortBreak(p.shortBreak);
  setLongBreak(p.longBreak);
  if (p.onboardingDone) {
    completeOnboarding();
  } else {
    resetOnboarding();
  }
}

export function setRoomsCache(rooms: StudyRoom[]): void {
  wx.setStorageSync(K.roomsCache, JSON.stringify(rooms));
}

export function getRoomsCache(): StudyRoom[] {
  try {
    const raw = wx.getStorageSync(K.roomsCache) as string | undefined;
    if (!raw) {
      return [];
    }
    const arr = JSON.parse(raw) as StudyRoom[];
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}

export function setLastSyncOk(ok: boolean): void {
  wx.setStorageSync(K.lastSyncOk, ok ? 1 : 0);
}

export function getLastSyncOk(): boolean {
  return Boolean(wx.getStorageSync(K.lastSyncOk));
}

export function onRoomRemovedFromContext(roomId: string): void {
  setSeatForRoom(roomId, null);
  const { id } = getLastFocusRoom();
  if (id === roomId) {
    setLastFocusRoom(null, null);
  }
}
