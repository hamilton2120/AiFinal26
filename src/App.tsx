import { useEffect, useMemo, useState } from 'react';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { SavedLookbookDrawer } from './components/SavedLookbookDrawer';
import { StylistStudio } from './components/StylistStudio';
import type { ColorSwatch, CuratedOutfit, SavedOutfit } from './types/stylist';

const STORAGE_KEY = 'wearable_art_saved_looks_v1';

export default function App() {
  const [savedOutfits, setSavedOutfits] = useState<SavedOutfit[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? (parsed as SavedOutfit[]) : [];
    } catch {
      return [];
    }
  });
  const [isLookbookOpen, setIsLookbookOpen] = useState<boolean>(false);
  const [resetSignal, setResetSignal] = useState<number>(0);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(savedOutfits));
    } catch {
      // Storage unavailable
    }
  }, [savedOutfits]);

  const savedLookTitles = useMemo(
    () => new Set(savedOutfits.map((entry) => entry.outfit.title)),
    [savedOutfits]
  );

  const handleSaveLook = (
    outfit: CuratedOutfit,
    occasion: string,
    season: string,
    budget: string,
    palette: ColorSwatch[]
  ) => {
    setSavedOutfits((prev) => {
      const exists = prev.some((item) => item.outfit.title === outfit.title);
      if (exists) {
        return prev.filter((item) => item.outfit.title !== outfit.title);
      }
      const next: SavedOutfit = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        savedAt: new Date().toLocaleDateString(),
        occasion,
        season,
        budget,
        outfit,
        palette,
      };
      return [next, ...prev];
    });
  };

  const handleRemoveOutfit = (id: string) => {
    setSavedOutfits((prev) => prev.filter((item) => item.id !== id));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FBF8F6] text-[#1E2014]">
      <Navbar
        savedCount={savedOutfits.length}
        onOpenSaved={() => setIsLookbookOpen(true)}
        onResetSession={() => setResetSignal((prev) => prev + 1)}
      />

      <main className="flex-1">
        <StylistStudio
          onSaveLook={handleSaveLook}
          savedLookTitles={savedLookTitles}
          savedCount={savedOutfits.length}
          onOpenSaved={() => setIsLookbookOpen(true)}
          resetSignal={resetSignal}
        />
      </main>

      <Footer onOpenSaved={() => setIsLookbookOpen(true)} />

      <SavedLookbookDrawer
        isOpen={isLookbookOpen}
        onClose={() => setIsLookbookOpen(false)}
        savedOutfits={savedOutfits}
        onRemoveOutfit={handleRemoveOutfit}
        onClearAll={() => setSavedOutfits([])}
      />
    </div>
  );
}
