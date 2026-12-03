export interface ColorSwatch {
  name: string;
  hex: string;
  role: string;
  wearTip: string;
}

export interface StylingTip {
  title: string;
  guidance: string;
  fabrics: string;
}

export interface OutfitPiece {
  category: string;
  piece: string;
  colorName: string;
  colorHex: string;
  estimatedPrice: string;
  fitNote: string;
}

export interface CuratedOutfit {
  title: string;
  vibeSummary: string;
  occasion: string;
  estimatedTotal: string;
  stylingTip: string;
  items: OutfitPiece[];
}

export interface StyleProfileSummary {
  undertoneAndColoring: string;
  silhouetteFocus: string;
  photoNote: string;
}

export interface StylistResult {
  styleProfileSummary: StyleProfileSummary;
  colorPalette: ColorSwatch[];
  stylingNotes: StylingTip[];
  outfits: CuratedOutfit[];
}

export interface SavedOutfit {
  id: string;
  savedAt: string;
  occasion: string;
  budget: string;
  season: string;
  outfit: CuratedOutfit;
  palette: ColorSwatch[];
}

export interface QuickInspiration {
  id: string;
  title: string;
  subtitle: string;
  styleVibes: string[];
  occasion: string;
  season: string;
  budget: string;
  notes: string;
}
