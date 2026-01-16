'use client';

import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useAuth } from './AuthContext';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export type ColorMode = 'light' | 'dark' | 'system';
export type AccessibilityMode = 'standard' | 'old-eyes' | 'neurodiverse';
export type ThemeVariant = 'default' | 'beach' | 'mountain' | 'urban';

interface ThemePreferences {
    colorMode: ColorMode;
    accessibilityMode: AccessibilityMode;
    theme: ThemeVariant;
}

interface ThemeContextType {
    colorMode: ColorMode;
    accessibilityMode: AccessibilityMode;
    theme: ThemeVariant;
    effectiveColorMode: 'light' | 'dark'; // Resolved from system if needed
    setColorMode: (mode: ColorMode) => void;
    setAccessibilityMode: (mode: AccessibilityMode) => void;
    setTheme: (theme: ThemeVariant) => void;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

const STORAGE_KEY = 'famtrip-theme-preferences';

function getSystemColorMode(): 'light' | 'dark' {
    if (typeof window === 'undefined') return 'light';
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function ThemeProvider({ children }: { children: ReactNode }) {
    const { user } = useAuth();
    const [colorMode, setColorModeState] = useState<ColorMode>('system');
    const [accessibilityMode, setAccessibilityModeState] = useState<AccessibilityMode>('standard');
    const [theme, setThemeState] = useState<ThemeVariant>('default');
    const [effectiveColorMode, setEffectiveColorMode] = useState<'light' | 'dark'>('light');

    // Load preferences from localStorage on mount
    useEffect(() => {
        const stored = localStorage.getItem(STORAGE_KEY);
        if (stored) {
            try {
                const prefs: ThemePreferences = JSON.parse(stored);
                setColorModeState(prefs.colorMode || 'system');
                setAccessibilityModeState(prefs.accessibilityMode || 'standard');
                setThemeState(prefs.theme || 'default');
            } catch (e) {
                console.error('Failed to parse theme preferences:', e);
            }
        }
    }, []);

    // Sync with Firestore when user logs in
    useEffect(() => {
        if (!user) return;

        const loadUserPreferences = async () => {
            try {
                const userDoc = await getDoc(doc(db, 'users', user.uid));
                if (userDoc.exists()) {
                    const data = userDoc.data();
                    if (data.preferences) {
                        const prefs = data.preferences as Partial<ThemePreferences>;
                        if (prefs.colorMode) setColorModeState(prefs.colorMode);
                        if (prefs.accessibilityMode) setAccessibilityModeState(prefs.accessibilityMode);
                        if (prefs.theme) setThemeState(prefs.theme);
                    }
                }
            } catch (e) {
                console.error('Failed to load user preferences:', e);
            }
        };

        loadUserPreferences();
    }, [user]);

    // Compute effective color mode
    useEffect(() => {
        if (colorMode === 'system') {
            setEffectiveColorMode(getSystemColorMode());

            // Listen for system changes
            const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
            const handler = (e: MediaQueryListEvent) => {
                setEffectiveColorMode(e.matches ? 'dark' : 'light');
            };
            mediaQuery.addEventListener('change', handler);
            return () => mediaQuery.removeEventListener('change', handler);
        } else {
            setEffectiveColorMode(colorMode);
        }
    }, [colorMode]);

    // Apply data attributes to <html>
    useEffect(() => {
        const html = document.documentElement;
        html.setAttribute('data-color-mode', effectiveColorMode);
        html.setAttribute('data-accessibility', accessibilityMode);
        html.setAttribute('data-theme', theme);
    }, [effectiveColorMode, accessibilityMode, theme]);

    // Persist preferences
    const persistPreferences = async (prefs: ThemePreferences) => {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));

        if (user) {
            try {
                await updateDoc(doc(db, 'users', user.uid), {
                    preferences: prefs
                });
            } catch (e) {
                console.error('Failed to save preferences to Firestore:', e);
            }
        }
    };

    const setColorMode = (mode: ColorMode) => {
        setColorModeState(mode);
        persistPreferences({ colorMode: mode, accessibilityMode, theme });
    };

    const setAccessibilityMode = (mode: AccessibilityMode) => {
        setAccessibilityModeState(mode);
        persistPreferences({ colorMode, accessibilityMode: mode, theme });
    };

    const setTheme = (newTheme: ThemeVariant) => {
        setThemeState(newTheme);
        persistPreferences({ colorMode, accessibilityMode, theme: newTheme });
    };

    return (
        <ThemeContext.Provider value={{
            colorMode,
            accessibilityMode,
            theme,
            effectiveColorMode,
            setColorMode,
            setAccessibilityMode,
            setTheme
        }}>
            {children}
        </ThemeContext.Provider>
    );
}

export function useTheme() {
    const context = useContext(ThemeContext);
    if (!context) {
        throw new Error('useTheme must be used within a ThemeProvider');
    }
    return context;
}
