export type RoomStatus = 'lobby' | 'drawn' | 'closed';

export interface Room {
  id: string;
  code: string;
  name: string;
  venue: string;
  event_at: string;
  gift_budget: string;
  status: RoomStatus;
  pass_phone_mode: boolean;
  allow_all_scores: boolean;
  created_by: string;
  created_at: string;
}

export interface RoomPreview {
  id: string;
  code: string;
  name: string;
  status: RoomStatus;
}

export interface Member {
  id: string;
  room_id: string;
  user_id: string;
  display_name: string;
  is_host: boolean;
  joined_at: string;
}

export interface Exclusion {
  id: string;
  room_id: string;
  member_a: string;
  member_b: string;
  created_at: string;
}

export interface Chit {
  id: string;
  room_id: string;
  position: number;
  picked_by: string | null;
  picked_at: string | null;
}

export interface Game {
  id: string;
  room_id: string;
  name: string;
  created_at: string;
}

export interface Score {
  id: string;
  room_id: string;
  game_id: string;
  member_id: string;
  points: number;
  note: string;
  created_by: string;
  created_at: string;
}

export interface LeaderboardEntry {
  room_id: string;
  member_id: string;
  display_name: string;
  is_host: boolean;
  total_points: number;
  rank: number;
}

export interface Photo {
  id: string;
  room_id: string;
  member_id: string;
  storage_path: string;
  thumb_path: string;
  created_at: string;
}

export interface CreateRoomResult {
  ok: boolean;
  error?: string;
  room_id?: string;
  code?: string;
  member_id?: string;
}

export interface JoinOrRecoverResult {
  ok: boolean;
  error?: string;
  recovered?: boolean;
  room_id?: string;
  code?: string;
  member_id?: string;
  is_host?: boolean;
}

export interface RevealGifteeResult {
  ok: boolean;
  error?: string;
  giftee_name?: string;
  gift_budget?: string;
}
