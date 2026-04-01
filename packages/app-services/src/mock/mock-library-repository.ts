import type { LibraryRepository } from "../contracts/library-repository";
import type {
  FootprintDefinition,
  FootprintSearchResult,
  SymbolDefinition,
  SymbolSearchResult,
} from "@ecu-demo/shared-types";
import { cloneDeep, type MockStore } from "./store";

export class MockLibraryRepository implements LibraryRepository {
  public constructor(private readonly store: MockStore) {}

  public async searchSymbols(query: string): Promise<SymbolSearchResult[]> {
    const normalizedQuery = normalize(query);

    return cloneDeep(
      this.store.symbols
        .filter((symbol) => matches(symbol.name, symbol.tags ?? [], normalizedQuery))
        .map<SymbolSearchResult>((symbol) => ({
          id: symbol.id,
          name: symbol.name,
          description: symbol.description,
          tags: symbol.tags ?? [],
        })),
    );
  }

  public async searchFootprints(query: string): Promise<FootprintSearchResult[]> {
    const normalizedQuery = normalize(query);

    return cloneDeep(
      this.store.footprints
        .filter((footprint) => matches(footprint.name, footprint.tags ?? [], normalizedQuery))
        .map<FootprintSearchResult>((footprint) => ({
          id: footprint.id,
          name: footprint.name,
          description: footprint.description,
          tags: footprint.tags ?? [],
        })),
    );
  }

  public async getSymbol(id: string): Promise<SymbolDefinition | null> {
    const symbol = this.store.symbols.find((item) => item.id === id);
    return symbol ? cloneDeep(symbol) : null;
  }

  public async getFootprint(id: string): Promise<FootprintDefinition | null> {
    const footprint = this.store.footprints.find((item) => item.id === id);
    return footprint ? cloneDeep(footprint) : null;
  }
}

function matches(name: string, tags: string[], normalizedQuery: string): boolean {
  if (!normalizedQuery) {
    return true;
  }

  const haystack = `${name} ${tags.join(" ")}`.toLowerCase();
  return haystack.includes(normalizedQuery);
}

function normalize(value: string): string {
  return value.trim().toLowerCase();
}
