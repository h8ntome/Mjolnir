import type { FastifyInstance } from 'fastify';
import type { Pool } from 'pg';
import { z } from 'zod';
import { accessCookie } from './access.ts';

const claimInput = z.object({ name: z.string().trim().min(1).max(80).optional() }).strict();

export function registerFirstRun(
  app: FastifyInstance,
  options: {
    pool: Pool;
    ownerId: string;
    port: number;
    key: string;
    secureCookie: boolean;
  },
) {
  const { pool, ownerId } = options;
  async function available() {
    try {
      const result = await pool.query<{ available: boolean }>(
        `SELECT NOT (EXISTS(SELECT 1 FROM account_settings WHERE owner_id=$1) OR EXISTS(SELECT 1 FROM threads WHERE owner_id=$1)) AS available`,
        [ownerId],
      );
      return result.rows[0]?.available === true;
    } catch {
      return false;
    }
  }
  app.get('/api/first-run', async (_request, reply) => {
    reply.header('cache-control', 'no-store');
    return { available: await available() };
  });
  app.post('/api/first-run', { bodyLimit: 4096 }, async (request, reply) => {
    const input = claimInput.parse(request.body ?? {});
    if (!(await available()))
      return reply.code(409).send({ error: 'This instance is already set up.' });
    const result = await pool.query(
      'INSERT INTO account_settings (owner_id, display_name) VALUES ($1,$2) ON CONFLICT (owner_id) DO NOTHING',
      [ownerId, input.name ?? null],
    );
    if (result.rowCount !== 1)
      return reply.code(409).send({ error: 'This instance is already set up.' });
    return reply
      .header(
        'Set-Cookie',
        `${accessCookie(options.port)}=${options.key}; Path=/; HttpOnly; SameSite=Strict; Max-Age=34560000${options.secureCookie ? '; Secure' : ''}`,
      )
      .code(204)
      .send();
  });
}
