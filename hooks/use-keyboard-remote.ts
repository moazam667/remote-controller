'use client';

import { useEffect, useCallback } from 'react';

export interface KeyboardRemoteConfig {
  enabled?: boolean;
  onCommand?: (command: string) => void;
}

/**
 * Custom hook for keyboard remote control
 * Allows controlling TV with keyboard shortcuts
 */
export function useKeyboardRemote(config: KeyboardRemoteConfig = {}) {
  const { enabled = true, onCommand } = config;

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      // Ignore if typing in an input field
      const target = event.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.contentEditable === 'true'
      ) {
        return;
      }

      const key = event.key.toLowerCase();
      const code = event.code;

      let command: string | null = null;

      // Arrow keys - navigation
      if (code === 'ArrowUp') {
        command = 'up';
        event.preventDefault();
      } else if (code === 'ArrowDown') {
        command = 'down';
        event.preventDefault();
      } else if (code === 'ArrowLeft') {
        command = 'left';
        event.preventDefault();
      } else if (code === 'ArrowRight') {
        command = 'right';
        event.preventDefault();
      }

      // WASD keys - alternative navigation
      if (key === 'w') {
        command = 'up';
        event.preventDefault();
      } else if (key === 's') {
        command = 'down';
        event.preventDefault();
      } else if (key === 'a') {
        command = 'left';
        event.preventDefault();
      } else if (key === 'd') {
        command = 'right';
        event.preventDefault();
      }

      // Enter/Space - select/play
      if (key === 'enter') {
        command = 'select';
        event.preventDefault();
      } else if (key === ' ') {
        command = 'play';
        event.preventDefault();
      }

      // Home key
      if (code === 'Home' || key === 'h') {
        command = 'home';
        event.preventDefault();
      }

      // Escape/Backspace - back
      if (code === 'Escape' || code === 'Backspace') {
        command = 'back';
        event.preventDefault();
      }

      // Power toggle
      if (key === 'p') {
        command = 'power_toggle';
        event.preventDefault();
      }

      // Volume control
      if (key === '+' || key === '=' || code === 'BracketRight') {
        command = 'volume_up';
        event.preventDefault();
      } else if (key === '-' || key === '_' || code === 'BracketLeft') {
        command = 'volume_down';
        event.preventDefault();
      }

      // Media controls
      if (code === 'MediaPlayPause') {
        command = 'play';
        event.preventDefault();
      } else if (code === 'MediaTrackNext') {
        command = 'next';
        event.preventDefault();
      } else if (code === 'MediaTrackPrevious') {
        command = 'previous';
        event.preventDefault();
      }

      // App shortcuts
      if (key === 'y') {
        command = 'youtube';
        event.preventDefault();
      } else if (key === 'n') {
        command = 'netflix';
        event.preventDefault();
      } else if (key === 'r') {
        command = 'prime';
        event.preventDefault();
      }

      if (command && onCommand) {
        console.log('[v0] Keyboard shortcut activated:', command);
        onCommand(command);
      }
    },
    [enabled, onCommand]
  );

  useEffect(() => {
    if (!enabled) return;

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [enabled, handleKeyDown]);

  return {
    shortcuts: {
      'Arrow Keys / WASD': 'Navigate',
      'Enter / Space': 'Select / Play',
      'Escape / Backspace': 'Back',
      'Home / H': 'Home',
      'P': 'Power Toggle',
      '+/- or [/]': 'Volume',
      'Y': 'YouTube',
      'N': 'Netflix',
      'R': 'Prime Video',
      'Media Keys': 'Media Control',
    },
  };
}
