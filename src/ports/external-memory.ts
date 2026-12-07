export interface ExternalMemoryScope {
  ownerId: string;
}

export interface ExternalMemoryFact {
  provider: string;
  text: string;
  source: string | null;
  at: string | null;
}

export interface ExternalMemoryProvider {
  name: string;
  recall(
    query: string,
    scope: ExternalMemoryScope,
    signal?: AbortSignal,
  ): Promise<ExternalMemoryFact[]>;
  retain(
    fact: { text: string; at: string | null },
    scope: ExternalMemoryScope,
    signal?: AbortSignal,
  ): Promise<void>;
  health(): Promise<boolean>;
}
