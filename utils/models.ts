/** 与 RN / 服务端对齐的数据结构 */

export type SeatStatus = 'empty' | 'occupied' | 'away';

export interface Seat {
  id: string;
  row: number;
  col: number;
  status: SeatStatus;
  occupiedBy?: string | null;
}

export interface StudyRoom {
  id: string;
  name: string;
  capacity: number;
  currentCount: number;
  seats: Seat[];
}

export function isRoomFull(room: StudyRoom): boolean {
  return room.currentCount >= room.capacity;
}
