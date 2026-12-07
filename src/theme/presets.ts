import { BackgroundPreset, GradientPreset } from './types';

export const DEFAULT_GRADIENT_ID = 'ocean_blue';

export const GRADIENT_PRESETS: GradientPreset[] = [
  {
    id: 'ocean_blue',
    name: 'Ocean Blue',
    from: '#2563EB',
    to: '#06B6D4',
    gradient: 'linear-gradient(135deg, #2563EB 0%, #06B6D4 100%)',
  },
  {
    id: 'purple_dream',
    name: 'Purple Dream',
    from: '#7C3AED',
    to: '#EC4899',
    gradient: 'linear-gradient(135deg, #7C3AED 0%, #EC4899 100%)',
  },
  {
    id: 'fresh_green',
    name: 'Fresh Green',
    from: '#059669',
    to: '#A3E635',
    gradient: 'linear-gradient(135deg, #059669 0%, #A3E635 100%)',
  },
  {
    id: 'sunset_orange',
    name: 'Sunset Orange',
    from: '#F97316',
    to: '#F43F5E',
    gradient: 'linear-gradient(135deg, #F97316 0%, #F43F5E 100%)',
  },
  {
    id: 'slate_dark',
    name: 'Slate Dark',
    from: '#334155',
    to: '#64748B',
    gradient: 'linear-gradient(135deg, #334155 0%, #64748B 100%)',
  },
  {
    id: 'warm_brown',
    name: 'Warm Brown',
    from: '#78350F',
    to: '#D6A56D',
    gradient: 'linear-gradient(135deg, #78350F 0%, #D6A56D 100%)',
  },
];

export const THEME_COLOR_PALETTES = [
  { name: 'Indigo Enterprise', color: '#6366f1', description: 'Modern, balanced and professional' },
  { name: 'Royal Violet', color: '#722ed1', description: 'Creative, elegant and bold' },
  { name: 'Tech Azure', color: '#0ea5e9', description: 'Crisp, high-tech and clean' },
  { name: 'Emerald Growth', color: '#10b981', description: 'Dynamic, financial and fresh' },
  { name: 'Amber Sunset', color: '#f59e0b', description: 'Warm, engaging and active' },
  { name: 'Crimson Executive', color: '#ef4444', description: 'Authoritative, vibrant and sharp' },
  { name: 'Slate Minimal', color: '#475569', description: 'Understated, neutral and focused' },
];

export const BACKGROUND_PRESETS: BackgroundPreset[] = [
  {
    id: 'mesh_aurora',
    name: 'Cyber Aurora',
    url: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=2000&auto=format&fit=crop',
    preview: 'https://images.unsplash.com/photo-1550684848-fac1c5b4e853?q=80&w=240&auto=format&fit=crop',
  },
  {
    id: 'deep_space',
    name: 'Deep Slate Cosmos',
    url: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=2000&auto=format&fit=crop',
    preview: 'https://images.unsplash.com/photo-1506703719100-a0f3a48c0f86?q=80&w=240&auto=format&fit=crop',
  },
  {
    id: 'geometric_mesh',
    name: 'Architectural Flow',
    url: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=2000&auto=format&fit=crop',
    preview: 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?q=80&w=240&auto=format&fit=crop',
  },
  {
    id: 'gradient_glow',
    name: 'Prism Horizon',
    url: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=2000&auto=format&fit=crop',
    preview: 'https://images.unsplash.com/photo-1579546929518-9e396f3cc809?q=80&w=240&auto=format&fit=crop',
  },
];
