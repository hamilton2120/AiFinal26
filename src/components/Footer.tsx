interface FooterProps {
  onOpenSaved: () => void;
}

export function Footer({ onOpenSaved }: FooterProps) {
  return (
    <footer className="bg-[#FBF8F6] border-t border-[#5C6327]/15 py-10">
      <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div className="space-y-1">
          <div className="font-display text-2xl font-semibold text-[#1E2014]">Wearable Art</div>
          <p className="text-xs text-[#54593E]">
            Personal Wardrobe & Color Styling · Tailored to your photo, occasion, and budget
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-6 text-xs font-medium text-[#454934]">
          <a href="#stylist-studio" className="hover:text-[#1E2014] hover:underline underline-offset-4">
            Style Studio
          </a>
          <a href="#quick-picks" className="hover:text-[#1E2014] hover:underline underline-offset-4">
            Quick Picks
          </a>
          <button
            type="button"
            onClick={onOpenSaved}
            className="text-[#5C6327] font-semibold hover:underline underline-offset-4"
          >
            My Lookbook
          </button>
        </div>
      </div>
    </footer>
  );
}
