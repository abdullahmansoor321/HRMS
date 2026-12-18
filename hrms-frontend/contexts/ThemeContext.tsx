'use client'

import { createContext, useContext, useEffect, useCallback, useSyncExternalStore, type ReactNode } from 'react'

export type Theme = 'dark' | 'light'

interface ThemeContextValue {
    theme: Theme
    setTheme: (theme: Theme) => void
    toggleTheme: () => void
}

const STORAGE_KEY = 'cohesance-theme'
const THEME_EVENT = 'cohesance:theme-change'

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined)

function applyThemeClass(theme: Theme) {
    if (typeof document === 'undefined') return
    const root = document.documentElement
    if (theme === 'dark') {
        root.classList.add('dark')
        root.classList.remove('light')
    } else {
        root.classList.remove('dark')
        root.classList.add('light')
    }
}

function subscribeTheme(callback: () => void) {
    window.addEventListener('storage', callback)
    window.addEventListener(THEME_EVENT, callback)
    return () => {
        window.removeEventListener('storage', callback)
        window.removeEventListener(THEME_EVENT, callback)
    }
}

function getThemeSnapshot(): Theme {
    try {
        const stored = window.localStorage.getItem(STORAGE_KEY)
        return stored === 'light' ? 'light' : 'dark'
    } catch {
        return 'dark'
    }
}

function getServerThemeSnapshot(): Theme {
    return 'dark'
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot)

    useEffect(() => {
        applyThemeClass(theme)
    }, [theme])

    const setTheme = useCallback((next: Theme) => {
        applyThemeClass(next)
        try {
            window.localStorage.setItem(STORAGE_KEY, next)
            window.dispatchEvent(new Event(THEME_EVENT))
        } catch {
            // Ignore storage errors in restricted environments
        }
    }, [])

    const toggleTheme = useCallback(() => {
        setTheme(theme === 'dark' ? 'light' : 'dark')
    }, [theme, setTheme])

    return (
        <ThemeContext.Provider value={{ theme, setTheme, toggleTheme }}>
            {children}
        </ThemeContext.Provider>
    )
}

export function useTheme() {
    const ctx = useContext(ThemeContext)
    if (!ctx) {
        throw new Error('useTheme must be used within a ThemeProvider')
    }
    return ctx
}
