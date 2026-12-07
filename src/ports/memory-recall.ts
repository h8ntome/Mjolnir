import type { MemoryNote } from '../shared/memory.ts';
import type { ExternalMemoryFact } from './external-memory.ts';

export interface ExternalMemoryRecall {
  provider: string;
  facts: ExternalMemoryFact[];
}

export interface MemoryBrief {
  mode: 'personalize' | 'recall' | 'aggregate';
  facts: MemoryNote[];
  messages: Array<{
    id: string;
    role: string;
    text: string;
    at: string;
    shortened: boolean;
  }>;
  searches: Array<{
    query: string;
    totalMatches: number;
    complete: boolean;
    nextCursor: string | null;
  }>;
  truncated?: boolean;
  external?: ExternalMemoryRecall[];
}
