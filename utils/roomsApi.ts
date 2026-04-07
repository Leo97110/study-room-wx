import type { StudyRoom } from './models';
import { requestJson } from './http';

export function fetchRooms(): Promise<StudyRoom[]> {
  return requestJson<StudyRoom[]>('/api/rooms');
}

export function fetchRoomById(id: string): Promise<StudyRoom> {
  return requestJson<StudyRoom>(`/api/rooms/${encodeURIComponent(id)}`);
}

export function createRoomApi(
  name: string,
  rows?: number,
  cols?: number,
): Promise<StudyRoom> {
  return requestJson<StudyRoom>('/api/rooms', 'POST', {
    name,
    rows,
    cols,
  });
}

export function renameRoomApi(id: string, name: string): Promise<StudyRoom> {
  return requestJson<StudyRoom>(`/api/rooms/${encodeURIComponent(id)}`, 'PATCH', {
    name,
  });
}

export function deleteRoomApi(id: string): Promise<void> {
  return requestJson<void>(`/api/rooms/${encodeURIComponent(id)}`, 'DELETE', {});
}

export function claimSeatApi(
  roomId: string,
  seatId: string,
  deviceId: string,
): Promise<StudyRoom> {
  return requestJson<{ room: StudyRoom }>(
    `/api/rooms/${encodeURIComponent(roomId)}/claim`,
    'POST',
    { seatId, deviceId },
  ).then(r => r.room);
}

export function releaseSeatApi(
  roomId: string,
  seatId: string,
  deviceId: string,
): Promise<StudyRoom> {
  return requestJson<{ room: StudyRoom }>(
    `/api/rooms/${encodeURIComponent(roomId)}/release`,
    'POST',
    { seatId, deviceId },
  ).then(r => r.room);
}

export function awaySeatApi(
  roomId: string,
  seatId: string,
  deviceId: string,
): Promise<StudyRoom> {
  return requestJson<{ room: StudyRoom }>(
    `/api/rooms/${encodeURIComponent(roomId)}/away`,
    'POST',
    { seatId, deviceId },
  ).then(r => r.room);
}

export function backSeatApi(
  roomId: string,
  seatId: string,
  deviceId: string,
): Promise<StudyRoom> {
  return requestJson<{ room: StudyRoom }>(
    `/api/rooms/${encodeURIComponent(roomId)}/back`,
    'POST',
    { seatId, deviceId },
  ).then(r => r.room);
}
