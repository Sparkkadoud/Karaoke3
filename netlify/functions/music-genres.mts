import { randomUUID } from 'node:crypto';
import { asc, eq } from 'drizzle-orm';
import { db } from '../../db/index.js';
import { hasAdminSession } from '../../db/admin-session.js';
import { musicGenres } from '../../db/schema.js';

declare const Netlify: {
  env: { get(name: string): string | undefined };
};

export const config = { path: '/api/music-genres' };

const headers = { 'Cache-Control': 'no-store' };
const fields = { id: musicGenres.id, name: musicGenres.name };

function errorResponse(status: number, message: string) {
  return Response.json({ message }, { status, headers });
}

export default async function handleMusicGenres(request: Request): Promise<Response> {
  const { method } = request;
  if (!['GET', 'POST', 'PATCH', 'DELETE'].includes(method)) {
    return new Response(null, { status: 405, headers: { ...headers, Allow: 'GET, POST, PATCH, DELETE' } });
  }

  try {
    if (method === 'GET') {
      const genres = await db.select(fields).from(musicGenres).orderBy(asc(musicGenres.name));
      return Response.json(genres, { headers });
    }

    const url = new URL(request.url);
    const origin = request.headers.get('origin');
    if (origin && origin !== url.origin) return errorResponse(403, 'Pedido não autorizado.');
    if (!await hasAdminSession(request, Netlify.env.get('KARAOKE_ADMIN_PASSWORD'))) {
      return errorResponse(401, 'A sessão terminou. Volta a iniciar sessão.');
    }

    const id = url.searchParams.get('id') ?? '';
    if (method !== 'POST' && !id) return errorResponse(400, 'Indica o estilo a alterar.');

    if (method === 'DELETE') {
      const [deleted] = await db.delete(musicGenres).where(eq(musicGenres.id, id)).returning({ id: musicGenres.id });
      return deleted ? new Response(null, { status: 204, headers }) : errorResponse(404, 'Este estilo já não existe.');
    }

    const body = await request.json().catch(() => null);
    const name = typeof body?.name === 'string' ? body.name.normalize('NFC').trim().replace(/\s+/g, ' ') : '';
    if (!name || name.length > 60 || /[\p{Cc}\p{Cf}]/u.test(name)) {
      return errorResponse(400, 'Introduz um nome válido com até 60 caracteres.');
    }
    const nameKey = name.toLocaleLowerCase('pt-PT');

    if (method === 'POST') {
      const [genre] = await db.insert(musicGenres).values({ id: randomUUID(), name, nameKey }).returning(fields);
      return Response.json(genre, { status: 201, headers });
    }

    const [genre] = await db.update(musicGenres).set({ name, nameKey })
      .where(eq(musicGenres.id, id)).returning(fields);
    return genre ? Response.json(genre, { headers }) : errorResponse(404, 'Este estilo já não existe.');
  } catch (error) {
    const cause = error instanceof Error && error.cause ? error.cause : error;
    if (typeof cause === 'object' && cause !== null && 'code' in cause && cause.code === '23505') {
      return errorResponse(409, 'Já existe um estilo com esse nome.');
    }
    return errorResponse(503, 'Os estilos estão temporariamente indisponíveis.');
  }
}
