import { logFailure } from './failure-log.ts';
import type { ExternalMemoryProvider, ExternalMemoryScope } from '../ports/external-memory.ts';
import type { ExternalMemoryRecall } from '../ports/memory-recall.ts';
import type {
  ExternalMemorySettings,
  HindsightMemoryConfig,
  HonchoMemoryConfig,
} from '../shared/external-memory.ts';

export function externalMemorySettings(
  env: Record<string, string | undefined>,
): ExternalMemorySettings {
  const hindsightUrl = env.NOD_MEMORY_HINDSIGHT_URL?.trim();
  const honchoUrl = env.NOD_MEMORY_HONCHO_URL?.trim();
  const hindsight: HindsightMemoryConfig | undefined = hindsightUrl
    ? {
        url: hindsightUrl,
        ...(env.NOD_MEMORY_HINDSIGHT_API_KEY && { apiKey: env.NOD_MEMORY_HINDSIGHT_API_KEY }),
        ...(env.NOD_MEMORY_HINDSIGHT_BANK && { bank: env.NOD_MEMORY_HINDSIGHT_BANK }),
        tags: (env.NOD_MEMORY_HINDSIGHT_TAGS ?? '')
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
      }
    : undefined;
  const honcho: HonchoMemoryConfig | undefined =
    honchoUrl && env.NOD_MEMORY_HONCHO_API_KEY && env.NOD_MEMORY_HONCHO_WORKSPACE
      ? {
          url: honchoUrl,
          apiKey: env.NOD_MEMORY_HONCHO_API_KEY,
          workspace: env.NOD_MEMORY_HONCHO_WORKSPACE,
          ...(env.NOD_MEMORY_HONCHO_PEER && { peer: env.NOD_MEMORY_HONCHO_PEER }),
          session: env.NOD_MEMORY_HONCHO_SESSION?.trim() || 'nod-memory',
        }
      : undefined;
  return { ...(hindsight && { hindsight }), ...(honcho && { honcho }) };
}

const recallTimeoutMs = 5_000;
const retainTimeoutMs = 10_000;
const healthTtlMs = 60_000;
const maxFacts = 8;
const maxFactChars = 500;
const maxQueryChars = 2_000;

export interface ExternalMemory {
  recall(
    query: string,
    scope: ExternalMemoryScope,
    signal?: AbortSignal,
  ): Promise<ExternalMemoryRecall[]>;
  retain(notes: Array<{ text: string; at: string | null }>, scope: ExternalMemoryScope): void;
}

export function createExternalMemory(providers: ExternalMemoryProvider[]): ExternalMemory {
  const health = new Map<string, { ok: boolean; until: number }>();
  async function healthy(provider: ExternalMemoryProvider) {
    const cached = health.get(provider.name);
    if (cached && cached.until > Date.now()) return cached.ok;
    let ok = false;
    try {
      ok = await provider.health();
    } catch (error) {
      logFailure('external_memory_health_failed', error, { provider: provider.name });
    }
    health.set(provider.name, { ok, until: Date.now() + healthTtlMs });
    return ok;
  }
  return {
    async recall(query, scope, signal) {
      const bounded = query.trim().slice(0, maxQueryChars);
      if (!bounded) return [];
      const results = await Promise.all(
        providers.map(async (provider): Promise<ExternalMemoryRecall | undefined> => {
          if (!(await healthy(provider))) return undefined;
          try {
            const facts = (
              await provider.recall(
                bounded,
                scope,
                AbortSignal.any([
                  ...(signal ? [signal] : []),
                  AbortSignal.timeout(recallTimeoutMs),
                ]),
              )
            )
              .slice(0, maxFacts)
              .map((fact) => ({ ...fact, text: fact.text.slice(0, maxFactChars) }))
              .filter((fact) => fact.text.trim());
            return facts.length ? { provider: provider.name, facts } : undefined;
          } catch (error) {
            logFailure('external_memory_recall_failed', error, { provider: provider.name });
            return undefined;
          }
        }),
      );
      return results.filter((result): result is ExternalMemoryRecall => Boolean(result));
    },
    retain(notes, scope) {
      for (const provider of providers) {
        void (async () => {
          if (!(await healthy(provider))) return;
          for (const note of notes)
            await provider.retain(note, scope, AbortSignal.timeout(retainTimeoutMs));
        })().catch((error) =>
          logFailure('external_memory_retain_failed', error, { provider: provider.name }),
        );
      }
    },
  };
}
