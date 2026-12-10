// Loader for per-game PC system requirements (min / recommended).
// Data lives in game-specs.json keyed by games.slug; recommended is null
// when the game has no official recommended tier (lightweight titles).
import specsData from "./game-specs.json";

export interface SpecEntry {
  os: string;
  cpu: string;
  ram: string;
  gpu: string;
  storage: string;
}

export interface GameSpecs {
  minimum: SpecEntry;
  recommended: SpecEntry | null;
}

const raw = specsData as unknown as Record<string, GameSpecs | undefined>;

export function getGameSpecsBySlug(slug: string): GameSpecs | null {
  return raw[slug] ?? null;
}
