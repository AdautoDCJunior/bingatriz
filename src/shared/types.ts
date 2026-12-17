import type { Card, Pattern } from './bingo.js';

export type RoomStatus = 'active' | 'finished';
export type Role = 'host' | 'player' | 'viewer';

export interface UserView {
  id: string;
  name: string;
}

export interface ClaimView {
  userId: string;
  name: string;
  drawnCount: number;
}

export interface RoomView {
  code: string;
  name: string;
  hostName: string;
  status: RoomStatus;
  maxGuests: number;
  guestCount: number;
  totalNumbers: number;
  patterns: Pattern[];
  drawn: number[];
  claims: ClaimView[];
  people: { name: string; role: Role; hasCard: boolean }[];
  readyCount: number;
  version: number;
}

export interface MemberView {
  userId: string;
  role: Role;
  card: Card | null;
  marks: number[];
}

export interface InviteView {
  code: string;
  name: string;
  hostName: string;
  status: RoomStatus;
  maxGuests: number;
  guestCount: number;
  totalNumbers: number;
  patterns: Pattern[];
}

export type RoomState =
  | { joined: false; invite: InviteView }
  | { joined: true; room: RoomView; me: MemberView; readyNames: string[] };

export interface RoomSummary {
  code: string;
  name: string;
  hostName: string;
  status: RoomStatus;
  role: Role;
  guestCount: number;
  drawnCount: number;
  winners: string[];
  createdAt: string;
}

export interface CreateRoomInput {
  name: string;
  maxGuests: number;
  totalNumbers: number;
  patterns: Pattern[];
  hostPlays: boolean;
}
