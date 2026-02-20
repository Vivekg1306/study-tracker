/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        sans: ['Plus Jakarta Sans', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'monospace'],
      },
      colors: {
        // Primary colors - defined with rgb values for opacity support
        primary: {
          50: 'rgb(245 243 255 / <alpha-value>)',
          100: 'rgb(237 233 254 / <alpha-value>)',
          200: 'rgb(221 214 254 / <alpha-value>)',
          300: 'rgb(196 181 253 / <alpha-value>)',
          400: 'rgb(167 139 250 / <alpha-value>)',
          500: 'rgb(139 92 246 / <alpha-value>)',
          600: 'rgb(124 58 237 / <alpha-value>)',
          700: 'rgb(109 40 217 / <alpha-value>)',
          800: 'rgb(91 33 182 / <alpha-value>)',
          900: 'rgb(76 29 149 / <alpha-value>)',
          950: 'rgb(46 16 101 / <alpha-value>)',
        },
        // Sophisticated slate for UI elements
        surface: {
          50: 'rgb(248 250 252 / <alpha-value>)',
          100: 'rgb(241 245 249 / <alpha-value>)',
          200: 'rgb(226 232 240 / <alpha-value>)',
          300: 'rgb(203 213 225 / <alpha-value>)',
          400: 'rgb(148 163 184 / <alpha-value>)',
          500: 'rgb(100 116 139 / <alpha-value>)',
          600: 'rgb(71 85 105 / <alpha-value>)',
          700: 'rgb(51 65 85 / <alpha-value>)',
          800: 'rgb(30 41 59 / <alpha-value>)',
          900: 'rgb(15 23 42 / <alpha-value>)',
          950: 'rgb(2 6 23 / <alpha-value>)',
        },
        // Accent colors for variety
        accent: {
          cyan: 'rgb(6 182 212 / <alpha-value>)',
          emerald: 'rgb(16 185 129 / <alpha-value>)',
          amber: 'rgb(245 158 11 / <alpha-value>)',
          rose: 'rgb(244 63 94 / <alpha-value>)',
          orange: 'rgb(249 115 22 / <alpha-value>)',
        },
      },
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic': 'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
        'mesh-gradient': 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
        'aurora': 'linear-gradient(135deg, rgba(139, 92, 246, 0.3) 0%, rgba(6, 182, 212, 0.3) 50%, rgba(16, 185, 129, 0.3) 100%)',
      },
      boxShadow: {
        'glow': '0 0 20px -5px rgba(139, 92, 246, 0.4)',
        'glow-lg': '0 0 40px -10px rgba(139, 92, 246, 0.5)',
        'inner-glow': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.1)',
        'card': '0 1px 3px rgba(0, 0, 0, 0.05), 0 20px 25px -5px rgba(0, 0, 0, 0.05), 0 10px 10px -5px rgba(0, 0, 0, 0.02)',
        'card-hover': '0 1px 3px rgba(0, 0, 0, 0.08), 0 25px 30px -5px rgba(0, 0, 0, 0.08), 0 15px 15px -5px rgba(0, 0, 0, 0.04)',
      },
      animation: {
        'fade-in': 'fadeIn 0.5s ease-out',
        'fade-in-up': 'fadeInUp 0.5s ease-out',
        'fade-in-down': 'fadeInDown 0.3s ease-out',
        'scale-in': 'scaleIn 0.2s ease-out',
        'slide-in-right': 'slideInRight 0.3s ease-out',
        'slide-in-left': 'slideInLeft 0.3s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shimmer': 'shimmer 2s linear infinite',
        'float': 'float 6s ease-in-out infinite',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        fadeInUp: {
          '0%': { opacity: '0', transform: 'translateY(20px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        fadeInDown: {
          '0%': { opacity: '0', transform: 'translateY(-10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        scaleIn: {
          '0%': { opacity: '0', transform: 'scale(0.95)' },
          '100%': { opacity: '1', transform: 'scale(1)' },
        },
        slideInRight: {
          '0%': { opacity: '0', transform: 'translateX(-20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        slideInLeft: {
          '0%': { opacity: '0', transform: 'translateX(20px)' },
          '100%': { opacity: '1', transform: 'translateX(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
        float: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        glowPulse: {
          '0%, 100%': { boxShadow: '0 0 20px -5px rgba(139, 92, 246, 0.4)' },
          '50%': { boxShadow: '0 0 30px -5px rgba(139, 92, 246, 0.6)' },
        },
      },
      backdropBlur: {
        xs: '2px',
      },
    },
  },
  plugins: [],
};
