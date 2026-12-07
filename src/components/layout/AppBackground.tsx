import React from 'react';
import { useThemeStore, ThemeStoreState } from '../../store/themeStore';
import { GRADIENT_PRESETS } from '../../theme/presets';

export const AppBackground: React.FC = () => {
  const bgImage = useThemeStore((s: ThemeStoreState) => s.bgImage);
  const bgGradientEnabled = useThemeStore((s: ThemeStoreState) => s.bgGradientEnabled);
  const bgGradientId = useThemeStore((s: ThemeStoreState) => s.bgGradientId);
  const bgOpacity = useThemeStore((s: ThemeStoreState) => s.bgOpacity);
  const bgBlur = useThemeStore((s: ThemeStoreState) => s.bgBlur);
  const isGlass = useThemeStore((s: ThemeStoreState) => s.isGlass);

  if (!bgGradientEnabled && !bgImage) {
    return null;
  }

  const activeGradient = bgGradientEnabled
    ? GRADIENT_PRESETS.find((g) => g.id === bgGradientId) || GRADIENT_PRESETS[0]
    : null;

  const backgroundStyle: React.CSSProperties = activeGradient
    ? {
        backgroundImage: activeGradient.gradient,
      }
    : {
        backgroundImage: `url("${bgImage}")`,
        filter: isGlass ? `blur(${bgBlur}px)` : 'none',
        transform: isGlass && bgBlur > 0 ? 'scale(1.04)' : 'none', // Prevents blur vignette at viewport edges
      };

  // Preserve readability of canvas text & frosted cards over vibrant gradients
  const overlayOpacity = activeGradient ? Math.min(bgOpacity, 0.72) : bgOpacity;

  return (
    <>
      {/* Background Gradient / Wallpaper Layer */}
      <div className="crm-custom-background" style={backgroundStyle} />

      {/* Contrast Overlay Layer to guarantee readability */}
      <div
        className="crm-custom-background-overlay"
        style={{
          opacity: overlayOpacity,
        }}
      />
    </>
  );
};
