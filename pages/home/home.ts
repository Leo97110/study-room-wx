import * as storage from '../../utils/storage';
import * as roomsApi from '../../utils/roomsApi';
import { pushProfileToServer } from '../../utils/profileSync';
import type { StudyRoom } from '../../utils/models';

const ONBOARD_STEPS = [
  {
    title: '自习室',
    desc: '创建或加入自习室，查看实时座位与人数，像真实图书馆一样有「在场感」。',
  },
  {
    title: '入座与专注',
    desc: '空位轻点即可入座；离开时点自己的座位。底部「专注」随时开始番茄钟。',
  },
  {
    title: '邀请同伴',
    desc: '在房间内使用「分享给好友」，把小程序发给朋友，一起线上自习。',
  },
];

function applyFilter(rooms: StudyRoom[], query: string): StudyRoom[] {
  const q = query.trim().toLowerCase();
  if (!q) {
    return rooms;
  }
  return rooms.filter(r => r.name.toLowerCase().includes(q));
}

Page({
  data: {
    nickname: '同学',
    rooms: [] as StudyRoom[],
    filtered: [] as StudyRoom[],
    query: '',
    queryTrim: '',
    totalSeats: 0,
    lastSyncOk: false,
    initialLoad: true,
    createOpen: false,
    draftName: '',
    renameOpen: false,
    renameTargetId: '',
    renameName: '',
    emptySub: '',
    onboardingDone: true,
    onboardSteps: ONBOARD_STEPS,
    onboardIndex: 0,
  },

  onLoad() {
    storage.ensureDeviceId();
    this.setData({
      nickname: storage.getNickname(),
      onboardingDone: storage.hasCompletedOnboarding(),
    });
  },

  /** Tab 页用 switchTab，避免 navigator 在部分工具版本下与渲染流水冲突 */
  onSwitchTabMe() {
    wx.switchTab({ url: '/pages/me/me' });
  },

  onShow() {
    this.setData({
      nickname: storage.getNickname(),
      onboardingDone: storage.hasCompletedOnboarding(),
    });
    void this.loadRooms();
  },

  onPullDownRefresh() {
    void this.loadRooms().finally(() => wx.stopPullDownRefresh());
  },

  async loadRooms() {
    try {
      const list = await roomsApi.fetchRooms();
      storage.setRoomsCache(list);
      storage.setLastSyncOk(true);
      const filtered = applyFilter(list, this.data.query);
      const totalSeats = list.reduce((a, r) => a + r.capacity, 0);
      const emptySub = this.buildEmptySub(true, filtered.length, this.data.query);
      this.setData({
        rooms: list,
        filtered,
        totalSeats,
        lastSyncOk: true,
        initialLoad: false,
        emptySub,
      });
    } catch {
      const cache = storage.getRoomsCache();
      storage.setLastSyncOk(false);
      const filtered = applyFilter(cache, this.data.query);
      const totalSeats = cache.reduce((a, r) => a + r.capacity, 0);
      const emptySub = this.buildEmptySub(false, filtered.length, this.data.query);
      this.setData({
        rooms: cache,
        filtered,
        totalSeats,
        lastSyncOk: false,
        initialLoad: false,
        emptySub,
      });
    }
  },

  buildEmptySub(syncOk: boolean, filteredLen: number, query: string): string {
    const q = query.trim();
    if (q) {
      return '换个关键词试试';
    }
    if (filteredLen > 0) {
      return '';
    }
    return syncOk
      ? '点右下角 + 在服务端创建第一个房间'
      : '无法连接时请启动与 StudyRoomApp 同级的 server，或下拉重试';
  },

  onQueryInput(e: WechatMiniprogram.Input) {
    const query = e.detail.value || '';
    const filtered = applyFilter(this.data.rooms, query);
    const emptySub = this.buildEmptySub(this.data.lastSyncOk, filtered.length, query);
    this.setData({
      query,
      queryTrim: query.trim(),
      filtered,
      emptySub,
    });
  },

  onClearQuery() {
    const filtered = this.data.rooms;
    const emptySub = this.buildEmptySub(this.data.lastSyncOk, filtered.length, '');
    this.setData({ query: '', queryTrim: '', filtered, emptySub });
  },

  onOpenRoom(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string;
    if (!id) {
      return;
    }
    wx.navigateTo({ url: `/pages/seats/seats?roomId=${encodeURIComponent(id)}` });
  },

  onRoomLongPress(e: WechatMiniprogram.TouchEvent) {
    const id = e.currentTarget.dataset.id as string;
    const room = this.data.rooms.find(r => r.id === id);
    if (!room) {
      return;
    }
    wx.showActionSheet({
      itemList: ['重命名', '删除'],
      success: res => {
        if (res.tapIndex === 0) {
          this.setData({
            renameOpen: true,
            renameTargetId: room.id,
            renameName: room.name,
          });
        } else if (res.tapIndex === 1) {
          wx.showModal({
            title: '删除自习室',
            content: `确定删除「${room.name}」？`,
            confirmText: '删除',
            confirmColor: '#b91c1c',
            success: async r => {
              if (!r.confirm) {
                return;
              }
              try {
                await roomsApi.deleteRoomApi(room.id);
                const next = this.data.rooms.filter(x => x.id !== room.id);
                storage.setRoomsCache(next);
                storage.onRoomRemovedFromContext(room.id);
                const filtered = applyFilter(next, this.data.query);
                const totalSeats = next.reduce((a, x) => a + x.capacity, 0);
                const emptySub = this.buildEmptySub(this.data.lastSyncOk, filtered.length, this.data.query);
                this.setData({ rooms: next, filtered, totalSeats, emptySub });
              } catch {
                wx.showToast({ title: '删除失败', icon: 'none' });
              }
            },
          });
        }
      },
    });
  },

  onOpenCreate() {
    this.setData({ createOpen: true, draftName: '' });
  },

  onCloseCreate() {
    this.setData({ createOpen: false });
  },

  onDraftName(e: WechatMiniprogram.Input) {
    this.setData({ draftName: e.detail.value });
  },

  async onSubmitCreate() {
    try {
      const room = await roomsApi.createRoomApi(this.data.draftName || '未命名自习室');
      const next = [...this.data.rooms];
      const i = next.findIndex(r => r.id === room.id);
      if (i >= 0) {
        next[i] = room;
      } else {
        next.push(room);
      }
      storage.setRoomsCache(next);
      const filtered = applyFilter(next, this.data.query);
      const totalSeats = next.reduce((a, r) => a + r.capacity, 0);
      const emptySub = this.buildEmptySub(true, filtered.length, this.data.query);
      this.setData({
        rooms: next,
        filtered,
        totalSeats,
        createOpen: false,
        draftName: '',
        emptySub,
        lastSyncOk: true,
      });
    } catch {
      wx.showToast({ title: '创建失败，请检查服务', icon: 'none' });
    }
  },

  onCloseRename() {
    this.setData({ renameOpen: false, renameTargetId: '', renameName: '' });
  },

  onRenameName(e: WechatMiniprogram.Input) {
    this.setData({ renameName: e.detail.value });
  },

  async onSubmitRename() {
    const id = this.data.renameTargetId;
    const name = this.data.renameName.trim();
    if (!id || !name) {
      wx.showToast({ title: '名称不能为空', icon: 'none' });
      return;
    }
    try {
      const room = await roomsApi.renameRoomApi(id, name);
      const next = this.data.rooms.map(r => (r.id === room.id ? room : r));
      storage.setRoomsCache(next);
      const filtered = applyFilter(next, this.data.query);
      const emptySub = this.buildEmptySub(this.data.lastSyncOk, filtered.length, this.data.query);
      this.setData({
        rooms: next,
        filtered,
        renameOpen: false,
        renameTargetId: '',
        renameName: '',
        emptySub,
      });
    } catch {
      wx.showToast({ title: '重命名失败', icon: 'none' });
    }
  },

  onOnboardNext() {
    const idx = this.data.onboardIndex;
    if (idx < ONBOARD_STEPS.length - 1) {
      this.setData({ onboardIndex: idx + 1 });
      return;
    }
    storage.completeOnboarding();
    void pushProfileToServer();
    this.setData({ onboardingDone: true });
  },

  noop() {},

  onShareAppMessage() {
    return {
      title: '自习室 · 一起专注',
      path: '/pages/home/home',
    };
  },
});
