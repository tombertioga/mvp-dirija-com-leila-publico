/** @type {import('tailwindcss').Config} */
module.exports = {
    darkMode: ["class", ".dark-mode"],
    safelist: [{ pattern: /^bg-(petrol|success|neutral)-\d+$/ }],
    content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
  	extend: {
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  		colors: {
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			surface: {
  				DEFAULT: 'hsl(var(--surface))',
  				foreground: 'hsl(var(--surface-foreground))'
  			},
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			success: {
  					DEFAULT: 'hsl(var(--success))',
  					foreground: 'hsl(var(--success-foreground))',
  					50: 'hsl(var(--success-50))',
  					100: 'hsl(var(--success-100))',
  					200: 'hsl(var(--success-200))',
  					300: 'hsl(var(--success-300))',
  					400: 'hsl(var(--success-400))',
  					500: 'hsl(var(--success-500))',
  					600: 'hsl(var(--success-600))',
  					700: 'hsl(var(--success-700))'
  				},
  			warning: {
  				DEFAULT: 'hsl(var(--warning))',
  				foreground: 'hsl(var(--warning-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			petrol: {
  					DEFAULT: 'hsl(var(--petrol-700))',
  					50: 'hsl(var(--petrol-50))',
  				100: 'hsl(var(--petrol-100))',
  				200: 'hsl(var(--petrol-200))',
  				300: 'hsl(var(--petrol-300))',
  				400: 'hsl(var(--petrol-400))',
  				500: 'hsl(var(--petrol-500))',
  				600: 'hsl(var(--petrol-600))',
  				700: 'hsl(var(--petrol-700))',
  				800: 'hsl(var(--petrol-800))',
  				900: 'hsl(var(--petrol-900))',
  				950: 'hsl(var(--petrol-950))'
  			},
  			neutral: {
  				50: 'hsl(var(--neutral-50))',
  				100: 'hsl(var(--neutral-100))',
  				200: 'hsl(var(--neutral-200))',
  				300: 'hsl(var(--neutral-300))',
  				400: 'hsl(var(--neutral-400))',
  				500: 'hsl(var(--neutral-500))',
  				600: 'hsl(var(--neutral-600))',
  				700: 'hsl(var(--neutral-700))',
  				800: 'hsl(var(--neutral-800))',
  				900: 'hsl(var(--neutral-900))'
  			},
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			},
  			sidebar: {
  				DEFAULT: 'hsl(var(--sidebar-background))',
  				foreground: 'hsl(var(--sidebar-foreground))',
  				primary: 'hsl(var(--sidebar-primary))',
  				'primary-foreground': 'hsl(var(--sidebar-primary-foreground))',
  				accent: 'hsl(var(--sidebar-accent))',
  				'accent-foreground': 'hsl(var(--sidebar-accent-foreground))',
  				border: 'hsl(var(--sidebar-border))',
  				ring: 'hsl(var(--sidebar-ring))'
  			}
  		},
  		fontFamily: {
  			heading: ['var(--font-heading)'],
  			body: ['var(--font-body)'],
  			display: ['var(--font-display)'],
  			mono: ['var(--font-mono)']
  		},
  		fontSize: {
  			display: ['3.5rem', { lineHeight: '1.05', letterSpacing: '-0.02em' }],
  			h1: ['3rem', { lineHeight: '1.1', letterSpacing: '-0.02em' }],
  			h2: ['2.25rem', { lineHeight: '1.15', letterSpacing: '-0.015em' }],
  			h3: ['1.75rem', { lineHeight: '1.2', letterSpacing: '-0.01em' }],
  			h4: ['1.5rem', { lineHeight: '1.25' }],
  			h5: ['1.25rem', { lineHeight: '1.3' }],
  			h6: ['1.125rem', { lineHeight: '1.4' }],
  			'body-lg': ['1.25rem', { lineHeight: '1.6' }],
  			body: ['1.125rem', { lineHeight: '1.6' }],
  			'body-sm': ['1rem', { lineHeight: '1.6' }],
  			caption: ['0.875rem', { lineHeight: '1.5' }],
  			overline: ['0.75rem', { lineHeight: '1.4', letterSpacing: '0.2em' }]
  		},
  		boxShadow: {
  			card: '0 1px 0 0 rgba(11,61,71,0.04)',
  			'card-hover': '0 20px 40px -20px rgba(11,61,71,0.18)',
  			focus: '0 0 0 4px hsl(var(--primary) / 0.15)',
  			soft: '0 12px 32px -16px rgba(11,61,71,0.20)'
  		},
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out'
  		}
  	}
  },
  plugins: [require("tailwindcss-animate")],
}
