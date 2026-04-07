"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reconcileMySeat = reconcileMySeat;
const storage = require('./storage');
/** 根据服务端座位与 deviceId 同步「我的座位」本地记录 */
function reconcileMySeat(roomId, room, deviceId) {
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
