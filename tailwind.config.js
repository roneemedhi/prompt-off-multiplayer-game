/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        midnight: { DEFAULT: '#0B0F19', light: '#131826', card: '#161B2C' },
        neon: {
          purple: '#8B5CF6',
          pink: '#EC4899',
          cyan: '#06E6CF',
          lime: '#C6FF3D',
          amber: '#FFB020',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['"Inter"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        brutal: '4px 4px 0px 0px #000',
        'brutal-sm': '3px 3px 0px 0px #000',
        'brutal-lg': '6px 6px 0px 0px #000',
        'brutal-neon': '4px 4px 0px 0px #8B5CF6',
      },
      keyframes: {
        pulseGlow: {
          '0%, 100%': { boxShadow: '0 0 12px 0 rgba(139,92,246,0.5)' },
          '50%': { boxShadow: '0 0 28px 4px rgba(139,92,246,0.85)' },
        },
        gridScroll: {
          '0%': { backgroundPosition: '0 0' },
          '100%': { backgroundPosition: '40px 40px' },
        },
        floatUp: {
          '0%': { transform: 'translateY(0)', opacity: '0.4' },
          '100%': { transform: 'translateY(-40px)', opacity: '0' },
        },
        shake: {
          '0%, 100%': { transform: 'translateX(0)' },
          '25%': { transform: 'translateX(-6px)' },
          '75%': { transform: 'translateX(6px)' },
        },
        slideIn: {
          '0%': { transform: 'translateX(-20px)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        popIn: {
          '0%': { transform: 'scale(0.8)', opacity: '0' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        barGrow: {
          '0%': { transform: 'scaleY(0)' },
          '100%': { transform: 'scaleY(1)' },
        },
        confettiFall: {
          '0%': { transform: 'translateY(-100vh) rotate(0deg)', opacity: '1' },
          '100%': { transform: 'translateY(100vh) rotate(720deg)', opacity: '0' },
        },
      },
      animation: {
        'pulse-glow': 'pulseGlow 2s ease-in-out infinite',
        'grid-scroll': 'gridScroll 3s linear infinite',
        'float-up': 'floatUp 3s ease-out infinite',
        shake: 'shake 0.4s ease-in-out',
        'slide-in': 'slideIn 0.3s ease-out',
        'pop-in': 'popIn 0.3s ease-out',
        'bar-grow': 'barGrow 0.8s ease-out',
        'confetti-fall': 'confettiFall 3s linear forwards',
      },
    },
  },
  plugins: [],
};
