import * as storage from '../../utils/storage';
import * as roomsApi from '../../utils/roomsApi';
import { reconcileMySeat } from '../../utils/seatSync';
import { isRoomFull, type Seat, type StudyRoom } from '../../utils/models';
import { ApiError } from '../../utils/http';

type SeatView = Seat & { isMine: boolean; isMineAway: boolean };

function computeLayout(room: StudyRoom): { rows: number; cellSize: number } {
  if (!room.seats.length) {
    return { rows: 0, cellSize: 40 };
  }
  const maxR = Math.max(...room.seats.map(s => s.row));
  const maxC = Math.max(...room.seats.map(s => s.col));
  const c = maxC + 1;
  const sys = wx.getSystemInfoSync();
  const w = sys.windowWidth || 375;
  const horizontalPad = 24 * 2 + 32 * 2;
  const gap = 4;
  const cs = Math.min(52, Math.floor((w - horizontalPad - gap * c) / c));
  return { rows: maxR + 1, cellSize: Math.max(36, cs) };
}

function buildGrid(room: StudyRoom, deviceId: string | null): SeatView[][] {
  const { rows } = computeLayout(room);
  const grid: SeatView[][] = [];
  for (let r = 0; r < rows; r++) {
    const rowSeats = room.seats
      .filter(s => s.row === r)
      .sort((a, b) => a.col - b.col)
      .map(s => {
        const isMine = Boolean(
          deviceId && s.occupiedBy === deviceId && s.status !== 'empty',
        );
        const isMineAway = Boolean(isMine && s.status === 'away');
        return { ...s, isMine, isMineAway };
      });
    grid.push(rowSeats);
  }
  return grid;
}

Page({
  data: {
    roomId: '',
    room: null as StudyRoom | null,
    grid: [] as SeatView[][],
    cellSize: 40,
    hasMine: false,
    fullHint: '',
  },

  onLoad(options: { roomId?: string }) {
    const roomId = options.roomId ? decodeURIComponent(options.roomId) : '';
    this.setData({ roomId });
  },

  onShow() {
    if (!this.data.roomId) {
      return;
    }
    void this.refreshRoom();
  },

  onPullDownRefresh() {
    void this.refreshRoom().finally(() => wx.stopPullDownRefresh());
  },

  applyRoom(room: StudyRoom, deviceId: string) {
    const { cellSize } = computeLayout(room);
    const grid = buildGrid(room, deviceId);
    const hasMine = room.seats.some(
      s =>
        s.occupiedBy === deviceId &&
        (s.status === 'occupied' || s.status === 'away'),
    );
    const fullHint = isRoomFull(room) ? ' · 已满' : '';
    wx.setNavigationBarTitle({ title: room.name });
    this.setData({ room, grid, cellSize, hasMine, fullHint });
  },

  async refreshRoom() {
    const { roomId } = this.data;
    if (!roomId) {
      return;
    }
    const deviceId = storage.ensureDeviceId();
    try {
      const full = await roomsApi.fetchRoomById(roomId);
      this.applyRoom(full, deviceId);
      reconcileMySeat(roomId, full, deviceId);
      storage.setLastFocusRoom(full.id, full.name);
      const cache = storage.getRoomsCache();
      const idx = cache.findIndex(r => r.id === full.id);
      if (idx >= 0) {
        cache[idx] = full;
      } else {
        cache.push(full);
      }
      storage.setRoomsCache(cache);
    } catch {
      const hit = storage.getRoomsCache().find(r => r.id === roomId);
      if (hit) {
        this.applyRoom(hit, deviceId);
      }
    }
  },

  onOpenFocus() {
    const room = this.data.room;
    if (!room) {
      return;
    }
    storage.setLastFocusRoom(room.id, room.name);
    wx.switchTab({ url: '/pages/focus/focus' });
  },

  onShareAppMessage() {
    const room = this.data.room;
    const roomId = this.data.roomId;
    return {
      title: room ? `来「${room.name}」一起自习` : '自习室',
      path: `/pages/seats/seats?roomId=${encodeURIComponent(roomId)}`,
    };
  },

  async onSeatTap(e: WechatMiniprogram.TouchEvent) {
    const seatId = e.currentTarget.dataset.seatId as string;
    const room = this.data.room;
    if (!room || !seatId) {
      return;
    }
    const seat = room.seats.find(s => s.id === seatId);
    if (!seat) {
      return;
    }
    const deviceId = storage.ensureDeviceId();

    const mine = seat.occupiedBy === deviceId && seat.status !== 'empty';

    if (mine) {
      const itemList =
        seat.status === 'occupied' ? ['设为暂离', '离座'] : ['回座', '离座'];
      wx.showActionSheet({
        itemList,
        success: async res => {
          try {
            if (seat.status === 'occupied') {
              if (res.tapIndex === 0) {
                const next = await roomsApi.awaySeatApi(room.id, seat.id, deviceId);
                this.applyRoom(next, deviceId);
              } else {
                const next = await roomsApi.releaseSeatApi(room.id, seat.id, deviceId);
                this.applyRoom(next, deviceId);
                storage.setSeatForRoom(room.id, null);
              }
            } else if (res.tapIndex === 0) {
              const next = await roomsApi.backSeatApi(room.id, seat.id, deviceId);
              this.applyRoom(next, deviceId);
            } else {
              const next = await roomsApi.releaseSeatApi(room.id, seat.id, deviceId);
              this.applyRoom(next, deviceId);
              storage.setSeatForRoom(room.id, null);
            }
          } catch {
            wx.showToast({ title: '操作失败', icon: 'none' });
          }
        },
      });
      return;
    }

    if (seat.status === 'empty') {
      try {
        const next = await roomsApi.claimSeatApi(room.id, seat.id, deviceId);
        this.applyRoom(next, deviceId);
        storage.setSeatForRoom(room.id, seat.id);
      } catch (err) {
        let msg = '入座失败';
        if (err instanceof ApiError && err.status === 409) {
          msg = '该座位不可用，或你已在其他座位入座';
        }
        wx.showToast({ title: msg, icon: 'none' });
        void this.refreshRoom();
      }
      return;
    }

    if (seat.status === 'away') {
      wx.showToast({ title: '该座位同学暂离，请另选空位', icon: 'none' });
      return;
    }

    wx.showToast({ title: '该座位已被占用', icon: 'none' });
  },
});
