// Tests display preference defaults, migration, persistence, and validation.

import { afterEach, describe, expect, it, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const bootstrapScript = readFileSync('public/settings-bootstrap.js', 'utf8');

function installBrowser(storage: Record<string, string> = {}) {
  const values = new Map(Object.entries(storage));
  const localStorage = {
    getItem: (key: string) => values.get(key) ?? null,
    setItem: (key: string, value: string) => values.set(key, value),
  };
  const root = {
    dataset: {} as Record<string, string>,
    classList: { toggle: vi.fn() },
  };

  vi.stubGlobal('window', {
    localStorage,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
  vi.stubGlobal('document', { documentElement: root });

  return { values, root };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.resetModules();
});

describe('display settings', () => {
  it('uses defaults for absent, malformed, and unsupported stored data', async () => {
    vi.resetModules();
    const { DEFAULT_SETTINGS, parseStoredSettings } = await import('./settings');

    expect(DEFAULT_SETTINGS).toMatchObject({ musicMuted: true, musicVolume: 0.5 });
    expect(parseStoredSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseStoredSettings('{invalid')).toEqual(DEFAULT_SETTINGS);
    expect(parseStoredSettings('{"font":"comic-sans","colorScheme":"neon"}')).toEqual(
      DEFAULT_SETTINGS,
    );
    expect(parseStoredSettings('{"font":"geist-mono","colorScheme":"neon"}')).toEqual({
      font: 'geist-mono',
      colorScheme: 'industrial',
      musicMuted: true,
      musicVolume: 0.5,
    });
    expect(parseStoredSettings('{"musicMuted":"false","musicVolume":2}')).toEqual(DEFAULT_SETTINGS);
    expect(parseStoredSettings('{"musicMuted":false,"musicVolume":0.8}')).toMatchObject({
      musicMuted: false,
      musicVolume: 0.8,
    });
  });

  it('migrates existing accessibility choices and persists later changes globally', async () => {
    const browser = installBrowser({
      'dyslexic-font': 'true',
      'colorblind-mode': 'true',
    });
    vi.resetModules();
    const { getSettings, setSettings, SETTINGS_STORAGE_KEY } = await import('./settings');

    expect(getSettings()).toEqual({
      font: 'open-dyslexic',
      colorScheme: 'colorblind',
      musicMuted: true,
      musicVolume: 0.5,
    });
    expect(JSON.parse(browser.values.get(SETTINGS_STORAGE_KEY)!)).toEqual(getSettings());

    setSettings({
      font: 'geist-mono',
      colorScheme: 'blueprint',
      musicMuted: false,
      musicVolume: 0.75,
    });

    expect(getSettings()).toEqual({
      font: 'geist-mono',
      colorScheme: 'blueprint',
      musicMuted: false,
      musicVolume: 0.75,
    });
    expect(JSON.parse(browser.values.get(SETTINGS_STORAGE_KEY)!)).toEqual(getSettings());
    expect(browser.root.dataset).toEqual({
      fontFamily: 'geist-mono',
      colorScheme: 'blueprint',
    });
  });

  it('applies and persists mutually exclusive color schemes', async () => {
    const browser = installBrowser();
    const { getSettings, setSettings, SETTINGS_STORAGE_KEY } = await import('./settings');

    setSettings({ colorScheme: 'colorblind' });
    expect(getSettings().colorScheme).toBe('colorblind');
    expect(JSON.parse(browser.values.get(SETTINGS_STORAGE_KEY)!).colorScheme).toBe('colorblind');
    expect(browser.root.dataset.colorScheme).toBe('colorblind');
    expect(browser.root.classList.toggle).toHaveBeenCalledWith('colorblind-mode', true);
    expect(browser.root.classList.toggle).toHaveBeenCalledWith('blueprint-mode', false);

    browser.root.classList.toggle.mockClear();
    setSettings({ colorScheme: 'blueprint' });
    expect(JSON.parse(browser.values.get(SETTINGS_STORAGE_KEY)!).colorScheme).toBe('blueprint');
    expect(browser.root.dataset.colorScheme).toBe('blueprint');
    expect(browser.root.classList.toggle).toHaveBeenCalledWith('colorblind-mode', false);
    expect(browser.root.classList.toggle).toHaveBeenCalledWith('blueprint-mode', true);

    browser.root.classList.toggle.mockClear();
    setSettings({ colorScheme: 'industrial' });
    expect(browser.root.dataset.colorScheme).toBe('industrial');
    expect(browser.root.classList.toggle).toHaveBeenCalledWith('colorblind-mode', false);
    expect(browser.root.classList.toggle).toHaveBeenCalledWith('blueprint-mode', false);
  });

  it.each<Record<string, string>>([
    { 'roborally.settings': '{"font":"geist-mono","colorScheme":"colorblind"}' },
    { 'roborally.settings': '{"font":"open-dyslexic","colorScheme":"high-contrast"}' },
    { 'roborally.settings': '{"colorScheme":"blueprint"}' },
    { 'roborally.settings': '{"colorScheme":"industrial"}' },
    { 'dyslexic-font': 'true', 'colorblind-mode': 'true' },
    { 'roborally.settings': '{"font":"invalid","colorScheme":"invalid"}' },
    { 'roborally.settings': '{invalid', 'colorblind-mode': 'true' },
  ])('matches loaded display settings before first paint: %o', async (storage) => {
    const browser = installBrowser(storage);
    const { getSettings } = await import('./settings');
    const consoleStub = { warn: vi.fn() };

    runInNewContext(bootstrapScript, {
      document,
      localStorage: window.localStorage,
      console: consoleStub,
    });

    const settings = getSettings();
    expect(browser.root.dataset).toEqual({
      fontFamily: settings.font,
      colorScheme: settings.colorScheme,
    });
    expect(browser.root.classList.toggle).toHaveBeenCalledWith(
      'dyslexic-mode',
      settings.font === 'open-dyslexic',
    );
    expect(browser.root.classList.toggle).toHaveBeenCalledWith(
      'colorblind-mode',
      settings.colorScheme === 'colorblind',
    );
    expect(browser.root.classList.toggle).toHaveBeenCalledWith(
      'blueprint-mode',
      settings.colorScheme === 'blueprint',
    );
  });

  it('prefers the new settings key over legacy values and applies saved values immediately', async () => {
    const browser = installBrowser({
      'roborally.settings': '{"font":"geist-mono","colorScheme":"blueprint"}',
      'dyslexic-font': 'true',
      'colorblind-mode': 'true',
    });
    vi.resetModules();
    const { getSettings, applyToDocument } = await import('./settings');

    const settings = getSettings();
    applyToDocument(settings);

    expect(settings).toEqual({
      font: 'geist-mono',
      colorScheme: 'blueprint',
      musicMuted: true,
      musicVolume: 0.5,
    });
    expect(browser.root.dataset).toEqual({
      fontFamily: 'geist-mono',
      colorScheme: 'blueprint',
    });
  });
});
