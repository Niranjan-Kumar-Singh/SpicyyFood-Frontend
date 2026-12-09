import { createContext, useContext, useEffect, useState } from 'react';
import PropTypes from 'prop-types';

const STORAGE_KEY = 'spicyyfood_preferences';

const DEFAULT_PREFERENCES = {
  darkMode: false,
  currency: 'INR',
  language: 'en',
  profileVisibility: 'public',
  emailNotifications: true,
  smsNotifications: false,
  pushNotifications: true,
  defaultPaymentMethod: 'UPI',
  lastOrderType: 'dinein',
  lastTableNumber: '',
};

const PreferencesContext = createContext();

export function PreferencesProvider({ children }) {
  const [preferences, setPreferences] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...DEFAULT_PREFERENCES, ...JSON.parse(saved) } : DEFAULT_PREFERENCES;
    } catch {
      return DEFAULT_PREFERENCES;
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (preferences.darkMode) {
      root.setAttribute('data-theme', 'dark');
      root.style.colorScheme = 'dark';
    } else {
      root.setAttribute('data-theme', 'light');
      root.style.colorScheme = 'light';
    }
    const themeMeta = document.querySelector('meta[name="theme-color"]');
    if (themeMeta) {
      themeMeta.setAttribute('content', preferences.darkMode ? '#0f0e0d' : '#fbf8f3');
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(preferences));
    } catch (error) {
      console.error('Failed to save preferences:', error);
    }
  }, [preferences]);

  const updatePreferences = (patch) => {
    setPreferences((prev) => ({ ...prev, ...patch }));
  };

  const toggleDarkMode = () => {
    setPreferences((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  };

  return (
    <PreferencesContext.Provider value={{ preferences, updatePreferences, toggleDarkMode }}>
      {children}
    </PreferencesContext.Provider>
  );
}

PreferencesProvider.propTypes = {
  children: PropTypes.node.isRequired,
};

// eslint-disable-next-line react-refresh/only-export-components
export const usePreferences = () => useContext(PreferencesContext);
