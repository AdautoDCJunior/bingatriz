import { parseCookie } from 'cookie';
import type { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ObjectId } from 'mongodb';
import type { UserView } from '../shared/types.js';
import { config } from './config.js';
import { type User, users } from './db.js';
import { HttpError, isDuplicateKey } from './errors.js';

const COOKIE = 'bingatriz_session';
const SESSION_DAYS = 180;

export function normalizePhone(value: string) {
  const digits = value.replace(/\D/g, '');
  const local = digits.length > 11 && digits.startsWith('55') ? digits.slice(2) : digits;
  if (!/^[1-9]\d{9,10}$/.test(local)) {
    throw new HttpError(400, 'Informe o telefone com DDD.');
  }
  return local;
}

export function userView(user: User): UserView {
  return { id: user._id.toHexString(), name: user.name };
}

export async function login(phone: string) {
  const user = await users.findOne({ phone: normalizePhone(phone) });
  if (!user) throw new HttpError(404, 'Ainda não existe cadastro com esse telefone.');
  return user;
}

export async function register(name: string, phone: string) {
  const user: User = {
    _id: new ObjectId(),
    name,
    phone: normalizePhone(phone),
    createdAt: new Date(),
  };
  try {
    await users.insertOne(user);
  } catch (error) {
    if (isDuplicateKey(error)) throw new HttpError(409, 'Esse telefone já tem cadastro. É só entrar.');
    throw error;
  }
  return user;
}

const cookieOptions = { httpOnly: true, sameSite: 'lax', secure: config.secureCookie } as const;

export function startSession(res: Response, user: User) {
  const token = jwt.sign({}, config.sessionSecret, {
    subject: user._id.toHexString(),
    expiresIn: `${SESSION_DAYS}d`,
  });
  res.cookie(COOKIE, token, { ...cookieOptions, maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000 });
}

export function endSession(res: Response) {
  res.clearCookie(COOKIE, cookieOptions);
}

export async function userFromCookie(header: string | undefined) {
  const token = parseCookie(header ?? '')[COOKIE];
  if (!token) return null;
  try {
    const { sub } = jwt.verify(token, config.sessionSecret, { algorithms: ['HS256'] });
    return await users.findOne({ _id: new ObjectId(String(sub)) });
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError) return null;
    throw error;
  }
}

export async function currentUser(req: Request) {
  const user = await userFromCookie(req.headers.cookie);
  if (!user) throw new HttpError(401, 'Entre com o seu telefone para continuar.');
  return user;
}
