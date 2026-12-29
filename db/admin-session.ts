import { createHmac, randomBytes } from 'node:crypto';
import { and, eq, gt, lte } from 'drizzle-orm';
import { db } from './index.js';
import { adminSessions } from './schema.js';

const cookieName = '__Host-karaoke-admin';
const sessionDuration = 8 * 60 * 60;

function hashToken(token: string, password: string) {
  return createHmac('sha256', password).update(token).digest('hex');
}

export async function createAdminSession(password: string) {
  const token = randomBytes(32).toString('hex');
  const now = new Date();
  await db.delete(adminSessions).where(lte(adminSessions.expiresAt, now));
  await db.insert(adminSessions).values({
    tokenHash: hashToken(token, password),
    expiresAt: new Date(now.getTime() + sessionDuration * 1000),
  });
  return `${cookieName}=${token}; Path=/; Max-Age=${sessionDuration}; HttpOnly; Secure; SameSite=Strict`;
}

export async function hasAdminSession(request: Request, password: string | undefined) {
  const cookie = request.headers.get('cookie');
  const token = cookie?.split(';').map(part => part.trim())
    .find(part => part.startsWith(`${cookieName}=`))?.slice(cookieName.length + 1);
  if (!password || !token || !/^[0-9a-f]{64}$/.test(token)) return false;

  const [session] = await db.select({ tokenHash: adminSessions.tokenHash }).from(adminSessions).where(and(
    eq(adminSessions.tokenHash, hashToken(token, password)),
    gt(adminSessions.expiresAt, new Date()),
  ));
  return Boolean(session);
}
