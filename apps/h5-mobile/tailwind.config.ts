import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        'm-page': 'var(--m-surface-page)',
        'm-surface': 'var(--m-surface-card)',
        'm-inset': 'var(--m-surface-inset)',
        'm-elevated': 'var(--m-surface-elevated)',
        'm-surface-3': 'var(--m-surface-3)',
        'm-chrome': 'var(--m-chrome-bg)',
        'm-immersive': 'var(--m-immersive-bg)',
        'm-primary': 'var(--m-text-primary)',
        'm-secondary': 'var(--m-text-secondary)',
        'm-tertiary': 'var(--m-text-tertiary)',
        'm-disabled': 'var(--m-text-disabled)',
        'm-border': 'var(--m-border-default)',
        'm-border-strong': 'var(--m-border-strong)',
        'm-divider': 'var(--m-divider)',
        brand: {
          DEFAULT: 'var(--brand-primary)',
          hover: 'var(--brand-primary-hover)',
          active: 'var(--brand-primary-active)',
          soft: 'var(--brand-primary-soft)',
          border: 'var(--brand-primary-border)'
        },
        'h5-danger': {
          DEFAULT: 'var(--h5-danger)',
          soft: 'var(--h5-danger-soft)'
        },
        'h5-success': {
          DEFAULT: 'var(--h5-success)',
          soft: 'var(--h5-success-soft)'
        },
        'h5-warning': {
          DEFAULT: 'var(--h5-warning)',
          soft: 'var(--h5-warning-soft)'
        }
      },
      fontSize: {
        '2xs': ['var(--text-2xs)', { lineHeight: '14px' }],
        xs: ['var(--text-xs)', { lineHeight: '14px' }],
        '11': ['var(--text-11)', { lineHeight: '16px' }],
        sm: ['var(--text-sm)', { lineHeight: '18px' }],
        '13': ['var(--text-13)', { lineHeight: '18px' }],
        base: ['var(--text-base)', { lineHeight: '20px' }],
        md: ['var(--text-md)', { lineHeight: '22px' }],
        lg: ['var(--text-lg)', { lineHeight: '24px' }],
        xl: ['var(--text-xl)', { lineHeight: '28px' }],
        '2xl': ['var(--text-2xl)', { lineHeight: '32px' }],
        '3xl': ['var(--text-3xl)', { lineHeight: '36px' }],
        '4xl': ['var(--text-4xl)', { lineHeight: '48px' }]
      },
      borderRadius: {
        'm-tag': 'var(--m-radius-tag)',
        'm-control': 'var(--m-radius-control)',
        'm-card': 'var(--m-radius-card)',
        'm-container': 'var(--m-radius-container)',
        'm-sheet': 'var(--m-radius-sheet)',
        'm-pill': 'var(--m-radius-pill)'
      },
      boxShadow: {
        'm-card': 'var(--m-shadow-card)',
        'm-elevated': 'var(--m-shadow-elevated)'
      }
    }
  },
  plugins: []
};

export default config;
