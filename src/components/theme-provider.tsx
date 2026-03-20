import type { WhiteLabelConfig } from '@/lib/types/database'

/**
 * Converts a hex color (#RRGGBB) to oklch-approximate CSS values.
 * Uses a simplified conversion: hex -> sRGB -> approximate oklch lightness.
 * For full accuracy we'd need a color library, but this gives good results
 * for theme overrides where relative lightness matters most.
 */
function hexToOklchApprox(hex: string): { l: number; c: number; h: number } {
  const r = parseInt(hex.slice(1, 3), 16) / 255
  const g = parseInt(hex.slice(3, 5), 16) / 255
  const b = parseInt(hex.slice(5, 7), 16) / 255

  // Linearize sRGB
  const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4))
  const rl = lin(r), gl = lin(g), bl = lin(b)

  // Approximate perceptual lightness (0-1)
  const luminance = 0.2126 * rl + 0.7152 * gl + 0.0722 * bl
  const L = Math.pow(luminance, 0.43) // Approximate oklch L

  // Chroma and hue from RGB deviation
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  const C = delta * 0.4 // Scale chroma

  let H = 0
  if (delta > 0.001) {
    if (max === r) H = ((g - b) / delta + (g < b ? 6 : 0)) * 60
    else if (max === g) H = ((b - r) / delta + 2) * 60
    else H = ((r - g) / delta + 4) * 60
  }

  return {
    l: Math.round(L * 1000) / 1000,
    c: Math.round(C * 1000) / 1000,
    h: Math.round(H * 10) / 10,
  }
}

function oklch(l: number, c: number, h: number): string {
  return `oklch(${l} ${c} ${h})`
}

interface ThemeProviderProps {
  config: WhiteLabelConfig | null
}

/**
 * Server component that injects CSS custom properties based on the org's
 * white-label configuration. Overrides the default theme from globals.css.
 */
export function ThemeProvider({ config }: ThemeProviderProps) {
  if (!config) return null

  const hasCustomColors =
    config.primary_color !== '#000000' ||
    config.secondary_color !== '#ffffff' ||
    config.accent_color !== '#3b82f6'

  if (!hasCustomColors && !config.sidebar_color) return null

  const primary = hexToOklchApprox(config.primary_color)
  const secondary = hexToOklchApprox(config.secondary_color)
  const accent = hexToOklchApprox(config.accent_color)

  const vars: Record<string, string> = {}

  // Only override if colors differ from defaults
  if (config.primary_color !== '#000000') {
    vars['--primary'] = oklch(primary.l, primary.c, primary.h)
    vars['--primary-foreground'] = primary.l > 0.5
      ? oklch(0.1, 0, 0)
      : oklch(0.95, 0, 0)
  }

  if (config.secondary_color !== '#ffffff') {
    vars['--secondary'] = oklch(secondary.l, secondary.c, secondary.h)
    vars['--secondary-foreground'] = secondary.l > 0.5
      ? oklch(0.1, 0, 0)
      : oklch(0.95, 0, 0)
  }

  if (config.accent_color !== '#3b82f6') {
    vars['--accent'] = oklch(accent.l, accent.c, accent.h)
    vars['--accent-foreground'] = accent.l > 0.5
      ? oklch(0.1, 0, 0)
      : oklch(0.95, 0, 0)
    // Also use accent for ring/focus
    vars['--ring'] = oklch(accent.l, accent.c, accent.h)
  }

  if (config.sidebar_color) {
    const sidebar = hexToOklchApprox(config.sidebar_color)
    vars['--sidebar'] = oklch(sidebar.l, sidebar.c, sidebar.h)
    vars['--sidebar-foreground'] = sidebar.l > 0.5
      ? oklch(0.1, 0, 0)
      : oklch(0.95, 0, 0)
    vars['--sidebar-accent'] = sidebar.l > 0.5
      ? oklch(Math.max(0, sidebar.l - 0.08), sidebar.c * 0.8, sidebar.h)
      : oklch(Math.min(1, sidebar.l + 0.1), sidebar.c * 0.8, sidebar.h)
    vars['--sidebar-accent-foreground'] = vars['--sidebar-foreground']
    vars['--sidebar-border'] = sidebar.l > 0.5
      ? oklch(Math.max(0, sidebar.l - 0.12), sidebar.c * 0.5, sidebar.h)
      : `oklch(1 0 0 / 10%)`
  }

  const cssString = Object.entries(vars)
    .map(([k, v]) => `${k}: ${v};`)
    .join('\n    ')

  return (
    <style
      dangerouslySetInnerHTML={{
        __html: `:root {\n    ${cssString}\n  }`,
      }}
    />
  )
}
