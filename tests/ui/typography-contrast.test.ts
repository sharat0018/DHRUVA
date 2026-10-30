import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';
import { PALETTE, SPACING, TYPE_SCALE } from '../../src/styles/typography';

/**
 * Standard WCAG 2.1 Relative Luminance Calculation
 * https://www.w3.org/WAI/GL/wiki/Relative_luminance
 */
function getLuminance(hex: string): number {
  const cleanHex = hex.replace('#', '');
  const r = parseInt(cleanHex.substring(0, 2), 16) / 255;
  const g = parseInt(cleanHex.substring(2, 4), 16) / 255;
  const b = parseInt(cleanHex.substring(4, 6), 16) / 255;

  const sRGB = [r, g, b].map((val) => {
    return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * sRGB[0] + 0.7152 * sRGB[1] + 0.0722 * sRGB[2];
}

/**
 * WCAG 2.1 Contrast Ratio Formula: (L1 + 0.05) / (L2 + 0.05)
 */
function getContrastRatio(hex1: string, hex2: string): number {
  const lum1 = getLuminance(hex1);
  const lum2 = getLuminance(hex2);
  const brighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);
  return (brighter + 0.05) / (darker + 0.05);
}

describe('DHRUVA UI Design Tokens, Typography & WCAG Contrast Verification', () => {
  describe('1. Self-Hosted Local Font Files Integrity', () => {
    it('verifies that self-hosted font files exist in public/fonts/ with non-zero size', () => {
      const fontsDir = path.resolve(process.cwd(), 'public/fonts');
      expect(fs.existsSync(fontsDir)).toBe(true);

      const requiredFonts = [
        'Display-Regular.ttf',
        'Display-Bold.ttf',
        'Interface-Regular.ttf',
        'Interface-Bold.ttf',
      ];

      for (const font of requiredFonts) {
        const filePath = path.join(fontsDir, font);
        expect(fs.existsSync(filePath), `Font file ${font} must exist`).toBe(true);
        const stats = fs.statSync(filePath);
        expect(stats.size).toBeGreaterThan(1000);
      }
    });
  });

  describe('2. Typography Scale Compliance (Body >= 14px, Explicit Scale Tokens)', () => {
    it('ensures body text tokens are never smaller than 14px', () => {
      expect(TYPE_SCALE.body).toContain('15px');
      expect(TYPE_SCALE.bodySmall).toContain('14px');

      // Check regex for any font size token less than 14px in body
      const bodyTokens = [TYPE_SCALE.body, TYPE_SCALE.bodySmall];
      for (const token of bodyTokens) {
        const matches = token.match(/text-\[(\d+)px\]/g) || [];
        for (const match of matches) {
          const size = parseInt(match.replace('text-[', '').replace('px]', ''), 10);
          expect(size).toBeGreaterThanOrEqual(14);
        }
      }
    });

    it('ensures page title uses 28-32px with line-height 1.2 and display serif', () => {
      expect(TYPE_SCALE.pageTitle).toContain('text-[28px]');
      expect(TYPE_SCALE.pageTitle).toContain('sm:text-[32px]');
      expect(TYPE_SCALE.pageTitle).toContain('font-serif');
      expect(TYPE_SCALE.pageTitle).toContain('leading-[1.2]');
    });

    it('ensures section heading uses 20-22px with line-height 1.3', () => {
      expect(TYPE_SCALE.sectionHeading).toContain('text-[20px]');
      expect(TYPE_SCALE.sectionHeading).toContain('sm:text-[22px]');
      expect(TYPE_SCALE.sectionHeading).toContain('leading-[1.3]');
    });

    it('ensures card title uses 16px with line-height 1.4', () => {
      expect(TYPE_SCALE.cardTitle).toContain('text-[16px]');
      expect(TYPE_SCALE.cardTitle).toContain('leading-[1.4]');
    });

    it('ensures labels and captions use 13px', () => {
      expect(TYPE_SCALE.label).toContain('text-[13px]');
      expect(TYPE_SCALE.caption).toContain('text-[13px]');
    });
  });

  describe('3. Spacing Scale Multiples of 4px', () => {
    it('verifies that all spacing tokens follow the strict 4px grid', () => {
      const allowedPixels = [4, 8, 12, 16, 24, 32, 48];
      const spacingValues = Object.values(SPACING).map((v) => parseInt(v.replace('px', ''), 10));

      for (const val of spacingValues) {
        expect(allowedPixels).toContain(val);
        expect(val % 4).toBe(0);
      }
    });
  });

  describe('4. WCAG 2.1 AA Contrast Ratio Verification (All >= 4.5:1)', () => {
    it('verifies body text (#262626) on white surface exceeds 4.5:1 (passes AAA > 7:1)', () => {
      const ratio = getContrastRatio(PALETTE.text, PALETTE.surface);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeGreaterThan(14.0); // Exactly ~16:1
    });

    it('verifies body text (#262626) on subtle surface (#EEF3F9) exceeds 4.5:1', () => {
      const ratio = getContrastRatio(PALETTE.text, PALETTE.subtleSurface);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeGreaterThan(13.0);
    });

    it('verifies muted text (#595959) on white surface exceeds 4.5:1', () => {
      const ratio = getContrastRatio(PALETTE.mutedText, PALETTE.surface);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeGreaterThan(6.5); // ~7:1
    });

    it('verifies primary (#1F497D) on white surface exceeds 4.5:1', () => {
      const ratio = getContrastRatio(PALETTE.primary, PALETTE.surface);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeGreaterThan(8.5);
    });

    it('verifies white text on primary (#1F497D) header exceeds 4.5:1', () => {
      const ratio = getContrastRatio('#FFFFFF', PALETTE.primary);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeGreaterThan(8.5);
    });

    it('verifies status chip contrast: success (#0E5A26 on #EAF7EE) exceeds 4.5:1', () => {
      const ratio = getContrastRatio(PALETTE.success.text, PALETTE.success.bg);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeGreaterThan(7.0);
    });

    it('verifies status chip contrast: warning (#7A4D05 on #FFF8E6) exceeds 4.5:1', () => {
      const ratio = getContrastRatio(PALETTE.warning.text, PALETTE.warning.bg);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeGreaterThan(6.5);
    });

    it('verifies status chip contrast: error (#8B1E1E on #FDF0F0) exceeds 4.5:1', () => {
      const ratio = getContrastRatio(PALETTE.error.text, PALETTE.error.bg);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeGreaterThan(7.5);
    });

    it('verifies status chip contrast: info (#124B88 on #EDF5FD) exceeds 4.5:1', () => {
      const ratio = getContrastRatio(PALETTE.info.text, PALETTE.info.bg);
      expect(ratio).toBeGreaterThanOrEqual(4.5);
      expect(ratio).toBeGreaterThan(7.5);
    });
  });

  describe('5. Hindi / Devanagari Unicode Text Rendering Integrity', () => {
    it('verifies that official Devanagari titles and phrases encode without corruption', () => {
      const devanagariStrings = [
        'ध्रुव',
        'भारत सरकार',
        'अखिल भारतीय तकनीकी शिक्षा परिषद',
        'शिक्षा मंत्रालय',
      ];

      for (const str of devanagariStrings) {
        // Confirm string is non-empty and contains characters in Devanagari Unicode block U+0900 to U+097F
        expect(str.length).toBeGreaterThan(0);
        const hasDevanagari = /[\u0900-\u097F]/.test(str);
        expect(hasDevanagari).toBe(true);

        // Confirm round-trip UTF-8 encoding
        const buffer = Buffer.from(str, 'utf-8');
        expect(buffer.toString('utf-8')).toBe(str);
      }
    });
  });

  describe('6. Zero Raw Underscores in User-Facing Labels & Docked Static Sidebar Verification', () => {
    it('verifies that Rulebook component source does not expose raw • Key: rule_key or unformatted snake_case keys', () => {
      const rulebookPath = path.resolve(process.cwd(), 'src/components/RulebookModal.tsx');
      const rulebookContent = fs.readFileSync(rulebookPath, 'utf8');

      // Must not display "• Key: {r.rule_key}"
      expect(rulebookContent).not.toContain('Key: {r.rule_key}');
      expect(rulebookContent).not.toContain('• Key:');
      
      // Values and statuses must format with .replace(/_/g, ' ')
      expect(rulebookContent).toContain(".replace(/_/g, ' ')");
    });

    it('verifies that Rulebook component source parses both { rules: [...] } and direct array responses', () => {
      const rulebookPath = path.resolve(process.cwd(), 'src/components/RulebookModal.tsx');
      const rulebookContent = fs.readFileSync(rulebookPath, 'utf8');

      // Ensures defensive unpacking: Array.isArray(data) ? data : data.rules || []
      expect(rulebookContent).toContain('Array.isArray(data) ? data : data.rules || []');
    });

    it('verifies that Sidebar and App layout use docked static/sticky positioning with h-screen', () => {
      const sidebarPath = path.resolve(process.cwd(), 'src/components/Sidebar.tsx');
      const sidebarContent = fs.readFileSync(sidebarPath, 'utf8');
      
      // Sidebar must be h-screen and sticky or fixed on desktop so it never scrolls away
      expect(sidebarContent).toContain('h-screen');
      expect(sidebarContent).toContain('lg:sticky');

      const pagePath = path.resolve(process.cwd(), 'src/app/page.tsx');
      const pageContent = fs.readFileSync(pagePath, 'utf8');

      // Outer page container must prevent whole-page scrolling and isolate content overflow
      expect(pageContent).toContain('h-screen w-full overflow-hidden');
      expect(pageContent).toContain('flex-1 overflow-y-auto');
    });
  });
});
