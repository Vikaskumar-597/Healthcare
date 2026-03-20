import { createContext, useContext, useState, useEffect } from 'react'

const ThemeContext = createContext(null)

const LIGHT_VARS = {
  // Soft warm white background — easier on eyes than pure white
  '--bg': '#f0f4f8',
  '--bg-gradient': 'linear-gradient(135deg, #f0f4f8 0%, #e2eaf4 100%)',
  '--surface': '#ffffff',
  '--surface-hover': '#eef2f7',
  '--border': '#c8d6e5',
  // Near-black text — high contrast but not harsh pure black
  '--text': '#1a2332',
  '--muted': '#52687a',
  '--card-bg': 'rgba(255, 255, 255, 0.95)',
  '--auth-card-bg': 'rgba(255, 255, 255, 0.98)',
  // Inputs — white bg, dark text, visible border
  '--input-bg': '#ffffff',
  '--input-text': '#1a2332',
  '--input-border': '#8fa8c0',
  '--input-focus': '#2563eb',
  // Shadows stronger in light mode so cards are visible
  '--shadow': '0 4px 16px rgba(30,60,100,0.10), 0 1px 4px rgba(30,60,100,0.07)',
  '--shadow-lg': '0 12px 32px rgba(30,60,100,0.14), 0 4px 10px rgba(30,60,100,0.09)',
}

const DARK_VARS = {
  // Softer dark — charcoal-blue instead of near-black navy
  '--bg': '#111827',
  '--bg-gradient': 'linear-gradient(135deg, #111827 0%, #1a2540 100%)',
  '--surface': '#1f2d3d',
  '--surface-hover': '#2a3a50',
  '--border': '#2e4060',
  // Warm off-white text — easier to read than cold #f1f5f9
  '--text': '#e8edf5',
  '--muted': '#8fa8c0',
  '--card-bg': 'rgba(31, 45, 61, 0.85)',
  '--auth-card-bg': 'rgba(31, 45, 61, 0.97)',
  // Inputs — slightly lighter than surface so they stand out
  '--input-bg': '#253347',
  '--input-text': '#e8edf5',
  '--input-border': '#3d5470',
  '--input-focus': '#3b82f6',
  '--shadow': '0 4px 16px rgba(0,0,0,0.35), 0 1px 4px rgba(0,0,0,0.25)',
  '--shadow-lg': '0 12px 32px rgba(0,0,0,0.45), 0 4px 10px rgba(0,0,0,0.30)',
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(() => {
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('theme')
      return stored === 'light' ? 'light' : 'dark'
    }
    return 'dark'
  })

  useEffect(() => {
    const root = document.documentElement
    const vars = theme === 'light' ? LIGHT_VARS : DARK_VARS
    Object.entries(vars).forEach(([k, v]) => root.style.setProperty(k, v))
    localStorage.setItem('theme', theme)
  }, [theme])

  const toggleTheme = () => setThemeState((t) => (t === 'dark' ? 'light' : 'dark'))

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
