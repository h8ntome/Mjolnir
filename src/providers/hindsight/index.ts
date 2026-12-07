import { z } from 'zod';
import type {
  ExternalMemoryFact,
  ExternalMemoryProvider,
  ExternalMemoryScope,
} from '../../ports/external-memory.ts';
import type { HindsightMemoryConfig } from '../../shared/external-memory.ts';

const timeoutMs = 10_000;
const recallSchema = z.object({
  results: z
    .array(
      z.object({
        id: z.string().optional(),
        text: z.string(),
        mentioned_at: z.string().nullable().optional(),
      }),
    )
    .default([]),
});

export function createHindsightMemory(config: HindsightMemoryConfig): ExternalMemoryProvider {
  const base = config.url.replace(/\/+$/, '');
  const headers: Record<string, string> = { 'content-type': 'application/json' };
  if (config.apiKey) headers.authorization = `Bearer ${config.apiKey}`;
  const bankOf = (scope: ExternalMemoryScope) =>
    config.bank ?? `nod-${scope.ownerId.toLowerCase()}`;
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
    if (!response.ok) throw new Error(`Hindsight request failed with status ${response.status}.`);
    return response;
  }
  return {
    name: 'hindsight',
    async recall(query, scope, signal) {
      const response = await request(
        `/v1/default/banks/${encodeURIComponent(bankOf(scope))}/memories/recall`,
        { method: 'POST', body: JSON.stringify({ query }), signal },
      );
      const { results } = recallSchema.parse(await response.json());
      return results.map((result): ExternalMemoryFact => ({
        provider: 'hindsight',
        text: result.text,
        source: result.id ? `hindsight:${result.id}` : null,
        at: result.mentioned_at ?? null,
      }));
    },
    async retain(fact, scope, signal) {
      await request(`/v1/default/banks/${encodeURIComponent(bankOf(scope))}/memories`, {
        method: 'POST',
        body: JSON.stringify({
          items: [
            {
              content: fact.text,
              context: 'nod memory note',
              ...(fact.at ? { timestamp: fact.at } : {}),
              ...(config.tags.length ? { tags: config.tags } : {}),
            },
          ],
        }),
        signal,
      });
    },
    async health() {
      try {
        return (await request('/v1/default/banks')).ok;
      } catch {
        return false;
      }
    },
  };
}
