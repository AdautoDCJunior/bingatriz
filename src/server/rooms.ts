import { randomInt } from 'node:crypto';
import { type Filter, ObjectId, type UpdateFilter } from 'mongodb';
import { cardNumbers, isWinning } from '../shared/bingo.js';
import type { CreateRoomInput, MemberView, RoomState, RoomSummary, RoomView } from '../shared/types.js';
import { cardKey, generateCard } from './card-engine.js';
import { type Member, type Room, type User, members, rooms } from './db.js';
import { HttpError, isDuplicateKey } from './errors.js';

const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const CARD_ATTEMPTS = 200;
const CLAIM_ATTEMPTS = 5;

function randomCode() {
  return Array.from({ length: 6 }, () => CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]).join('');
}

async function findRoom(code: string) {
  const room = await rooms.findOne({ code: code.toUpperCase() });
  if (!room) throw new HttpError(404, 'Essa sala não existe. Confira o link.');
  return room;
}

function assertActive(room: Room) {
  if (room.status !== 'active') throw new HttpError(409, 'Essa sala já foi encerrada.');
}

async function findMember(room: Room, user: User) {
  const member = await members.findOne({ roomId: room._id, userId: user._id });
  if (!member) throw new HttpError(403, 'Você ainda não entrou nessa sala.');
  return member;
}

async function findHostedRoom(code: string, user: User) {
  const room = await findRoom(code);
  if (!room.hostId.equals(user._id)) throw new HttpError(403, 'Só quem criou a sala pode fazer isso.');
  assertActive(room);
  return room;
}

function assertInRange(room: Room, number: number) {
  if (number > room.totalNumbers) {
    throw new HttpError(400, `Essa sala vai de 1 a ${room.totalNumbers}.`);
  }
}

function validMarks(member: Member, drawn: number[]) {
  return member.marks.filter((number) => drawn.includes(number));
}

async function insertMember(room: Room, user: User, role: Member['role'], withCard: boolean) {
  for (let attempt = 0; attempt < CARD_ATTEMPTS; attempt++) {
    const card = withCard ? generateCard(room.totalNumbers) : null;
    if (card && isWinning(card, room.drawn, room.patterns)) continue;
    try {
      await members.insertOne({
        _id: new ObjectId(),
        roomId: room._id,
        userId: user._id,
        name: user.name,
        role,
        card,
        cardKey: card && cardKey(card),
        marks: [],
        joinedAt: new Date(),
      });
      return;
    } catch (error) {
      if (!isDuplicateKey(error) || !('cardKey' in error.keyPattern)) throw error;
    }
  }
  throw new HttpError(409, 'O jogo já está avançado demais para receber cartela nova. Entre só para acompanhar.');
}

export async function createRoom(user: User, input: CreateRoomInput) {
  const { hostPlays, ...settings } = input;
  const room: Room = {
    _id: new ObjectId(),
    code: randomCode(),
    ...settings,
    hostId: user._id,
    hostName: user.name,
    status: 'active',
    guestCount: 0,
    drawn: [],
    claims: [],
    version: 0,
    createdAt: new Date(),
    finishedAt: null,
  };
  await rooms.insertOne(room);
  await insertMember(room, user, 'host', hostPlays);
  return room.code;
}

export async function listRooms(user: User): Promise<RoomSummary[]> {
  const memberships = await members.find({ userId: user._id }).toArray();
  const roles = new Map(memberships.map((member) => [member.roomId.toHexString(), member.role]));
  const found = await rooms
    .find({ _id: { $in: memberships.map((member) => member.roomId) } })
    .sort({ status: 1, createdAt: -1 })
    .toArray();
  return found.map((room) => ({
    code: room.code,
    name: room.name,
    hostName: room.hostName,
    status: room.status,
    role: roles.get(room._id.toHexString())!,
    guestCount: room.guestCount,
    drawnCount: room.drawn.length,
    winners: room.claims.map((claim) => claim.name),
    createdAt: room.createdAt.toISOString(),
  }));
}

export async function joinRoom(code: string, user: User, asViewer: boolean) {
  const room = await findRoom(code);
  if (await members.findOne({ roomId: room._id, userId: user._id })) return;
  assertActive(room);

  const seat = await rooms.updateOne(
    { _id: room._id, status: 'active', guestCount: { $lt: room.maxGuests } },
    { $inc: { guestCount: 1, version: 1 } },
  );
  if (!seat.modifiedCount) throw new HttpError(409, 'A sala está cheia.');

  try {
    await insertMember(room, user, asViewer ? 'viewer' : 'player', !asViewer);
  } catch (error) {
    await rooms.updateOne({ _id: room._id }, { $inc: { guestCount: -1, version: 1 } });
    if (!isDuplicateKey(error)) throw error;
  }
}

async function changeRoom(room: Room, filter: Filter<Room>, update: UpdateFilter<Room>, options = {}) {
  const result = await rooms.updateOne(
    { _id: room._id, status: 'active', ...filter },
    { ...update, $inc: { version: 1 } },
    options,
  );
  return result.modifiedCount === 1;
}

