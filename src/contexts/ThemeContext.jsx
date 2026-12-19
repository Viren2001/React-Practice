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

function buildFaviconDataUri(primary, accent, markColor) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect x="2" y="2" width="28" height="28" rx="8" fill="${primary}"/><path d="M10 10.5H21M10 16H18.5M10 21.5H21" stroke="${markColor}" stroke-width="2.6" stroke-linecap="round"/><circle cx="22.5" cy="16" r="2.2" fill="${accent}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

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
      document.documentElement.style.colorScheme = 'dark';
    } else {
      document.documentElement.classList.remove('dark');
      document.documentElement.style.colorScheme = 'light';
    }
  }, [isDarkMode]);

  useEffect(() => {
    localStorage.setItem('palette', palette);
    document.documentElement.dataset.palette = palette;
  }, [palette]);

  useEffect(() => {
    const activePalette = PALETTES.find((p) => p.id === palette) || PALETTES[0];
    const [bg, primary, accent] = isDarkMode
      ? activePalette.swatches.dark
      : activePalette.swatches.light;
    const markColor = isDarkMode ? bg : '#FAF8F4';

    const iconLink = document.querySelector("link[rel='icon']");
    if (iconLink) {
      iconLink.setAttribute('href', buildFaviconDataUri(primary, accent, markColor));
    }

    let themeMeta = document.querySelector('meta[name="theme-color"]');
    if (!themeMeta) {
      themeMeta = document.createElement('meta');
      themeMeta.setAttribute('name', 'theme-color');
      document.head.appendChild(themeMeta);
    }
    themeMeta.setAttribute('content', primary);
  }, [palette, isDarkMode]);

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
