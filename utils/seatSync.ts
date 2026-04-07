import type { Seat } from './models';
import * as storage from './storage';

/** 根据服务端座位与 deviceId 同步「我的座位」本地记录 */
export function reconcileMySeat(roomId: string, room: { seats: Seat[] }, deviceId: string): void {
  const mine = room.seats.find(
    s =>
      s.occupiedBy === deviceId && (s.status === 'occupied' || s.status === 'away'),
  );
  if (mine) {
    storage.setSeatForRoom(roomId, mine.id);
  } else {
    storage.setSeatForRoom(roomId, null);
  }
}
