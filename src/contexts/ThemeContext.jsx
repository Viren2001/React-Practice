import React, { createContext, useContext, useState, useEffect } from 'react';

export const PALETTES = [
  {
    id: 'ledger',
    name: 'Editorial Ledger',
    description: 'Warm paper & forest pine',
    swatches: {
      light: ['#F6F4EF', '#1B4D3E', '#B84325'],
      dark: ['#111315', '#4BA886', '#C84D2D'],
    },
  },
  {
    id: 'swiss',
    name: 'Swiss Private Bank',
    description: 'Alabaster & midnight navy',
    swatches: {
      light: ['#F5F6F8', '#16325B', '#B7791F'],
      dark: ['#0E1116', '#5B8DEF', '#E0A443'],
    },
  },
  {
    id: 'fintech',
    name: 'Neo-Fintech Slate',
    description: 'Cool mist & cobalt blue',
    swatches: {
      light: ['#F4F7FA', '#2563EB', '#0F766E'],
      dark: ['#0B0F14', '#60A5FA', '#2DD4BF'],
    },
  },
  {
    id: 'obsidian',
    name: 'Obsidian & Sage',
    description: 'Warm stone & muted sage',
    swatches: {
      light: ['#F7F6F2', '#3D5A4C', '#C2593F'],
      dark: ['#121312', '#74A88E', '#E37B60'],
    },
  },
];

const VALID_PALETTE_IDS = new Set(PALETTES.map((p) => p.id));

const ThemeContext = createContext();

export const ThemeProvider = ({ children }) => {
  const [isDarkMode, setIsDarkMode] = useState(() => {
    const savedTheme = localStorage.getItem('theme');
    return savedTheme === 'dark';
  });

  const [palette, setPaletteState] = useState(() => {
    const savedPalette = localStorage.getItem('palette');
    return VALID_PALETTE_IDS.has(savedPalette) ? savedPalette : 'ledger';
  });

  useEffect(() => {
    localStorage.setItem('theme', isDarkMode ? 'dark' : 'light');
    if (isDarkMode) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('palette', palette);
    document.documentElement.dataset.palette = palette;
  }, [palette]);

  const toggleTheme = () => setIsDarkMode((prev) => !prev);

  const setPalette = (nextPalette) => {
    if (VALID_PALETTE_IDS.has(nextPalette)) {
      setPaletteState(nextPalette);
    }
  };

  return (
    <ThemeContext.Provider
      value={{ isDarkMode, toggleTheme, palette, setPalette, palettes: PALETTES }}
    >
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider');
  }
  return context;
};
