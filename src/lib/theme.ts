import React from 'react';

/**
 * Theme Management
 * 
 * WHY:
 * Each cafe tenant has unique brand identities (colors, typography, curves).
 * Instead of generating bloated separate stylesheets or dynamic class compilers,
 * we inject CSS custom properties (--primary, --bg, --text, --font, --radius)
 * at the root layout of each tenant route (/c/[slug]). All UI components reference
 * these CSS variables directly.
 */

export interface CafeThemeConfig {
  primaryColor: string;
  bgColor: string;
  textColor: string;
  fontFamily: string;
  borderRadius: string;
}

export function generateThemeStyles(theme: CafeThemeConfig): React.CSSProperties {
  return {
    ['--primary' as string]: theme.primaryColor,
    ['--bg' as string]: theme.bgColor,
    ['--text' as string]: theme.textColor,
    ['--font' as string]: theme.fontFamily,
    ['--radius' as string]: theme.borderRadius,
  } as React.CSSProperties;
}
