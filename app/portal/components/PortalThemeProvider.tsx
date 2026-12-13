'use client';

import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { MotionConfig } from 'framer-motion';
import { portalSound } from '@/lib/portal-sound';

type PortalTheme = 'dark' | 'light';

interface PortalThemeContextValue {
  theme: PortalTheme;
  isDark: boolean;
  toggleTheme: () => void;
  setTheme: (next: PortalTheme) => void;
  soundEnabled: boolean;
  toggleSound: () => void;
  playSound: (cue: 'click' | 'success' | 'toggle' | 'alert') => void;
}

const PortalThemeContext = createContext<PortalThemeContextValue | null>(null);

const THEME_STORAGE_KEY = 'netavise_portal_theme';
const SOUND_STORAGE_KEY = 'netavise_portal_sound';

export function PortalThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<PortalTheme>('dark');
  const [soundEnabled, setSoundEnabled] = useState<boolean>(true);

  useEffect(() => {
    const savedTheme = localStorage.getItem(THEME_STORAGE_KEY);
    if (savedTheme === 'light' || savedTheme === 'dark') {
      setThemeState(savedTheme);
    }

    const savedSound = localStorage.getItem(SOUND_STORAGE_KEY);
    if (savedSound === 'false') {
      setSoundEnabled(false);
      portalSound.setMuted(true);
    }
  }, []);

  const setTheme = useCallback((next: PortalTheme) => {
    setThemeState(next);
    localStorage.setItem(THEME_STORAGE_KEY, next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => {
      const next: PortalTheme = prev === 'dark' ? 'light' : 'dark';
      localStorage.setItem(THEME_STORAGE_KEY, next);
      return next;
    });
    portalSound.play('toggle');
  }, []);

  const toggleSound = useCallback(() => {
    setSoundEnabled((prev) => {
      const next = !prev;
      localStorage.setItem(SOUND_STORAGE_KEY, String(next));
      portalSound.setMuted(!next);
      if (next) {
        portalSound.play('toggle');
      }
      return next;
    });
  }, []);

  const playSound = useCallback((cue: 'click' | 'success' | 'toggle' | 'alert') => {
    portalSound.play(cue);
  }, []);

  return (
    <MotionConfig reducedMotion="user">
      <PortalThemeContext.Provider
        value={{
          theme,
          isDark: theme === 'dark',
          toggleTheme,
          setTheme,
          soundEnabled,
          toggleSound,
          playSound,
        }}
      >
        {children}
      </PortalThemeContext.Provider>
    </MotionConfig>
  );
}

export function usePortalTheme() {
  const ctx = useContext(PortalThemeContext);
  if (!ctx) {
    throw new Error('usePortalTheme must be used inside PortalThemeProvider');
  }
  return ctx;
}