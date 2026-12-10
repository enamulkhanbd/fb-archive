import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral';

/**
 * Custom Facebook Design System theme built on Meta's Astryx.
 * Extends @astryxdesign/theme-neutral so all semantic tokens, icons,
 * motion curves, and adaptive typography scale inherit cleanly while
 * matching present-day Facebook light & dark modes 100%.
 */
export const facebookTheme = defineTheme({
  name: 'facebook',
  extends: neutralTheme,

  typography: {
    scale: { base: 15, ratio: 1.18 },
    body: {
      family: 'Segoe UI',
      fallbacks:
        'Helvetica Neue, Helvetica, Arial, "Noto Sans Bengali", -apple-system, BlinkMacSystemFont, sans-serif',
    },
    heading: {
      family: 'Segoe UI',
      fallbacks:
        'Helvetica Neue, Helvetica, Arial, "Noto Sans Bengali", -apple-system, BlinkMacSystemFont, sans-serif',
      weights: { 1: 'bold', 2: 'bold', 3: 'bold', 4: 'semibold' },
    },
    code: {
      family: 'ui-monospace',
      fallbacks:
        '"SF Mono", Monaco, Consolas, "Liberation Mono", "Courier New", monospace',
    },
  },

  tokens: {
    // Facebook Canvas & Elevated Surfaces
    '--color-background-body': ['#F0F2F5', '#18191A'],
    '--color-background-surface': ['#FFFFFF', '#242526'],
    '--color-background-card': ['#FFFFFF', '#242526'],
    '--color-background-popover': ['#FFFFFF', '#242526'],
    '--color-background-muted': ['#F0F2F5', '#3A3B3C'],

    // Facebook Brand Blue Accent
    '--color-accent': ['#0866FF', '#2D88FF'],
    '--color-accent-muted': ['#EBF5FF', 'rgba(45, 136, 255, 0.2)'],
    '--color-on-accent': ['#FFFFFF', '#FFFFFF'],
    '--color-text-accent': ['#0866FF', '#5AA7FF'],
    '--color-icon-accent': ['#0866FF', '#2D88FF'],

    // Neutral Interactive Fills & Overlays
    '--color-neutral': ['#E4E6EB', '#3A3B3C'],
    '--color-overlay': ['rgba(244, 244, 244, 0.8)', 'rgba(11, 11, 11, 0.85)'],
    '--color-overlay-hover': ['rgba(0, 0, 0, 0.05)', 'rgba(255, 255, 255, 0.08)'],
    '--color-overlay-pressed': ['rgba(0, 0, 0, 0.1)', 'rgba(255, 255, 255, 0.14)'],

    // Facebook Typography Colors
    '--color-text-primary': ['#050505', '#E4E6EB'],
    '--color-text-secondary': ['#65676B', '#B0B3B8'],
    '--color-text-disabled': ['#BCC0C4', '#606266'],
    '--color-icon-primary': ['#050505', '#E4E6EB'],
    '--color-icon-secondary': ['#65676B', '#B0B3B8'],
    '--color-icon-disabled': ['#BCC0C4', '#606266'],

    // Info / Semantic Blue
    '--color-info': ['#0866FF', '#2D88FF'],
    '--color-info-muted': ['#EBF5FF', 'rgba(45, 136, 255, 0.2)'],
    '--color-on-info': ['#FFFFFF', '#FFFFFF'],
    '--color-text-info': ['#0866FF', '#5AA7FF'],
    '--color-on-info-muted': ['#0866FF', '#5AA7FF'],

    // Borders & Dividers
    '--color-border': ['rgba(0, 0, 0, 0.08)', '#3E4042'],
    '--color-border-emphasized': ['#CED0D4', '#4E4F50'],
    '--color-border-control': ['#CCD0D5', '#4E4F50'],

    // Skeleton & Shadows
    '--color-skeleton': ['#E4E6EB', '#3A3B3C'],
    '--color-shadow': ['rgba(0, 0, 0, 0.12)', 'rgba(0, 0, 0, 0.45)'],

    // Facebook Radii
    '--radius-none': '0px',
    '--radius-inner': '6px',
    '--radius-element': '8px',
    '--radius-container': '8px',
    '--radius-page': '12px',
    '--radius-chat': '18px',
    '--radius-full': '9999px',

    // Facebook Elevation (exact facebook.com light & dark shadows)
    '--shadow-low': [
      '0 1px 2px rgba(0, 0, 0, 0.1)',
      '0 1px 2px rgba(0, 0, 0, 0.25)',
    ],
    '--shadow-med': [
      '0 2px 4px rgba(0, 0, 0, 0.1), 0 8px 16px rgba(0, 0, 0, 0.1)',
      '0 2px 6px rgba(0, 0, 0, 0.35), 0 8px 16px rgba(0, 0, 0, 0.3)',
    ],
    '--shadow-high': [
      '0 12px 28px 0 rgba(0, 0, 0, 0.2), 0 2px 4px 0 rgba(0, 0, 0, 0.1)',
      '0 12px 28px 0 rgba(0, 0, 0, 0.55), 0 2px 4px 0 rgba(0, 0, 0, 0.3)',
    ],
  },

  // Component-level Facebook fidelity: borderless elevated cards & 6px buttons
  components: {
    card: {
      base: {
        borderWidth: '0px',
        borderColor: 'transparent',
        borderRadius: '8px',
        boxShadow: 'var(--shadow-low)',
      },
    },
    button: {
      base: {
        borderRadius: '6px',
        fontWeight: '600',
      },
    },
  },
});
