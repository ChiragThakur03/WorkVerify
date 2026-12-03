import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { AppTheme } from '../lib/themeManager';

interface ThemeToggleButtonProps {
  theme: AppTheme;
  onToggle: () => void;
  compact?: boolean;
}

export const ThemeToggleButton: React.FC<ThemeToggleButtonProps> = ({
  theme,
  onToggle,
  compact = false,
}) => {
  const isDark = theme === 'dark';

  return (
    <button
      type="button"
      onClick={onToggle}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      className="wv-btn wv-btn--compact"
    >
      {isDark ? (
        <>
          <Sun className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!compact && <span>Light</span>}
        </>
      ) : (
        <>
          <Moon className="w-4 h-4 shrink-0" aria-hidden="true" />
          {!compact && <span>Dark</span>}
        </>
      )}
    </button>
  );
};
