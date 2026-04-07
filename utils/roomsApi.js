"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.fetchRooms = fetchRooms;
exports.fetchRoomById = fetchRoomById;
exports.createRoomApi = createRoomApi;
exports.renameRoomApi = renameRoomApi;
exports.deleteRoomApi = deleteRoomApi;
exports.claimSeatApi = claimSeatApi;
exports.releaseSeatApi = releaseSeatApi;
exports.awaySeatApi = awaySeatApi;
exports.backSeatApi = backSeatApi;
const http_1 = require('./http');
function fetchRooms() {
  return http_1.requestJson('/api/rooms');
}
function fetchRoomById(id) {
  return http_1.requestJson(`/api/rooms/${encodeURIComponent(id)}`);
}
function createRoomApi(name, rows, cols) {
  return http_1.requestJson('/api/rooms', 'POST', {
    name,
    rows,
    cols,
  });
}
function renameRoomApi(id, name) {
  return http_1.requestJson(`/api/rooms/${encodeURIComponent(id)}`, 'PATCH', {
    name,
  });
}
function deleteRoomApi(id) {
  return http_1.requestJson(`/api/rooms/${encodeURIComponent(id)}`, 'DELETE', {});
}
function claimSeatApi(roomId, seatId, deviceId) {
  return http_1
    .requestJson(`/api/rooms/${encodeURIComponent(roomId)}/claim`, 'POST', { seatId, deviceId })
    .then(r => r.room);
}
function releaseSeatApi(roomId, seatId, deviceId) {
  return http_1
    .requestJson(`/api/rooms/${encodeURIComponent(roomId)}/release`, 'POST', { seatId, deviceId })
    .then(r => r.room);
}
function awaySeatApi(roomId, seatId, deviceId) {
  return http_1
    .requestJson(`/api/rooms/${encodeURIComponent(roomId)}/away`, 'POST', { seatId, deviceId })
    .then(r => r.room);
}
function backSeatApi(roomId, seatId, deviceId) {
  return http_1
    .requestJson(`/api/rooms/${encodeURIComponent(roomId)}/back`, 'POST', { seatId, deviceId })
    .then(r => r.room);
}
