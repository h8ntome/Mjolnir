export interface HindsightMemoryConfig {
  url: string;
  apiKey?: string;
  bank?: string;
  tags: string[];
}

export interface HonchoMemoryConfig {
  url: string;
  apiKey: string;
  workspace: string;
  peer?: string;
  session: string;
}

export interface ExternalMemorySettings {
  hindsight?: HindsightMemoryConfig;
  honcho?: HonchoMemoryConfig;
}
