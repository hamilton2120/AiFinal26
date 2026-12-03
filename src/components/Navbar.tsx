interface NavbarProps {
  savedCount: number;
  onOpenSaved: () => void;
  onResetSession: () => void;
}

export function Navbar({ savedCount, onOpenSaved, onResetSession }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 bg-[#FBF8F6]/92 backdrop-blur-md border-b border-[#5C6327]/15">
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-2xl font-semibold tracking-tight text-[#1E2014] whitespace-nowrap shrink-0"
        >
          Wearable Art
        </a>

        <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#4A4E38]">
          <a
            href="#stylist-studio"
            className="hover:text-[#1E2014] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            Style Studio
          </a>
          <a
            href="#quick-picks"
            className="hover:text-[#1E2014] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0"
          >
            Quick Picks
          </a>
          <button
            type="button"
            onClick={onOpenSaved}
            className="hover:text-[#1E2014] underline-offset-4 hover:underline transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            My Lookbook ({savedCount})
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onResetSession}
            className="px-4 py-2 text-xs font-semibold tracking-wide bg-[#5C6327] text-white rounded-md hover:bg-[#49501D] transition-colors whitespace-nowrap shrink-0"
          >
            New Styling
          </button>
        </div>
      </div>
    </header>
  );
}