export async function drawNumber(code: string, user: User, number: number) {
  const room = await findHostedRoom(code, user);
  assertInRange(room, number);
  if (!(await changeRoom(room, { drawn: { $ne: number } }, { $push: { drawn: number } }))) {
    throw new HttpError(409, `A pedra ${number} já saiu.`);
  }
}

async function dropInvalidClaims(roomId: ObjectId) {
  const room = await rooms.findOne({ _id: roomId });
  if (!room?.claims.length) return;
  const claimants = await members
    .find({ roomId, userId: { $in: room.claims.map((claim) => claim.userId) } })
    .toArray();
  const invalid = claimants
    .filter((member) => !member.card || !isWinning(member.card, validMarks(member, room.drawn), room.patterns))
    .map((member) => member.userId);
  if (invalid.length) {
    await changeRoom(room, {}, { $pull: { claims: { userId: { $in: invalid } } } });
  }
}

export async function replaceNumber(code: string, user: User, current: number, next: number) {
  const room = await findHostedRoom(code, user);
  assertInRange(room, next);
  const changed = await changeRoom(
    room,
    { $and: [{ drawn: current }, { drawn: { $ne: next } }] },
    { $set: { 'drawn.$[ball]': next } },
    { arrayFilters: [{ ball: current }] },
  );
  if (!changed) throw new HttpError(409, `Não deu para trocar: a pedra ${next} já saiu ou a ${current} não está na lista.`);
  await dropInvalidClaims(room._id);
}

export async function removeNumber(code: string, user: User, number: number) {
  const room = await findHostedRoom(code, user);
  if (!(await changeRoom(room, { drawn: number }, { $pull: { drawn: number } }))) {
    throw new HttpError(409, `A pedra ${number} não está na lista.`);
  }
  await dropInvalidClaims(room._id);
}

export async function markNumber(code: string, user: User, number: number, marked: boolean) {
  const room = await findRoom(code);
  assertActive(room);
  const member = await findMember(room, user);
  if (!member.card || !cardNumbers(member.card).includes(number)) {
    throw new HttpError(400, 'Esse número não está na sua cartela.');
  }
  if (marked && !room.drawn.includes(number)) throw new HttpError(409, `A pedra ${number} ainda não saiu.`);
  await members.updateOne(
    { _id: member._id },
    marked ? { $addToSet: { marks: number } } : { $pull: { marks: number } },
  );
}

export async function claimBingo(code: string, user: User) {
  for (let attempt = 0; attempt < CLAIM_ATTEMPTS; attempt++) {
    const room = await findRoom(code);
    assertActive(room);
    const member = await findMember(room, user);
    if (room.claims.some((claim) => claim.userId.equals(user._id))) return;
    if (!member.card || !isWinning(member.card, validMarks(member, room.drawn), room.patterns)) {
      throw new HttpError(409, 'Ainda não é bingo. Confira os números marcados.');
    }
    const claimed = await changeRoom(
      room,
      { version: room.version, 'claims.userId': { $ne: user._id } },
      {
        $push: {
          claims: { userId: user._id, name: user.name, drawnCount: room.drawn.length, claimedAt: new Date() },
        },
      },
    );
    if (claimed) return;
  }
  throw new HttpError(409, 'A sala mudou bem na hora. Aperte de novo!');
}

export async function finishRoom(code: string, user: User) {
  const room = await findHostedRoom(code, user);
  await changeRoom(room, {}, { $set: { status: 'finished', finishedAt: new Date() } });
}

function memberView(member: Member): MemberView {
  return {
    userId: member.userId.toHexString(),
    role: member.role,
    card: member.card,
    marks: member.marks,
  };
}

export async function roomSnapshot(code: string) {
  const room = await findRoom(code);
  const people = await members.find({ roomId: room._id }).sort({ joinedAt: 1 }).toArray();
  const claimed = new Set(room.claims.map((claim) => claim.userId.toHexString()));
  const ready = people.filter(
    (member) =>
      member.card &&
      !claimed.has(member.userId.toHexString()) &&
      isWinning(member.card, room.drawn, room.patterns),
  );
  const view: RoomView = {
    code: room.code,
    name: room.name,
    hostName: room.hostName,
    status: room.status,
    maxGuests: room.maxGuests,
    guestCount: room.guestCount,
    totalNumbers: room.totalNumbers,
    patterns: room.patterns,
    drawn: room.drawn,
    claims: room.claims.map(({ userId, name, drawnCount }) => ({
      userId: userId.toHexString(),
      name,
      drawnCount,
    })),
    people: people.map(({ name, role, card }) => ({ name, role, hasCard: card !== null })),
    readyCount: ready.length,
    version: room.version,
  };
  return { view, people, readyNames: ready.map((member) => member.name) };
}

export async function roomState(code: string, user: User): Promise<RoomState> {
  const { view, people, readyNames } = await roomSnapshot(code);
  const member = people.find((person) => person.userId.equals(user._id));
  if (!member) {
    const { name, hostName, status, maxGuests, guestCount, totalNumbers, patterns } = view;
    return {
      joined: false,
      invite: { code: view.code, name, hostName, status, maxGuests, guestCount, totalNumbers, patterns },
    };
  }
  return {
    joined: true,
    room: view,
    me: memberView(member),
    readyNames: member.role === 'host' ? readyNames : [],
  };
}
