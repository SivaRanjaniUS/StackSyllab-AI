import { useState, useEffect } from 'react';
import { ThemeContext } from './ThemeContext';

function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(() => {
    const savedTheme = localStorage.getItem(
      'stacksyllab-theme'
    );

    return savedTheme === 'light' ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute(
      'data-theme',
      theme
    );

    localStorage.setItem('stacksyllab-theme', theme);
  }, [theme]);

  function toggleTheme() {
    setTheme((previousTheme) =>
      previousTheme === 'dark' ? 'light' : 'dark'
    );
  }

  function changeTheme(selectedTheme) {
    if (
      selectedTheme === 'dark' ||
      selectedTheme === 'light'
    ) {
      setTheme(selectedTheme);
    }
  }

  return (
    <ThemeContext.Provider
      value={{
        theme,
        toggleTheme,
        changeTheme,
      }}
    >
      {children}
    </ThemeContext.Provider>
  );
}

export default ThemeProvider;