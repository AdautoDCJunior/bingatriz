import { MongoClient, type ObjectId } from 'mongodb';
import type { Card, Pattern } from '../shared/bingo.js';
import type { Role, RoomStatus } from '../shared/types.js';
import { config } from './config.js';

export interface User {
  _id: ObjectId;
  name: string;
  phone: string;
  createdAt: Date;
}

export interface Claim {
  userId: ObjectId;
  name: string;
  drawnCount: number;
  claimedAt: Date;
}

export interface Room {
  _id: ObjectId;
  code: string;
  name: string;
  hostId: ObjectId;
  hostName: string;
  status: RoomStatus;
  maxGuests: number;
  guestCount: number;
  totalNumbers: number;
  patterns: Pattern[];
  drawn: number[];
  claims: Claim[];
  version: number;
  createdAt: Date;
  finishedAt: Date | null;
}

export interface Member {
  _id: ObjectId;
  roomId: ObjectId;
  userId: ObjectId;
  name: string;
  role: Role;
  card: Card | null;
  cardKey: string | null;
  marks: number[];
  joinedAt: Date;
}

export const client = new MongoClient(config.mongoUrl);
const db = client.db();

export const users = db.collection<User>('users');
export const rooms = db.collection<Room>('rooms');
export const members = db.collection<Member>('members');

export async function connect() {
  await client.connect();
  await users.createIndex({ phone: 1 }, { unique: true });
  await rooms.createIndex({ code: 1 }, { unique: true });
  await members.createIndex({ roomId: 1, userId: 1 }, { unique: true });
  await members.createIndex({ userId: 1 });
  await members.createIndex(
    { roomId: 1, cardKey: 1 },
    { unique: true, partialFilterExpression: { cardKey: { $type: 'string' } } },
  );
}
