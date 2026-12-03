import type { QuickInspiration } from '../types/stylist';

export const STYLE_VIBE_OPTIONS = [
  'Romantic Atelier',
  'Tailored Minimalist',
  'Classic Heritage',
  'Modern Streetwear',
  'Monochrome Chic',
  'Bohemian Linen',
  'Smart Casual',
  'Evening Glamour',
];

export const OCCASION_OPTIONS = [
  'Dinner Date',
  'Work & Presentations',
  'Wedding Guest',
  'Gallery Opening',
  'Weekend Casual',
  'Cocktail Party',
  'Travel & Resort',
];

export const SEASON_OPTIONS = [
  'Spring · Mild',
  'Summer · Warm',
  'Autumn · Crisp',
  'Winter · Layered',
];

export const BUDGET_OPTIONS = [
  'Under $150',
  '$150 – $400',
  '$400 – $1,000',
  '$1,000+ Luxury',
];

export const QUICK_INSPIRATIONS: QuickInspiration[] = [
  {
    id: 'autumn-gallery',
    title: 'Autumn Gallery Night',
    subtitle: 'Olive tailoring, blush silk & comfortable block heels',
    styleVibes: ['Romantic Atelier', 'Tailored Minimalist'],
    occasion: 'Gallery Opening',
    season: 'Autumn · Crisp',
    budget: '$150 – $400',
    notes: 'Natural breathable fabrics, relaxed drape, and walkable heels for standing all evening.',
  },
  {
    id: 'creative-office',
    title: 'Creative Office Presentation',
    subtitle: 'Relaxed architectural layers with clean sneakers',
    styleVibes: ['Monochrome Chic', 'Smart Casual'],
    occasion: 'Work & Presentations',
    season: 'Spring · Mild',
    budget: '$400 – $1,000',
    notes: 'Polished yet effortless; prefer structured outerwear over soft knitwear and minimalist footwear.',
  },
  {
    id: 'garden-wedding',
    title: 'Outdoor Garden Wedding',
    subtitle: 'Botanical tones, fluid movement & light shawl',
    styleVibes: ['Classic Heritage', 'Bohemian Linen'],
    occasion: 'Wedding Guest',
    season: 'Summer · Warm',
    budget: '$150 – $400',
    notes: 'Mid-calf length, grass-friendly wedges or flats, and airy fabrics that stay cool in sunlight.',
  },
  {
    id: 'weekend-brunch',
    title: 'Weekend Market & Brunch',
    subtitle: 'Effortless denim, crisp poplin & vintage accents',
    styleVibes: ['Smart Casual', 'Modern Streetwear'],
    occasion: 'Weekend Casual',
    season: 'Spring · Mild',
    budget: 'Under $150',
    notes: 'Easy mix-and-match basics with one statement accessory and comfortable walking shoes.',
  },
];
