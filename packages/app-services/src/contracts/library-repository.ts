import type {
  FootprintDefinition,
  FootprintSearchResult,
  SymbolDefinition,
  SymbolSearchResult,
} from "@ecu-demo/shared-types";

export interface LibraryRepository {
  searchSymbols(query: string): Promise<SymbolSearchResult[]>;
  searchFootprints(query: string): Promise<FootprintSearchResult[]>;
  getSymbol(id: string): Promise<SymbolDefinition | null>;
  getFootprint(id: string): Promise<FootprintDefinition | null>;
}
