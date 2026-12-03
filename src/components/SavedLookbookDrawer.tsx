import { Bookmark, Check, Copy, Trash2, X } from 'lucide-react';
import { useState } from 'react';
import type { SavedOutfit } from '../types/stylist';

interface SavedLookbookDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  savedOutfits: SavedOutfit[];
  onRemoveOutfit: (id: string) => void;
  onClearAll: () => void;
}

export function SavedLookbookDrawer({
  isOpen,
  onClose,
  savedOutfits,
  onRemoveOutfit,
  onClearAll,
}: SavedLookbookDrawerProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCopyShoppingList = async (entry: SavedOutfit) => {
    const lines = [
      `${entry.outfit.title} (${entry.occasion} · ${entry.season})`,
      `Estimated Total: ${entry.outfit.estimatedTotal}`,
      '',
      ...entry.outfit.items.map(
        (item) => `- ${item.category}: ${item.piece} (${item.colorName}) — ${item.estimatedPrice}`
      ),
    ];
    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedId(entry.id);
      setTimeout(() => {
        setCopiedId((prev) => (prev === entry.id ? null : prev));
      }, 1800);
    } catch {
      // Clipboard unavailable
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-black/35 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="My Lookbook"
    >
      <div className="w-full max-w-md bg-[#FBF8F6] h-full border-l border-[#5C6327]/20 flex flex-col justify-between overflow-hidden">
        <div className="px-6 py-5 bg-white border-b border-[#5C6327]/15 flex items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-semibold text-[#1E2014]">
              My Lookbook
            </h2>
            <p className="text-xs text-[#54593E] tabular-nums">
              {savedOutfits.length} saved {savedOutfits.length === 1 ? 'outfit' : 'outfits'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close lookbook"
            className="p-2 rounded-md text-[#454934] hover:bg-[#F7ECEA] transition-colors"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {savedOutfits.length === 0 ? (
            <div className="text-center py-16 space-y-3">
              <Bookmark className="w-7 h-7 text-[#5C6327]/60 mx-auto" aria-hidden="true" />
              <p className="font-display text-2xl text-[#1E2014]">Your lookbook is empty</p>
              <p className="text-xs text-[#54593E] max-w-xs mx-auto leading-relaxed">
                Tap Save Look on any styled outfit to keep it here for shopping or getting dressed later.
              </p>
            </div>
          ) : (
            savedOutfits.map((entry) => (
              <article
                key={entry.id}
                className="bg-white border border-[#5C6327]/18 rounded-xl p-4 space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-[11px] text-[#5C6327] font-medium">
                      {entry.occasion} · {entry.season} · {entry.budget}
                    </div>
                    <h3 className="font-display text-xl font-semibold text-[#1E2014]">
                      {entry.outfit.title}
                    </h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveOutfit(entry.id)}
                    aria-label={`Remove ${entry.outfit.title}`}
                    className="p-1.5 text-[#8B3A40] hover:bg-[#FBF0EF] rounded-md transition-colors"
                  >
                    <Trash2 className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="flex items-center gap-1.5">
                  {entry.palette.slice(0, 5).map((c) => (
                    <span
                      key={`${entry.id}-${c.hex}`}
                      className="w-5 h-5 rounded-full border border-black/10"
                      style={{ backgroundColor: c.hex }}
                      title={`${c.name} (${c.hex})`}
                    />
                  ))}
                  <span className="ml-auto text-xs font-mono text-[#1E2014] tabular-nums">
                    {entry.outfit.estimatedTotal}
                  </span>
                </div>

                <ul className="space-y-1.5 text-xs text-[#3F4230] pt-2 border-t border-[#5C6327]/10">
                  {entry.outfit.items.map((item) => (
                    <li key={`${entry.id}-${item.piece}`} className="flex justify-between gap-2">
                      <span className="truncate">{item.piece}</span>
                      <span className="font-mono text-[#54593E] tabular-nums shrink-0">
                        {item.estimatedPrice}
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="pt-2 border-t border-[#5C6327]/10 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={() => handleCopyShoppingList(entry)}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#5C6327] hover:underline"
                  >
                    {copiedId === entry.id ? (
                      <>
                        <Check className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Shopping List Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>Copy Shopping List</span>
                      </>
                    )}
                  </button>
                </div>
              </article>
            ))
          )}
        </div>

        {savedOutfits.length > 0 && (
          <div className="p-5 bg-white border-t border-[#5C6327]/15 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onClearAll}
              className="text-xs font-medium text-[#8B3A40] hover:underline"
            >
              Clear Lookbook
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold bg-[#5C6327] text-white rounded-md hover:bg-[#49501D] transition-colors"
            >
              Done
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
