import { z } from 'zod';
import type {
  ExternalMemoryFact,
  ExternalMemoryProvider,
  ExternalMemoryScope,
} from '../../ports/external-memory.ts';
import type { HonchoMemoryConfig } from '../../shared/external-memory.ts';

const timeoutMs = 10_000;
const searchSchema = z.array(
  z.object({
    id: z.string(),
    content: z.string(),
    created_at: z.string().nullable().optional(),
  }),
);

export function createHonchoMemory(config: HonchoMemoryConfig): ExternalMemoryProvider {
  const base = config.url.replace(/\/+$/, '');
  const workspace = encodeURIComponent(config.workspace);
  const headers: Record<string, string> = {
    'content-type': 'application/json',
    authorization: `Bearer ${config.apiKey}`,
  };
  const peerOf = (scope: ExternalMemoryScope) =>
    config.peer ?? `nod-${scope.ownerId.toLowerCase()}`;
  async function request(path: string, init: RequestInit = {}) {
    const response = await fetch(`${base}${path}`, {
      ...init,
      headers: { ...headers, ...((init.headers as Record<string, string>) ?? {}) },
      redirect: 'error',
      signal: AbortSignal.any([
        AbortSignal.timeout(timeoutMs),
        ...(init.signal ? [init.signal] : []),
      ]),
    });
    if (!response.ok) throw new Error(`Honcho request failed with status ${response.status}.`);
    return response;
  }
  return {
    name: 'honcho',
    async recall(query, scope, signal) {
      const response = await request(
        `/v3/workspaces/${workspace}/peers/${encodeURIComponent(peerOf(scope))}/search`,
        { method: 'POST', body: JSON.stringify({ query, limit: 10 }), signal },
      );
      const messages = searchSchema.parse(await response.json());
      return messages.map((message): ExternalMemoryFact => ({
        provider: 'honcho',
        text: message.content,
        source: `honcho:${message.id}`,
        at: message.created_at ?? null,
      }));
    },
    async retain(fact, scope, signal) {
      await request(
        `/v3/workspaces/${workspace}/sessions/${encodeURIComponent(config.session)}/messages`,
        {
          method: 'POST',
          body: JSON.stringify({
            messages: [{ content: fact.text, peer_id: peerOf(scope) }],
          }),
          signal,
        },
      );
    },
    async health() {
      try {
        return (await request(`/v3/workspaces/${workspace}`)).ok;
      } catch {
        return false;
      }
    },
  };
}
