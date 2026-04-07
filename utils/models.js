"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.isRoomFull = isRoomFull;
/** 与 RN / 服务端对齐的数据结构 */
function isRoomFull(room) {
  return room.currentCount >= room.capacity;
}
