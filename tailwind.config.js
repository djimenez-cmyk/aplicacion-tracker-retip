/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './src/**/*.{js,jsx,ts,tsx}',
    './public/index.html',
  ],
  theme: {
    extend: {
      colors: {
        background: 'var(--color-background)',       // slate-50 / slate-900
        foreground: 'var(--color-foreground)',       // gray-800 / slate-100

        card: {
          DEFAULT: 'var(--color-card)',              // white / slate-800
          foreground: 'var(--color-card-foreground)' // gray-700 / slate-200
        },

        popover: {
          DEFAULT: 'var(--color-popover)',           // white / slate-800
          foreground: 'var(--color-popover-foreground)' // gray-700 / slate-200
        },

        primary: {
          DEFAULT: 'var(--color-primary)',           // blue-900 / blue-500
          foreground: 'var(--color-primary-foreground)' // white
        },

        secondary: {
          DEFAULT: 'var(--color-secondary)',         // slate-600 / slate-500
          foreground: 'var(--color-secondary-foreground)' // white
        },

        accent: {
          DEFAULT: 'var(--color-accent)',            // amber-400
          foreground: 'var(--color-accent-foreground)' // gray-800
        },

        muted: {
          DEFAULT: 'var(--color-muted)',             // slate-100 / slate-700
          foreground: 'var(--color-muted-foreground)' // gray-500 / slate-400
        },

        destructive: {
          DEFAULT: 'var(--color-destructive)',       // red-600 / red-500
          foreground: 'var(--color-destructive-foreground)' // white
        },

        success: {
          DEFAULT: 'var(--color-success)',           // emerald-600 / emerald-500
          foreground: 'var(--color-success-foreground)' // white
        },

        warning: {
          DEFAULT: 'var(--color-warning)',           // amber-600 / amber-500
          foreground: 'var(--color-warning-foreground)' // white
        },

        error: {
          DEFAULT: 'var(--color-error)',             // red-600 / red-500
          foreground: 'var(--color-error-foreground)' // white
        },

        border: 'var(--color-border)',               // slate-200 / slate-700
        input: 'var(--color-input)',                 // slate-200 / slate-700
        ring: 'var(--color-ring)',                   // blue-900 / blue-500

        surface: {
          DEFAULT: 'var(--color-surface)',           // white / slate-800
          foreground: 'var(--color-surface-foreground)' // gray-700 / slate-200
        },

        'text-primary': 'var(--color-text-primary)',   // gray-800 / slate-100
        'text-secondary': 'var(--color-text-secondary)', // gray-500 / slate-400
      },

      fontFamily: {
        heading: ['Outfit', 'sans-serif'],
        body: ['Source Sans 3', 'sans-serif'],
        caption: ['IBM Plex Sans', 'sans-serif'],
        data: ['JetBrains Mono', 'monospace'],
        sans: ['Source Sans 3', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },

      fontSize: {
        'h1': ['2.25rem', { lineHeight: '1.2' }],
        'h2': ['1.875rem', { lineHeight: '1.25' }],
        'h3': ['1.5rem', { lineHeight: '1.3' }],
        'h4': ['1.25rem', { lineHeight: '1.4' }],
        'h5': ['1.125rem', { lineHeight: '1.5' }],
        'caption': ['0.875rem', { lineHeight: '1.4', letterSpacing: '0.025em' }],
      },

      borderRadius: {
        'sm': '6px',
        'md': '12px',
        'lg': '18px',
        'xl': '24px',
        DEFAULT: '12px',
      },

      spacing: {
        '18': '4.5rem',
        '15': '3.75rem',
      },

      boxShadow: {
        'sm': '0 2px 4px rgba(15, 23, 42, 0.08)',
        'md': '0 4px 8px rgba(15, 23, 42, 0.10)',
        'lg': '0 8px 16px rgba(15, 23, 42, 0.12)',
        'xl': '0 20px 40px -8px rgba(15, 23, 42, 0.16)',
        'elevation-1': '0 2px 4px rgba(15, 23, 42, 0.08)',
        'elevation-2': '0 4px 8px rgba(15, 23, 42, 0.10)',
        'elevation-3': '0 8px 16px rgba(15, 23, 42, 0.12)',
        'elevation-4': '0 20px 40px -8px rgba(15, 23, 42, 0.16)',
      },

      transitionTimingFunction: {
        'standard': 'cubic-bezier(0.4, 0, 0.2, 1)',
      },

      transitionDuration: {
        'standard': '250ms',
      },

      zIndex: {
        'navigation': '200',
        'dropdown': '100',
        'modal': '300',
        'toast': '400',
        'overlay': '190',
      },

      minHeight: {
        'touch': '48px',
      },

      minWidth: {
        'touch': '48px',
      },

      height: {
        'nav': '60px',
        'touch': '48px',
      },
    },
  },
  plugins: [
    require('@tailwindcss/typography'),
    require('@tailwindcss/forms'),
    require('tailwindcss-animate'),
  ],
};