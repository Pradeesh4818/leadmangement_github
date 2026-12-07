import React, { useRef } from 'react';
import {
  Drawer,
  Segmented,
  Switch,
  Slider,
  Button,
  Divider,
  Tooltip,
} from 'antd';
import {
  Sun,
  Moon,
  Sparkles,
  Upload,
  RotateCcw,
  Check,
  Palette,
} from 'lucide-react';
import { useThemeStore } from '../../store/themeStore';
import { THEME_COLOR_PALETTES, BACKGROUND_PRESETS, GRADIENT_PRESETS } from '../../theme/presets';

interface ThemeCustomizerDrawerProps {
  open: boolean;
  onClose: () => void;
}

export const ThemeCustomizerDrawer: React.FC<ThemeCustomizerDrawerProps> = ({ open, onClose }) => {
  const mode = useThemeStore((s) => s.mode);
  const setMode = useThemeStore((s) => s.setMode);
  const brandColor = useThemeStore((s) => s.brandColor);
  const setBrandColor = useThemeStore((s) => s.setBrandColor);
  const isGlass = useThemeStore((s) => s.isGlass);
  const setGlass = useThemeStore((s) => s.setGlass);
  const density = useThemeStore((s) => s.density);
  const setDensity = useThemeStore((s) => s.setDensity);
  const borderRadius = useThemeStore((s) => s.borderRadius);
  const setBorderRadius = useThemeStore((s) => s.setBorderRadius);
  const bgImage = useThemeStore((s) => s.bgImage);
  const setBgImage = useThemeStore((s) => s.setBgImage);
  const bgGradientEnabled = useThemeStore((s) => s.bgGradientEnabled);
  const setBgGradientEnabled = useThemeStore((s) => s.setBgGradientEnabled);
  const bgGradientId = useThemeStore((s) => s.bgGradientId);
  const setBgGradientId = useThemeStore((s) => s.setBgGradientId);
  const bgOpacity = useThemeStore((s) => s.bgOpacity);
  const setBgOpacity = useThemeStore((s) => s.setBgOpacity);
  const bgBlur = useThemeStore((s) => s.bgBlur);
  const setBgBlur = useThemeStore((s) => s.setBgBlur);
  const resetTheme = useThemeStore((s) => s.resetTheme);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file (PNG, JPG, WebP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        setBgGradientEnabled(false);
        setBgImage(result);
      }
    };
    reader.readAsDataURL(file);
  };

  return (
    <Drawer
      title={
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <Palette size={18} color="var(--crm-brand)" />
          <span>Workspace Theme Customization</span>
        </div>
      }
      placement="right"
      width={360}
      open={open}
      onClose={onClose}
      extra={
        <Tooltip title="Reset all theme settings to defaults">
          <Button
            type="text"
            size="small"
            icon={<RotateCcw size={14} />}
            onClick={resetTheme}
          >
            Reset
          </Button>
        </Tooltip>
      }
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        {/* 1. Light and Dark Theme */}
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--crm-text-secondary)' }}>
            THEME MODE
          </label>
          <Segmented
            block
            value={mode}
            onChange={(val) => setMode(val as any)}
            options={[
              {
                value: 'light',
                icon: <Sun size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />,
                label: 'Light Mode',
              },
              {
                value: 'dark',
                icon: <Moon size={15} style={{ verticalAlign: 'middle', marginRight: 6 }} />,
                label: 'Dark Mode',
              },
            ]}
          />
        </div>

        {/* 2. Glassmorphism Engine */}
        <div
          className="crm-glass-card"
          style={{
            padding: '12px 14px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <div>
            <div style={{ fontWeight: 600, fontSize: 13, display: 'flex', alignItems: 'center', gap: 6 }}>
              <Sparkles size={15} color="var(--crm-brand)" />
              <span>Glassmorphism UI</span>
            </div>
            <div style={{ fontSize: 11, color: 'var(--crm-text-muted)', marginTop: 2 }}>
              Frosted glass blur & translucent panels
            </div>
          </div>
          <Switch checked={isGlass} onChange={setGlass} />
        </div>

        {/* 3. Primary Brand Palette */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--crm-text-secondary)' }}>
              PRIMARY BRAND ACCENT
            </label>
            <span style={{ fontSize: 11, fontFamily: 'monospace', color: 'var(--crm-text-muted)' }}>
              {brandColor}
            </span>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
            {THEME_COLOR_PALETTES.map((item) => {
              const isSelected = brandColor.toLowerCase() === item.color.toLowerCase();
              return (
                <Tooltip key={item.color} title={`${item.name} (${item.color})`}>
                  <button
                    type="button"
                    onClick={() => setBrandColor(item.color)}
                    style={{
                      width: '100%',
                      aspectRatio: '1',
                      borderRadius: '50%',
                      backgroundColor: item.color,
                      border: isSelected ? '3px solid #ffffff' : '2px solid transparent',
                      boxShadow: isSelected ? '0 0 0 2px var(--crm-brand)' : 'none',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#ffffff',
                      outline: 'none',
                      transition: 'transform 140ms ease',
                    }}
                  >
                    {isSelected && <Check size={14} />}
                  </button>
                </Tooltip>
              );
            })}
          </div>
        </div>

        {/* 4. Border Radius (Geometry) */}
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--crm-text-secondary)' }}>
            COMPONENT BORDER RADIUS
          </label>
          <Segmented
            block
            value={borderRadius}
            onChange={(val) => setBorderRadius(val as any)}
            options={[
              { value: 4, label: 'Sharp (4px)' },
              { value: 8, label: 'Modern (8px)' },
              { value: 12, label: 'Smooth (12px)' },
              { value: 16, label: 'Pill (16px)' },
            ]}
          />
        </div>

        {/* 5. UI Density */}
        <div>
          <label style={{ display: 'block', fontSize: 12, fontWeight: 700, marginBottom: 8, color: 'var(--crm-text-secondary)' }}>
            TABLE & CARD DENSITY
          </label>
          <Segmented
            block
            value={density}
            onChange={(val) => setDensity(val as any)}
            options={[
              { value: 'compact', label: 'Compact' },
              { value: 'normal', label: 'Balanced' },
              { value: 'comfortable', label: 'Spacious' },
            ]}
          />
        </div>

        <Divider style={{ margin: '6px 0' }} />

        {/* 6. Linear Gradient Mode (Optional Workspace Background) */}
        <div>
          <div
            className="crm-glass-card"
            style={{
              padding: '12px 14px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 10,
            }}
          >
            <div>
              <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--crm-text-secondary)' }}>
                LINEAR GRADIENT MODE
              </div>
              <div style={{ fontSize: 11, color: 'var(--crm-text-muted)', marginTop: 2 }}>
                Optional smooth gradient workspace backdrop
              </div>
            </div>
            <Switch checked={bgGradientEnabled} onChange={setBgGradientEnabled} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            {GRADIENT_PRESETS.map((preset) => {
              const isSelected = bgGradientEnabled && bgGradientId === preset.id;
              return (
                <div
                  key={preset.id}
                  onClick={() => {
                    setBgGradientId(preset.id);
                    setBgGradientEnabled(true);
                  }}
                  style={{
                    position: 'relative',
                    height: 54,
                    borderRadius: 6,
                    backgroundImage: preset.gradient,
                    cursor: 'pointer',
                    border: isSelected ? '2px solid var(--crm-brand)' : '1px solid var(--crm-border)',
                    boxShadow: isSelected ? '0 0 0 2px var(--crm-surface)' : 'none',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'linear-gradient(to top, rgba(15, 23, 42, 0.55), rgba(15, 23, 42, 0.08))',
                      display: 'flex',
                      flexDirection: 'column',
                      justifyContent: 'flex-end',
                      padding: '4px 7px',
                    }}
                  >
                    <span style={{ fontSize: 11, color: '#ffffff', fontWeight: 700, lineHeight: 1.2 }}>
                      {preset.name}
                    </span>
                    <span style={{ fontSize: 9, color: 'rgba(255,255,255,0.85)', fontFamily: 'monospace' }}>
                      {preset.from} → {preset.to}
                    </span>
                  </div>
                  {isSelected && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 4,
                        right: 4,
                        background: 'var(--crm-brand)',
                        borderRadius: '50%',
                        width: 16,
                        height: 16,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff',
                      }}
                    >
                      <Check size={11} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        <Divider style={{ margin: '6px 0' }} />

        {/* 7. Background Image Upload & Presets */}
        <div>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <label style={{ fontSize: 12, fontWeight: 700, color: 'var(--crm-text-secondary)' }}>
              CUSTOM BACKGROUND WALLPAPER
            </label>
            {bgImage && (
              <Button
                type="link"
                size="small"
                danger
                onClick={() => setBgImage(null)}
                style={{ padding: 0, height: 'auto', fontSize: 11 }}
              >
                Clear Background
              </Button>
            )}
          </div>

          {/* Hidden File Input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            style={{ display: 'none' }}
            onChange={handleFileUpload}
          />

          {/* Custom Upload Button */}
          <Button
            icon={<Upload size={14} />}
            block
            onClick={() => fileInputRef.current?.click()}
            style={{ marginBottom: 12, fontWeight: 600 }}
          >
            Upload Custom Background Image
          </Button>

          {/* Preset Wallpaper Gallery */}
          <div style={{ fontSize: 11, fontWeight: 600, color: 'var(--crm-text-muted)', marginBottom: 6 }}>
            Or select enterprise preset:
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
            {BACKGROUND_PRESETS.map((preset) => {
              const isSelected = !bgGradientEnabled && bgImage === preset.url;
              return (
                <div
                  key={preset.id}
                  onClick={() => {
                    setBgGradientEnabled(false);
                    setBgImage(preset.url);
                  }}
                  style={{
                    position: 'relative',
                    height: 56,
                    borderRadius: 6,
                    backgroundImage: `url("${preset.preview}")`,
                    backgroundSize: 'cover',
                    backgroundPosition: 'center',
                    cursor: 'pointer',
                    border: isSelected ? '2px solid var(--crm-brand)' : '1px solid var(--crm-border)',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      position: 'absolute',
                      inset: 0,
                      background: 'rgba(0,0,0,0.35)',
                      display: 'flex',
                      alignItems: 'flex-end',
                      padding: '4px 6px',
                    }}
                  >
                    <span style={{ fontSize: 10, color: '#ffffff', fontWeight: 600 }}>
                      {preset.name}
                    </span>
                  </div>
                  {isSelected && (
                    <div
                      style={{
                        position: 'absolute',
                        top: 4,
                        right: 4,
                        background: 'var(--crm-brand)',
                        borderRadius: '50%',
                        width: 16,
                        height: 16,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        color: '#ffffff',
                      }}
                    >
                      <Check size={11} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Background Contrast & Blur Sliders */}
          {(bgImage || bgGradientEnabled) && (
            <div style={{ marginTop: 14, display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                  <span style={{ color: 'var(--crm-text-secondary)', fontWeight: 600 }}>
                    Content Tint Overlay
                  </span>
                  <span style={{ color: 'var(--crm-text-muted)' }}>
                    {Math.round(bgOpacity * 100)}%
                  </span>
                </div>
                <Slider
                  min={0.1}
                  max={0.95}
                  step={0.05}
                  value={bgOpacity}
                  onChange={setBgOpacity}
                />
              </div>

              {bgImage && !bgGradientEnabled && (
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11 }}>
                    <span style={{ color: 'var(--crm-text-secondary)', fontWeight: 600 }}>
                      Background Ambient Blur
                    </span>
                    <span style={{ color: 'var(--crm-text-muted)' }}>
                      {bgBlur}px
                    </span>
                  </div>
                  <Slider
                    min={0}
                    max={24}
                    step={2}
                    value={bgBlur}
                    onChange={setBgBlur}
                  />
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Drawer>
  );
};
