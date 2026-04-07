"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ensureDeviceId = ensureDeviceId;
exports.getNickname = getNickname;
exports.setNickname = setNickname;
exports.getWorkMinutes = getWorkMinutes;
exports.setWorkMinutes = setWorkMinutes;
exports.getShortBreak = getShortBreak;
exports.setShortBreak = setShortBreak;
exports.getLongBreak = getLongBreak;
exports.setLongBreak = setLongBreak;
exports.ensureTodayPomodoro = ensureTodayPomodoro;
exports.getPomodorosToday = getPomodorosToday;
exports.bumpPomodoroLocal = bumpPomodoroLocal;
exports.setLastFocusRoom = setLastFocusRoom;
exports.getLastFocusRoom = getLastFocusRoom;
exports.getSeatByRoomId = getSeatByRoomId;
exports.setSeatForRoom = setSeatForRoom;
exports.hasCompletedOnboarding = hasCompletedOnboarding;
exports.completeOnboarding = completeOnboarding;
exports.resetOnboarding = resetOnboarding;
exports.applyServerProfile = applyServerProfile;
exports.setRoomsCache = setRoomsCache;
exports.getRoomsCache = getRoomsCache;
exports.setLastSyncOk = setLastSyncOk;
exports.getLastSyncOk = getLastSyncOk;
exports.onRoomRemovedFromContext = onRoomRemovedFromContext;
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
function todayKey() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
/** 生成匿名设备 id（UUID v4 形态） */
function ensureDeviceId() {
  let id = wx.getStorageSync(K.deviceId);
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
function getNickname() {
  const v = wx.getStorageSync(K.nickname);
  return typeof v === 'string' && v.trim() ? v.trim() : '同学';
}
function setNickname(n) {
  wx.setStorageSync(K.nickname, (n || '同学').trim() || '同学');
}
function getWorkMinutes() {
  const v = Number(wx.getStorageSync(K.workMinutes));
  return Number.isFinite(v) && v >= 1 ? Math.min(90, v) : 25;
}
function setWorkMinutes(m) {
  wx.setStorageSync(K.workMinutes, Math.min(90, Math.max(1, m)));
}
function getShortBreak() {
  const v = Number(wx.getStorageSync(K.shortBreak));
  return Number.isFinite(v) && v >= 1 ? Math.min(30, v) : 5;
}
function setShortBreak(m) {
  wx.setStorageSync(K.shortBreak, Math.min(30, Math.max(1, m)));
}
function getLongBreak() {
  const v = Number(wx.getStorageSync(K.longBreak));
  return Number.isFinite(v) && v >= 5 ? Math.min(45, v) : 15;
}
function setLongBreak(m) {
  wx.setStorageSync(K.longBreak, Math.min(45, Math.max(5, m)));
}
function ensureTodayPomodoro() {
  const key = todayKey();
  const saved = wx.getStorageSync(K.pomodoroDateKey);
  if (saved !== key) {
    wx.setStorageSync(K.pomodoroDateKey, key);
    wx.setStorageSync(K.pomodorosToday, 0);
  }
}
function getPomodorosToday() {
  ensureTodayPomodoro();
  const v = Number(wx.getStorageSync(K.pomodorosToday));
  return Number.isFinite(v) ? v : 0;
}
function bumpPomodoroLocal() {
  ensureTodayPomodoro();
  const n = getPomodorosToday() + 1;
  wx.setStorageSync(K.pomodorosToday, n);
}
function setLastFocusRoom(id, name) {
  if (id == null) {
    wx.removeStorageSync(K.lastFocusRoomId);
    wx.removeStorageSync(K.lastFocusRoomName);
    return;
  }
  wx.setStorageSync(K.lastFocusRoomId, id);
  wx.setStorageSync(K.lastFocusRoomName, name ?? '');
}
function getLastFocusRoom() {
  const id = wx.getStorageSync(K.lastFocusRoomId);
  const name = wx.getStorageSync(K.lastFocusRoomName);
  return {
    id: id && typeof id === 'string' ? id : null,
    name: name && typeof name === 'string' ? name : null,
  };
}
function getSeatByRoomId() {
  try {
    const raw = wx.getStorageSync(K.seatByRoomId);
    if (!raw) {
      return {};
    }
    const o = JSON.parse(raw);
    return typeof o === 'object' && o ? o : {};
  } catch {
    return {};
  }
}
function setSeatForRoom(roomId, seatId) {
  const cur = getSeatByRoomId();
  if (seatId == null) {
    delete cur[roomId];
  } else {
    cur[roomId] = seatId;
  }
  wx.setStorageSync(K.seatByRoomId, JSON.stringify(cur));
}
function hasCompletedOnboarding() {
  return Boolean(wx.getStorageSync(K.onboarding));
}
function completeOnboarding() {
  wx.setStorageSync(K.onboarding, 1);
}
function resetOnboarding() {
  wx.removeStorageSync(K.onboarding);
}
/** 用服务端返回的资料覆盖本地（启动拉取后调用） */
function applyServerProfile(p) {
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
function setRoomsCache(rooms) {
  wx.setStorageSync(K.roomsCache, JSON.stringify(rooms));
}
function getRoomsCache() {
  try {
    const raw = wx.getStorageSync(K.roomsCache);
    if (!raw) {
      return [];
    }
    const arr = JSON.parse(raw);
    return Array.isArray(arr) ? arr : [];
  } catch {
    return [];
  }
}
function setLastSyncOk(ok) {
  wx.setStorageSync(K.lastSyncOk, ok ? 1 : 0);
}
function getLastSyncOk() {
  return Boolean(wx.getStorageSync(K.lastSyncOk));
}
function onRoomRemovedFromContext(roomId) {
  setSeatForRoom(roomId, null);
  const { id } = getLastFocusRoom();
  if (id === roomId) {
    setLastFocusRoom(null, null);
  }
}
