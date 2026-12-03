import { useEffect, useRef, useState } from 'react';
import {
  Bookmark,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  Send,
  Trash2,
  Wand2,
} from 'lucide-react';
import {
  BUDGET_OPTIONS,
  OCCASION_OPTIONS,
  QUICK_INSPIRATIONS,
  SEASON_OPTIONS,
  STYLE_VIBE_OPTIONS,
} from '../data/stylistOptions';
import type {
  ColorSwatch,
  CuratedOutfit,
  QuickInspiration,
  StylistResult,
} from '../types/stylist';

interface StylistStudioProps {
  onSaveLook: (
    outfit: CuratedOutfit,
    occasion: string,
    season: string,
    budget: string,
    palette: ColorSwatch[]
  ) => void;
  savedLookTitles: Set<string>;
  savedCount: number;
  onOpenSaved: () => void;
  resetSignal: number;
}

const QUICK_REFINEMENTS = [
  'Swap heels for flats or loafers',
  'Make these looks more casual',
  'Lower the budget by 30%',
  'Use warmer earthy tones',
];

export function StylistStudio({
  onSaveLook,
  savedLookTitles,
  savedCount,
  onOpenSaved,
  resetSignal,
}: StylistStudioProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [photoMimeType, setPhotoMimeType] = useState<string | null>(null);
  const [styleVibes, setStyleVibes] = useState<string[]>([
    'Romantic Atelier',
    'Tailored Minimalist',
  ]);
  const [occasion, setOccasion] = useState<string>('Dinner Date');
  const [season, setSeason] = useState<string>('Autumn · Crisp');
  const [budget, setBudget] = useState<string>('$150 – $400');
  const [notes, setNotes] = useState<string>('');
  const [activePresetId, setActivePresetId] = useState<string | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isRefining, setIsRefining] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<StylistResult | null>(null);
  const [activeLookIndex, setActiveLookIndex] = useState<number>(0);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const [copiedLookList, setCopiedLookList] = useState<boolean>(false);
  const [refinementInput, setRefinementInput] = useState<string>('');

  useEffect(() => {
    if (resetSignal === 0) return;
    setPhotoPreview(null);
    setPhotoMimeType(null);
    setStyleVibes(['Romantic Atelier', 'Tailored Minimalist']);
    setOccasion('Dinner Date');
    setSeason('Autumn · Crisp');
    setBudget('$150 – $400');
    setNotes('');
    setActivePresetId(null);
    setResult(null);
    setErrorMessage(null);
    setRefinementInput('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  }, [resetSignal]);

  const handlePhotoSelect = (file: File | undefined) => {
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      setErrorMessage('Please choose a JPEG, PNG, or WebP image.');
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      setErrorMessage('Please choose an image smaller than 6 MB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
        setPhotoMimeType(file.type);
        setErrorMessage(null);
      }
    };
    reader.readAsDataURL(file);
  };

  const toggleVibe = (vibe: string) => {
    setStyleVibes((prev) => {
      if (prev.includes(vibe)) {
        return prev.length > 1 ? prev.filter((item) => item !== vibe) : prev;
      }
      return prev.length < 4 ? [...prev, vibe] : [...prev.slice(1), vibe];
    });
  };

  const runStylingRequest = async (payload: {
    vibes: string[];
    occ: string;
    sea: string;
    bud: string;
    userNotes: string;
    imgPreview: string | null;
    imgMime: string | null;
  }) => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/recommend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          photoBase64: payload.imgPreview ?? undefined,
          photoMimeType: payload.imgMime ?? undefined,
          styleVibes: payload.vibes,
          occasion: payload.occ,
          season: payload.sea,
          budget: payload.bud,
          notes: payload.userNotes,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to generate outfit recommendations.');
      }

      setResult(data as StylistResult);
      setActiveLookIndex(0);
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Something went wrong. Please try again.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    await runStylingRequest({
      vibes: styleVibes,
      occ: occasion,
      sea: season,
      bud: budget,
      userNotes: notes,
      imgPreview: photoPreview,
      imgMime: photoMimeType,
    });
  };

  const handleQuickInspiration = async (preset: QuickInspiration) => {
    setActivePresetId(preset.id);
    setStyleVibes(preset.styleVibes);
    setOccasion(preset.occasion);
    setSeason(preset.season);
    setBudget(preset.budget);
    setNotes(preset.notes);
    setErrorMessage(null);

    await runStylingRequest({
      vibes: preset.styleVibes,
      occ: preset.occasion,
      sea: preset.season,
      bud: preset.budget,
      userNotes: preset.notes,
      imgPreview: photoPreview,
      imgMime: photoMimeType,
    });
  };

  const handleRefine = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed || !result) return;

    setIsRefining(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/refine', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          currentResult: result,
          refinementPrompt: trimmed,
          occasion,
          season,
          budget,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Unable to update your outfits.');
      }

      setResult(data as StylistResult);
      setRefinementInput('');
    } catch (err: unknown) {
      setErrorMessage(
        err instanceof Error ? err.message : 'Unable to update outfits right now.'
      );
    } finally {
      setIsRefining(false);
    }
  };

  const handleCopyHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
      setCopiedHex(hex);
      setTimeout(() => {
        setCopiedHex((prev) => (prev === hex ? null : prev));
      }, 1500);
    } catch {
      // Clipboard unavailable
    }
  };

  const handleCopyCurrentLook = async (look: CuratedOutfit) => {
    const lines = [
      `${look.title} — ${look.occasion} (${look.estimatedTotal})`,
      look.vibeSummary,
      '',
      ...look.items.map(
        (item) => `- ${item.category}: ${item.piece} in ${item.colorName} (${item.estimatedPrice})`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedLookList(true);
      setTimeout(() => setCopiedLookList(false), 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  const currentLook = result?.outfits?.[activeLookIndex];

  return (
    <div id="top" className="lace-honeycomb-bg">
      <section className="max-w-7xl mx-auto px-6 pt-10 pb-8 border-b border-[#5C6327]/12">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <h1 className="font-display text-4xl sm:text-5xl font-semibold leading-[1.08] tracking-tight text-[#1E2014]">
              Personal Styling, Tailored to Your Wardrobe & Day
            </h1>
            <p className="text-base text-[#454934] leading-relaxed">
              Upload a photo or choose your style vibe, occasion, and budget to receive a flattering
              color palette and complete outfit combinations you can save or refine in seconds.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenSaved}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold bg-white border border-[#5C6327]/25 text-[#1E2014] rounded-md hover:bg-[#F7ECEA] transition-colors whitespace-nowrap shrink-0 self-start lg:self-auto tabular-nums"
          >
            <Bookmark className="w-3.5 h-3.5 text-[#5C6327]" aria-hidden="true" />
            <span>My Lookbook ({savedCount})</span>
          </button>
        </div>

        <div id="quick-picks" className="mt-8">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#54593E] mb-3">
            Quick Start Inspirations
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {QUICK_INSPIRATIONS.map((preset) => {
              const isSelected = activePresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  disabled={isLoading}
                  onClick={() => handleQuickInspiration(preset)}
                  className={`text-left p-4 rounded-xl border transition-colors ${
                    isSelected
                      ? 'bg-[#EEF5E6] border-[#5C6327] text-[#1E2014]'
                      : 'bg-white border-[#5C6327]/15 text-[#3F4230] hover:border-[#5C6327]/45 hover:bg-[#FBF8F6]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1E2014] truncate">
                      {preset.title}
                    </span>
                    <span className="text-[11px] font-mono text-[#5C6327] shrink-0">
                      {preset.budget}
                    </span>
                  </div>
                  <p className="text-xs text-[#54593E] mt-1 line-clamp-2 leading-relaxed">
                    {preset.subtitle}
                  </p>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section id="stylist-studio" className="max-w-7xl mx-auto px-6 py-10">
        <div className="grid lg:grid-cols-12 gap-8 items-start">
          <form
            onSubmit={handleSubmit}
            className="lg:col-span-5 bg-white border border-[#5C6327]/18 rounded-xl p-6 space-y-6"
          >
            <div className="flex items-center justify-between pb-4 border-b border-[#5C6327]/12">
              <h2 className="font-display text-2xl font-semibold text-[#1E2014]">
                Your Styling Brief
              </h2>
              <span className="text-xs text-[#54593E]">{occasion}</span>
            </div>

            <div>
              <label className="block text-sm font-semibold text-[#1E2014] mb-2">
                Photo for Color & Fit Matching (Optional)
              </label>

              {photoPreview ? (
                <div className="relative rounded-lg overflow-hidden border border-[#5C6327]/25 bg-[#F7ECEA]">
                  <img
                    src={photoPreview}
                    alt="Your uploaded outfit reference"
                    referrerPolicy="no-referrer"
                    className="w-full h-52 object-contain bg-[#F7ECEA]"
                  />
                  <div className="p-3 bg-white border-t border-[#5C6327]/15 flex items-center justify-between gap-3">
                    <span className="text-xs text-[#4A4E38]">Photo ready for color & fit matching</span>
                    <button
                      type="button"
                      onClick={() => {
                        setPhotoPreview(null);
                        setPhotoMimeType(null);
                        if (fileInputRef.current) fileInputRef.current.value = '';
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#8B3A40] hover:underline whitespace-nowrap shrink-0"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Remove</span>
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full border border-dashed border-[#5C6327]/35 rounded-lg p-5 text-center bg-[#FBF8F6] hover:bg-[#F7ECEA]/70 transition-colors"
                >
                  <ImagePlus className="w-6 h-6 text-[#5C6327] mx-auto mb-2" aria-hidden="true" />
                  <span className="block text-sm font-medium text-[#1E2014]">
                    Upload a selfie or mirror photo
                  </span>
                  <span className="block text-xs text-[#54593E] mt-1">
                    Natural daylight helps match skin undertone · Up to 6 MB
                  </span>
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                onChange={(e) => handlePhotoSelect(e.target.files?.[0])}
              />
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm font-semibold text-[#1E2014]">Style Vibe</label>
                <span className="text-xs text-[#54593E]">Pick 1–4</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {STYLE_VIBE_OPTIONS.map((vibe) => {
                  const selected = styleVibes.includes(vibe);
                  return (
                    <button
                      key={vibe}
                      type="button"
                      onClick={() => toggleVibe(vibe)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                        selected
                          ? 'bg-[#5C6327] text-white border-[#5C6327]'
                          : 'bg-[#FBF8F6] text-[#3F4230] border-[#5C6327]/20 hover:border-[#5C6327]/50'
                      }`}
                    >
                      {vibe}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-3">
              <div>
                <label htmlFor="occasion-select" className="block text-xs font-semibold text-[#1E2014] mb-1.5">
                  Occasion
                </label>
                <select
                  id="occasion-select"
                  value={occasion}
                  onChange={(e) => setOccasion(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-[#FBF8F6] border border-[#5C6327]/25 rounded-md text-[#1E2014]"
                >
                  {OCCASION_OPTIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="season-select" className="block text-xs font-semibold text-[#1E2014] mb-1.5">
                  Weather
                </label>
                <select
                  id="season-select"
                  value={season}
                  onChange={(e) => setSeason(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-[#FBF8F6] border border-[#5C6327]/25 rounded-md text-[#1E2014]"
                >
                  {SEASON_OPTIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="budget-select" className="block text-xs font-semibold text-[#1E2014] mb-1.5">
                  Budget
                </label>
                <select
                  id="budget-select"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full px-2.5 py-2 text-xs bg-[#FBF8F6] border border-[#5C6327]/25 rounded-md text-[#1E2014]"
                >
                  {BUDGET_OPTIONS.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label htmlFor="notes-input" className="block text-sm font-semibold text-[#1E2014] mb-1.5">
                Wardrobe Pieces, Fit & Comfort Notes
              </label>
              <textarea
                id="notes-input"
                rows={3}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="e.g., Style around my cream linen blazer, prefer flat shoes, modest neckline, or petite length..."
                className="w-full px-3 py-2.5 text-sm bg-[#FBF8F6] border border-[#5C6327]/25 rounded-md text-[#1E2014] leading-relaxed"
              />
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="p-3.5 rounded-md bg-[#FBF0EF] border border-[#9A4B53]/35 text-xs text-[#7D2C33] leading-relaxed flex items-center justify-between gap-3"
              >
                <span>{errorMessage}</span>
                <button
                  type="submit"
                  disabled={isLoading || isRefining}
                  className="px-3 py-1.5 text-[11px] font-semibold bg-white border border-[#9A4B53]/35 text-[#7D2C33] rounded hover:bg-[#F7ECEA] transition-colors whitespace-nowrap shrink-0"
                >
                  Try Again
                </button>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading || isRefining}
              className="w-full py-3 px-6 text-sm font-semibold bg-[#5C6327] text-white rounded-md hover:bg-[#49501D] disabled:opacity-60 transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Curating Your Outfits...</span>
                </>
              ) : (
                <>
                  <Wand2 className="w-4 h-4" aria-hidden="true" />
                  <span>Style My Outfits</span>
                </>
              )}
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border border-[#5C6327]/18 rounded-xl p-6 sm:p-8 min-h-[580px] flex flex-col justify-between">
            {!result && !isLoading && (
              <div className="my-auto py-14 text-center max-w-md mx-auto space-y-5">
                <div className="flex justify-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#5C6327]" />
                  <span className="w-5 h-5 rounded-full bg-[#E8C2BF]" />
                  <span className="w-5 h-5 rounded-full bg-[#DCE6CE]" />
                  <span className="w-5 h-5 rounded-full bg-[#E8F1F5]" />
                </div>
                <h2 className="font-display text-3xl font-semibold text-[#1E2014]">
                  Ready to Get Dressed
                </h2>
                <p className="text-sm text-[#4A4E38] leading-relaxed">
                  Fill out your styling brief or tap one of the Quick Start Inspirations above to
                  generate a custom 5-shade color palette and three complete outfits you can adjust
                  with follow-up feedback.
                </p>
              </div>
            )}

            {isLoading && (
              <div className="my-auto py-16 text-center space-y-4">
                <Loader2 className="w-8 h-8 text-[#5C6327] animate-spin mx-auto" aria-hidden="true" />
                <div className="font-display text-2xl font-semibold text-[#1E2014]">
                  Putting Your Looks Together...
                </div>
                <p className="text-sm text-[#54593E] max-w-sm mx-auto">
                  Matching flattering colors, seasonal layers, and pieces within your {budget} budget.
                </p>
              </div>
            )}

            {result && !isLoading && (
              <div className="space-y-8">
                <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#5C6327]/12">
                  <div>
                    <h2 className="font-display text-3xl font-semibold text-[#1E2014]">
                      Your Curated Looks
                    </h2>
                    <div className="text-xs text-[#54593E] mt-0.5">
                      {occasion} · {season} · {budget}
                    </div>
                  </div>
                </div>

                <div className="p-4 rounded-lg bg-[#F7ECEA]/75 border border-[#5C6327]/15 space-y-1.5">
                  <div className="text-xs font-semibold text-[#1E2014]">Stylist Notes for You</div>
                  <p className="text-xs text-[#3F4230] leading-relaxed">
                    {result.styleProfileSummary.undertoneAndColoring}{' '}
                    {result.styleProfileSummary.silhouetteFocus}
                  </p>
                  {result.styleProfileSummary.photoNote && (
                    <p className="text-xs text-[#54593E] leading-relaxed">
                      {result.styleProfileSummary.photoNote}
                    </p>
                  )}
                </div>

                <div>
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-sm font-semibold text-[#1E2014]">Your Color Palette</h3>
                    <span className="text-xs text-[#54593E]">Click a swatch to copy hex</span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                    {result.colorPalette.map((swatch) => (
                      <button
                        key={`${swatch.name}-${swatch.hex}`}
                        type="button"
                        onClick={() => handleCopyHex(swatch.hex)}
                        title={swatch.wearTip}
                        className="text-left rounded-lg border border-[#5C6327]/15 overflow-hidden bg-[#FBF8F6] hover:border-[#5C6327]/50 transition-colors"
                      >
                        <div
                          className="h-14 w-full border-b border-[#5C6327]/10"
                          style={{ backgroundColor: swatch.hex }}
                        />
                        <div className="p-2.5 space-y-0.5">
                          <div className="text-xs font-semibold text-[#1E2014] truncate">{swatch.name}</div>
                          <div className="text-[11px] text-[#54593E] truncate">{swatch.role}</div>
                          <div className="flex items-center gap-1 text-[11px] font-mono text-[#49501D] tabular-nums pt-0.5">
                            <span>{copiedHex === swatch.hex ? 'Copied' : swatch.hex}</span>
                            {copiedHex === swatch.hex ? (
                              <Check className="w-3 h-3" aria-hidden="true" />
                            ) : (
                              <Copy className="w-3 h-3 opacity-60" aria-hidden="true" />
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                </div>

                {result.outfits && result.outfits.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <h3 className="text-sm font-semibold text-[#1E2014]">Complete Outfits</h3>
                      <div className="flex items-center gap-1.5" role="tablist" aria-label="Curated outfits">
                        {result.outfits.map((outfit, idx) => (
                          <button
                            key={`${outfit.title}-${idx}`}
                            type="button"
                            role="tab"
                            aria-selected={activeLookIndex === idx}
                            onClick={() => setActiveLookIndex(idx)}
                            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                              activeLookIndex === idx
                                ? 'bg-[#5C6327] text-white'
                                : 'bg-[#FBF8F6] text-[#454934] border border-[#5C6327]/20 hover:bg-[#F3F4EC]'
                            }`}
                          >
                            Look 0{idx + 1}
                          </button>
                        ))}
                      </div>
                    </div>

                    {currentLook && (
                      <div className="rounded-xl border border-[#5C6327]/22 bg-[#FBF8F6] p-5 space-y-4">
                        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#5C6327]/12">
                          <div className="space-y-1 max-w-md">
                            <div className="text-xs font-medium text-[#5C6327]">
                              {currentLook.occasion}
                            </div>
                            <h4 className="font-display text-2xl font-semibold text-[#1E2014]">
                              {currentLook.title}
                            </h4>
                            <p className="text-sm text-[#3F4230]">{currentLook.vibeSummary}</p>
                          </div>

                          <div className="flex flex-wrap items-center gap-2.5">
                            <div className="text-right mr-1">
                              <div className="text-[11px] text-[#54593E]">Est. Total</div>
                              <div className="text-sm font-mono font-semibold text-[#1E2014] tabular-nums">
                                {currentLook.estimatedTotal}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={() => handleCopyCurrentLook(currentLook)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium bg-white border border-[#5C6327]/25 text-[#1E2014] rounded-md hover:bg-[#F7ECEA] transition-colors whitespace-nowrap shrink-0"
                            >
                              {copiedLookList ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-[#5C6327]" aria-hidden="true" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                                  <span>Copy List</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                onSaveLook(
                                  currentLook,
                                  occasion,
                                  season,
                                  budget,
                                  result.colorPalette
                                )
                              }
                              className={`inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-md border transition-colors whitespace-nowrap shrink-0 ${
                                savedLookTitles.has(currentLook.title)
                                  ? 'bg-[#EEF5E6] border-[#5C6327] text-[#3D411A]'
                                  : 'bg-[#5C6327] border-[#5C6327] text-white hover:bg-[#49501D]'
                              }`}
                            >
                              <Bookmark className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>
                                {savedLookTitles.has(currentLook.title) ? 'Saved' : 'Save Look'}
                              </span>
                            </button>
                          </div>
                        </div>

                        <div className="flex h-2 rounded-full overflow-hidden border border-black/10">
                          {currentLook.items.map((item, idx) => (
                            <div
                              key={`${item.piece}-${idx}`}
                              className="flex-1"
                              style={{ backgroundColor: item.colorHex }}
                              title={`${item.category}: ${item.colorName}`}
                            />
                          ))}
                        </div>

                        <div className="divide-y divide-[#5C6327]/12">
                          {currentLook.items.map((item) => (
                            <div
                              key={`${item.category}-${item.piece}`}
                              className="py-3 flex items-start justify-between gap-4"
                            >
                              <div className="flex items-start gap-3 min-w-0">
                                <span
                                  className="w-4 h-4 mt-0.5 rounded-full border border-black/15 shrink-0"
                                  style={{ backgroundColor: item.colorHex }}
                                  aria-hidden="true"
                                />
                                <div className="min-w-0 space-y-0.5">
                                  <div className="text-sm font-medium text-[#1E2014]">
                                    {item.piece}
                                  </div>
                                  <div className="text-xs text-[#54593E]">
                                    {item.category} · {item.colorName}
                                  </div>
                                  <div className="text-xs text-[#454934]">{item.fitNote}</div>
                                </div>
                              </div>
                              <div className="text-xs font-mono text-[#1E2014] tabular-nums shrink-0 pt-0.5">
                                {item.estimatedPrice}
                              </div>
                            </div>
                          ))}
                        </div>

                        <div className="pt-3 border-t border-[#5C6327]/12 text-xs text-[#454934] leading-relaxed">
                          <span className="font-semibold text-[#1E2014]">How to wear it:</span>{' '}
                          {currentLook.stylingTip}
                        </div>
                      </div>
                    )}

                    <div className="rounded-xl border border-[#5C6327]/18 bg-[#FBF8F6] p-4 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <label
                          htmlFor="refine-input"
                          className="text-xs font-semibold text-[#1E2014]"
                        >
                          Want to tweak anything? Ask your stylist
                        </label>
                        {isRefining && (
                          <span className="inline-flex items-center gap-1.5 text-xs text-[#5C6327]">
                            <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                            <span>Updating looks...</span>
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {QUICK_REFINEMENTS.map((suggestion) => (
                          <button
                            key={suggestion}
                            type="button"
                            disabled={isRefining}
                            onClick={() => handleRefine(suggestion)}
                            className="px-2.5 py-1 text-[11px] font-medium bg-white border border-[#5C6327]/20 text-[#3F4230] rounded-md hover:border-[#5C6327]/50 hover:bg-[#F7ECEA]/60 transition-colors disabled:opacity-50"
                          >
                            {suggestion}
                          </button>
                        ))}
                      </div>

                      <div className="flex gap-2">
                        <input
                          id="refine-input"
                          type="text"
                          value={refinementInput}
                          disabled={isRefining}
                          onChange={(e) => setRefinementInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleRefine(refinementInput);
                            }
                          }}
                          placeholder="e.g., Swap the dress in Look 2 for tailored wide-leg trousers..."
                          className="flex-1 px-3 py-2 text-xs bg-white border border-[#5C6327]/25 rounded-md text-[#1E2014]"
                        />
                        <button
                          type="button"
                          disabled={isRefining || !refinementInput.trim()}
                          onClick={() => handleRefine(refinementInput)}
                          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-[#5C6327] text-white rounded-md hover:bg-[#49501D] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0"
                        >
                          <Send className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>Update</span>
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div>
                  <h3 className="text-sm font-semibold text-[#1E2014] mb-3">
                    Fit & Fabric Recommendations
                  </h3>
                  <div className="grid sm:grid-cols-3 gap-3">
                    {result.stylingNotes.map((tip) => (
                      <div
                        key={tip.title}
                        className="p-4 rounded-lg bg-[#FBF8F6] border border-[#5C6327]/15 space-y-1.5"
                      >
                        <div className="font-display text-lg font-semibold text-[#1E2014]">
                          {tip.title}
                        </div>
                        <p className="text-xs text-[#3F4230] leading-relaxed">{tip.guidance}</p>
                        <p className="text-[11px] text-[#5C6327] font-medium pt-1">
                          Look for: {tip.fabrics}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
