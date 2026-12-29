import { createHash, timingSafeEqual } from 'node:crypto';
import { createAdminSession } from '../../db/admin-session.js';

declare const Netlify: {
  env: { get(name: string): string | undefined };
};

export const config = { path: '/api/admin-login' };

export default async function adminLogin(request: Request): Promise<Response> {
  const headers = { 'Cache-Control': 'no-store' };
  if (request.method !== 'POST') {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'POST' } });
  }
  const origin = request.headers.get('origin');
  if (origin && origin !== new URL(request.url).origin) return new Response(null, { status: 403, headers });

  const expectedPassword = Netlify.env.get('KARAOKE_ADMIN_PASSWORD');
  if (!expectedPassword) return new Response(null, { status: 503, headers });

  const body = await request.json().catch(() => null);
  const password = body?.password;
  if (typeof password !== 'string' || !password) {
    return new Response(null, { status: 400, headers });
  }

  const submitted = createHash('sha256').update(password).digest();
  const expected = createHash('sha256').update(expectedPassword).digest();
  if (!timingSafeEqual(submitted, expected)) return new Response(null, { status: 401, headers });

  try {
    const sessionCookie = await createAdminSession(expectedPassword);
    return new Response(null, { status: 204, headers: { ...headers, 'Set-Cookie': sessionCookie } });
  } catch {
    return new Response(null, { status: 503, headers });
  }
}
