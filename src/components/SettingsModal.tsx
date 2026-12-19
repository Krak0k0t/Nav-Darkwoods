import React, { useEffect, useState } from 'react';
import { audioEngine } from '../game/audio';
import { getT, isRtlLanguage, LANGUAGE_OPTIONS } from '../game/i18n';
import { DEFAULT_KEY_BINDINGS, formatKeyCode } from '../game/settings';
import {
  DifficultyLevel,
  GameSettings,
  GraphicsQuality,
  KeyBindings,
  LanguageCode,
  MouseAction,
} from '../game/types';
import { useUIContext } from '../context/UIContext';
import { clampUiScale } from '../game/uiState';
import { MusicCarousel } from './MusicCarousel';

interface SettingsModalProps {
  settings: GameSettings;
  isFullscreen: boolean;
  onUpdateSettings: (next: GameSettings) => void;
  onToggleFullscreen: () => void;
  onClose: () => void;
}

type SettingsTab = 'general' | 'audio' | 'controls';
type RebindableKey = Exclude<keyof KeyBindings, 'mouseRight' | 'mouseMiddle'>;

const REBINDABLE_KEYS: RebindableKey[] = [
  'heroJump',
  'abilityQ',
  'abilityW',
  'abilityE',
  'cmdMove',
  'cmdAttack',
  'cmdStop',
  'panUp',
  'panDown',
  'panLeft',
  'panRight',
  'rotateLeft',
  'rotateRight',
  'selectHero',
  'selectHero2',
  'selectArmy',
  'selectBarracks',
  'selectStronghold',
  'pause',
];

type ControlRow =
  | { kind: 'mouseLeft' }
  | { kind: 'mouseRight' }
  | { kind: 'mouseMiddle' }
  | { kind: 'key'; actionKey: RebindableKey }
  | { kind: 'reset' };

const CONTROL_ROWS: ControlRow[] = [
  { kind: 'mouseLeft' },
  { kind: 'mouseRight' },
  { kind: 'mouseMiddle' },
  ...REBINDABLE_KEYS.map((actionKey) => ({ kind: 'key' as const, actionKey })),
  { kind: 'reset' },
];

const DESKTOP_CONTROLS_PAGE_SIZE = 8;
const SHORT_CONTROLS_PAGE_SIZE = 5;

const DIFFICULTIES: DifficultyLevel[] = ['story', 'normal', 'hard', 'nightmare'];
const GRAPHICS_LEVELS: GraphicsQuality[] = ['low', 'medium', 'high', 'cinematic'];
const MOUSE_ACTIONS: MouseAction[] = ['hero_jump', 'order', 'rotate_camera', 'thunder_clap'];

interface MetalSwitchProps {
  checked: boolean;
  label: string;
  testId?: string;
  onToggle: () => void;
}

const MetalSwitch: React.FC<MetalSwitchProps> = React.memo(({ checked, label, testId, onToggle }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    data-testid={testId}
    onClick={() => {
      audioEngine.playMechClick();
      onToggle();
    }}
    className={`slavic-metal-switch ${checked ? 'slavic-metal-switch-active' : ''}`}
  >
    <span className="slavic-metal-switch-thumb" aria-hidden="true" />
  </button>
));

export const SettingsModal: React.FC<SettingsModalProps> = React.memo(({
  settings,
  isFullscreen,
  onUpdateSettings,
  onToggleFullscreen,
  onClose,
}) => {
  const t = getT(settings.language);
  const { uiScale, isHighContrast, setUiScale, setIsHighContrast } = useUIContext();
  const [tab, setTab] = useState<SettingsTab>('general');
  const [controlsPage, setControlsPage] = useState(0);
  const [audioPage, setAudioPage] = useState(0);
  const [listeningKey, setListeningKey] = useState<RebindableKey | null>(null);
  const [isShortHeight, setIsShortHeight] = useState<boolean>(
    () => typeof window !== 'undefined' && window.innerHeight < 520,
  );

  useEffect(() => {
    const onResize = () => setIsShortHeight(window.innerHeight < 520);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const paginateAudio = isShortHeight;
  const controlsPageSize = paginateAudio ? SHORT_CONTROLS_PAGE_SIZE : DESKTOP_CONTROLS_PAGE_SIZE;
  const totalControlsPages = Math.ceil(CONTROL_ROWS.length / controlsPageSize);
  const safeControlsPage = Math.min(controlsPage, totalControlsPages - 1);

  const masterVolume = settings.masterVolume ?? 1;
  const voiceVolume = settings.voiceVolume ?? 0.85;
  const subtitlesEnabled = settings.subtitles ?? true;

  useEffect(() => {
    if (!listeningKey) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape' && listeningKey !== 'pause') {
        setListeningKey(null);
        return;
      }
      onUpdateSettings({
        ...settings,
        keyBindings: {
          ...settings.keyBindings,
          [listeningKey]: e.code,
        },
      });
      setListeningKey(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [listeningKey, settings, onUpdateSettings]);

  const setLang = (language: LanguageCode) => {
    onUpdateSettings({ ...settings, language });
  };

  const setDifficulty = (difficulty: DifficultyLevel) => {
    onUpdateSettings({ ...settings, difficulty });
  };

  const setGraphics = (graphics: GraphicsQuality) => {
    onUpdateSettings({ ...settings, graphics });
  };

  const resetBindings = () => {
    setListeningKey(null);
    onUpdateSettings({
      ...settings,
      keyBindings: { ...DEFAULT_KEY_BINDINGS },
    });
  };

  const rowClass =
    'flex items-center justify-between gap-2 pb-1 border-b border-[rgba(148,112,62,0.16)] last:border-b-0 last:pb-0';

  const pageStart = safeControlsPage * controlsPageSize;
  const pageControlRows = CONTROL_ROWS.slice(pageStart, pageStart + controlsPageSize);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-2 sm:p-3 pointer-events-none"
      role="dialog"
      aria-modal="true"
      aria-label={t.settings}
    >
      <div
        data-testid="settings-modal"
        className="pointer-events-auto slavic-wooden-board w-[min(740px,96vw)] h-[min(500px,92vh)] max-w-[780px] max-h-[540px] rounded border border-[#5c3d22] shadow-[0_14px_36px_rgba(0,0,0,0.92)] flex flex-col overflow-hidden"
      >
        {/* Ultra-Slim Header */}
        <div className="px-3.5 py-1.5 border-b border-[rgba(148,112,62,0.34)] flex items-center justify-between gap-2 shrink-0 bg-[#170f09]/75">
          <h2 className="font-body font-bold text-sm sm:text-base text-[#efe3c8] tracking-[0.14em] uppercase slavic-embossed">
            {t.settings}
          </h2>
          <button
            type="button"
            data-testid="settings-close-x"
            onClick={() => {
              audioEngine.playMechClick();
              onClose();
            }}
            aria-label={t.close}
            className="slavic-iron-rivet w-7 h-7 rounded-full text-xs font-bold text-[#dfd0b2] hover:text-[#f2d085] flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        {/* Strict 30% Left Menu / 70% Zero-Scroll Content Grid */}
        <div className="grid grid-cols-[30%_70%] flex-1 min-h-0 overflow-hidden">
          {/* Left 30% Column: Compact Leather Tags (gap-2) */}
          <nav
            aria-label={t.settings}
            data-testid="settings-sidebar"
            className="min-h-0 overflow-hidden p-2.5 border-r border-[rgba(148,112,62,0.28)] bg-[#140d07]/60 flex flex-col items-start gap-2"
          >
            <button
              type="button"
              data-testid="settings-tab-general"
              aria-current={tab === 'general' ? 'page' : undefined}
              onClick={() => {
                audioEngine.playMenuClick();
                setTab('general');
              }}
              className={`slavic-settings-tab cursor-pointer max-sm:!px-2 max-sm:!py-1.5 max-sm:!text-[10px] max-sm:!tracking-[0.04em] max-sm:w-full ${
                tab === 'general' ? 'slavic-settings-tab-active' : ''
              }`}
            >
              {t.generalTab}
            </button>

            <button
              type="button"
              data-testid="settings-tab-audio"
              aria-current={tab === 'audio' ? 'page' : undefined}
              onClick={() => {
                audioEngine.playMenuClick();
                setTab('audio');
              }}
              className={`slavic-settings-tab cursor-pointer max-sm:!px-2 max-sm:!py-1.5 max-sm:!text-[10px] max-sm:!tracking-[0.04em] max-sm:w-full ${
                tab === 'audio' ? 'slavic-settings-tab-active' : ''
              }`}
            >
              {t.audioMusicTab}
            </button>

            <button
              type="button"
              data-testid="settings-tab-controls"
              aria-current={tab === 'controls' ? 'page' : undefined}
              onClick={() => {
                audioEngine.playMenuClick();
                setTab('controls');
              }}
              className={`slavic-settings-tab cursor-pointer max-sm:!px-2 max-sm:!py-1.5 max-sm:!text-[10px] max-sm:!tracking-[0.04em] max-sm:w-full ${
                tab === 'controls' ? 'slavic-settings-tab-active' : ''
              }`}
            >
              {t.controls}
            </button>
          </nav>

          {/* Right 70% Column: Dense Single-Window Pane (Next/Back Pagination for Overflowing Tabs) */}
          <div
            data-testid="settings-content-scroll"
            className="h-full min-h-0 overflow-hidden px-3 sm:px-4 py-2 flex flex-col justify-between"
          >
            {tab === 'general' && (
              <div className="flex flex-col gap-1.5 sm:gap-2">
                {/* Row 1: Fullscreen */}
                <div className={rowClass}>
                  <span className="text-xs sm:text-sm font-semibold text-[#e6d7bd]">
                    {t.fullscreenEnter}
                  </span>
                  <MetalSwitch
                    checked={isFullscreen}
                    label={t.fullscreenEnter}
                    testId="settings-fullscreen-switch"
                    onToggle={onToggleFullscreen}
                  />
                </div>

                {/* Row 2: Difficulty */}
                <div className={rowClass}>
                  <span className="text-xs sm:text-sm font-semibold text-[#e6d7bd] shrink-0">
                    {t.difficulty}
                  </span>
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    {DIFFICULTIES.map((diff) => {
                      const active = settings.difficulty === diff;
                      const shortLabel = t.difficulties[diff].replace(/\s*\([^)]*\)\s*/g, '').trim() || t.difficulties[diff];
                      return (
                        <button
                          key={diff}
                          type="button"
                          title={t.difficulties[diff]}
                          onClick={() => {
                            audioEngine.playMenuClick();
                            setDifficulty(diff);
                          }}
                          className={`px-2 py-0.5 text-[11px] font-body font-semibold cursor-pointer ${
                            active ? 'slavic-bronze-seal' : 'slavic-seal text-[#dfd0b2]'
                          }`}
                        >
                          {shortLabel}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 3: Graphics Quality */}
                <div className={rowClass}>
                  <span className="text-xs sm:text-sm font-semibold text-[#e6d7bd] shrink-0">
                    {t.graphics}
                  </span>
                  <div className="flex flex-wrap items-center justify-end gap-1">
                    {GRAPHICS_LEVELS.map((gfx) => {
                      const active = settings.graphics === gfx;
                      return (
                        <button
                          key={gfx}
                          type="button"
                          onClick={() => {
                            audioEngine.playMenuClick();
                            setGraphics(gfx);
                          }}
                          className={`px-2 py-0.5 text-[11px] font-body font-semibold cursor-pointer ${
                            active ? 'slavic-bronze-seal' : 'slavic-seal text-[#dfd0b2]'
                          }`}
                        >
                          {t.graphicsLevels[gfx]}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Row 4: UI Scale */}
                <div className={rowClass}>
                  <label htmlFor="settings-ui-scale" className="text-xs sm:text-sm font-semibold text-[#e6d7bd]">
                    {t.uiScaleLabel}
                  </label>
                  <div className="flex items-center gap-2 shrink-0">
                    <input
                      id="settings-ui-scale"
                      data-testid="settings-ui-scale-slider"
                      type="range"
                      min={80}
                      max={150}
                      step={5}
                      value={Math.round(uiScale * 100)}
                      onChange={(e) => {
                        const nextScale = clampUiScale(Number(e.target.value) / 100);
                        setUiScale(nextScale);
                        onUpdateSettings({ ...settings, uiScale: nextScale });
                      }}
                      className="slavic-wood-slider w-28 sm:w-36"
                    />
                    <span className="w-9 text-right font-mono-num text-xs text-[#f2d085]">
                      {Math.round(uiScale * 100)}%
                    </span>
                  </div>
                </div>

                {/* Row 5: High Contrast */}
                <div className={rowClass}>
                  <span className="text-xs sm:text-sm font-semibold text-[#e6d7bd]">
                    {t.highContrastLabel}
                  </span>
                  <MetalSwitch
                    checked={isHighContrast}
                    label={t.highContrastLabel}
                    testId="settings-high-contrast-toggle"
                    onToggle={() => {
                      const next = !isHighContrast;
                      setIsHighContrast(next);
                      onUpdateSettings({ ...settings, highContrast: next });
                    }}
                  />
                </div>

                {/* Row 6: Language */}
                <div className={rowClass}>
                  <label htmlFor="settings-language-select" className="text-xs sm:text-sm font-semibold text-[#e6d7bd]">
                    {t.language}
                  </label>
                  <select
                    id="settings-language-select"
                    data-testid="settings-language-select"
                    dir={isRtlLanguage(settings.language) ? 'rtl' : 'ltr'}
                    value={settings.language}
                    onChange={(e) => setLang(e.target.value as LanguageCode)}
                    className="h-7 bg-[#16110c] border border-[#8e6d3d] rounded px-2 text-xs font-semibold text-[#f2d085] cursor-pointer focus:border-[#d4a250] focus:outline-none"
                  >
                    {LANGUAGE_OPTIONS.map((opt) => (
                      <option key={opt.code} value={opt.code}>
                        {opt.nativeName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {tab === 'audio' && (
              <>
                <div className="flex flex-col gap-1.5" data-testid="settings-audio-rows">
                  {(!paginateAudio || audioPage === 0) && (
                    <>
                      {/* Row 1: Master Volume */}
                      <div className={rowClass}>
                        <label htmlFor="settings-master-vol" className="text-xs sm:text-sm font-semibold text-[#e6d7bd]">
                          {t.masterVolume}
                        </label>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            id="settings-master-vol"
                            data-testid="settings-master-slider"
                            type="range"
                            min={0}
                            max={100}
                            value={Math.round(masterVolume * 100)}
                            onChange={(e) =>
                              onUpdateSettings({ ...settings, masterVolume: Number(e.target.value) / 100 })
                            }
                            className="slavic-wood-slider w-24 sm:w-40"
                          />
                          <span className="w-8 sm:w-9 text-right font-mono-num text-xs text-[#f2d085]">
                            {Math.round(masterVolume * 100)}%
                          </span>
                        </div>
                      </div>

                      {/* Row 2: Music Volume */}
                      <div className={rowClass}>
                        <label htmlFor="settings-music-vol" className="text-xs sm:text-sm font-semibold text-[#e6d7bd]">
                          {t.musicVolume}
                        </label>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            id="settings-music-vol"
                            data-testid="settings-music-slider"
                            type="range"
                            min={0}
                            max={100}
                            value={Math.round(settings.musicVolume * 100)}
                            onChange={(e) =>
                              onUpdateSettings({ ...settings, musicVolume: Number(e.target.value) / 100 })
                            }
                            className="slavic-wood-slider w-24 sm:w-40"
                          />
                          <span className="w-8 sm:w-9 text-right font-mono-num text-xs text-[#f2d085]">
                            {Math.round(settings.musicVolume * 100)}%
                          </span>
                        </div>
                      </div>

                      {/* Row 3: SFX Volume */}
                      <div className={rowClass}>
                        <label htmlFor="settings-sfx-vol" className="text-xs sm:text-sm font-semibold text-[#e6d7bd]">
                          {t.sfxVolume}
                        </label>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            id="settings-sfx-vol"
                            data-testid="settings-sfx-slider"
                            type="range"
                            min={0}
                            max={100}
                            value={Math.round(settings.sfxVolume * 100)}
                            onChange={(e) =>
                              onUpdateSettings({ ...settings, sfxVolume: Number(e.target.value) / 100 })
                            }
                            className="slavic-wood-slider w-24 sm:w-40"
                          />
                          <span className="w-8 sm:w-9 text-right font-mono-num text-xs text-[#f2d085]">
                            {Math.round(settings.sfxVolume * 100)}%
                          </span>
                        </div>
                      </div>

                      {/* Row 4: Voice Volume */}
                      <div className={rowClass}>
                        <label htmlFor="settings-voice-vol" className="text-xs sm:text-sm font-semibold text-[#e6d7bd]">
                          {t.voiceVolume}
                        </label>
                        <div className="flex items-center gap-2 shrink-0">
                          <input
                            id="settings-voice-vol"
                            data-testid="settings-voice-slider"
                            type="range"
                            min={0}
                            max={100}
                            value={Math.round(voiceVolume * 100)}
                            onChange={(e) =>
                              onUpdateSettings({ ...settings, voiceVolume: Number(e.target.value) / 100 })
                            }
                            className="slavic-wood-slider w-24 sm:w-40"
                          />
                          <span className="w-8 sm:w-9 text-right font-mono-num text-xs text-[#f2d085]">
                            {Math.round(voiceVolume * 100)}%
                          </span>
                        </div>
                      </div>

                      {/* Row 5: Mute All Sound */}
                      <div className={rowClass}>
                        <span className="text-xs sm:text-sm font-semibold text-[#e6d7bd]">
                          {t.mutedLabel}
                        </span>
                        <MetalSwitch
                          checked={settings.muted}
                          label={t.mutedLabel}
                          testId="settings-mute-switch"
                          onToggle={() => onUpdateSettings({ ...settings, muted: !settings.muted })}
                        />
                      </div>

                      {/* Row 6: Subtitles */}
                      <div className={rowClass}>
                        <span className="text-xs sm:text-sm font-semibold text-[#e6d7bd]">
                          {t.subtitlesLabel}
                        </span>
                        <MetalSwitch
                          checked={subtitlesEnabled}
                          label={t.subtitlesLabel}
                          testId="settings-subtitles-switch"
                          onToggle={() => onUpdateSettings({ ...settings, subtitles: !subtitlesEnabled })}
                        />
                      </div>
                    </>
                  )}

                  {(!paginateAudio || audioPage === 1) && (
                    <MusicCarousel language={settings.language} variant="compact" />
                  )}
                </div>

                {paginateAudio && (
                  <div className="pt-1.5 border-t border-[rgba(148,112,62,0.22)] flex items-center justify-between gap-2 shrink-0">
                    <button
                      type="button"
                      data-testid="settings-audio-prev"
                      disabled={audioPage === 0}
                      onClick={() => {
                        audioEngine.playMechClick();
                        setAudioPage(0);
                      }}
                      className={`h-6 px-3 text-[11px] font-body font-bold uppercase tracking-[0.1em] ${
                        audioPage === 0 ? 'slavic-seal opacity-40 cursor-not-allowed' : 'slavic-seal text-[#dfd0b2] cursor-pointer'
                      }`}
                    >
                      ‹ {t.prevPage}
                    </button>
                    <span className="font-mono-num text-[11px] text-[#cbb898]">{audioPage + 1} / 2</span>
                    <button
                      type="button"
                      data-testid="settings-audio-next"
                      disabled={audioPage === 1}
                      onClick={() => {
                        audioEngine.playMechClick();
                        setAudioPage(1);
                      }}
                      className={`h-6 px-3 text-[11px] font-body font-bold uppercase tracking-[0.1em] ${
                        audioPage === 1 ? 'slavic-seal opacity-40 cursor-not-allowed' : 'slavic-bronze-seal cursor-pointer'
                      }`}
                    >
                      {t.nextPage} ›
                    </button>
                  </div>
                )}
              </>
            )}

            {tab === 'controls' && (
              <>
                <div className="flex flex-col gap-1.5" data-testid="settings-controls-rows">
                  {pageControlRows.map((row) => {
                    if (row.kind === 'mouseLeft') {
                      return (
                        <div key="mouseLeft" className={rowClass}>
                          <span className="text-xs sm:text-sm font-semibold text-[#e6d7bd]">{t.mouseLeftLabel}</span>
                          <span className="text-xs font-semibold text-[#f2d085] shrink-0">
                            {t.mouseLeftValue}
                          </span>
                        </div>
                      );
                    }
                    if (row.kind === 'mouseRight') {
                      return (
                        <div key="mouseRight" className={rowClass}>
                          <label htmlFor="settings-mouse-right" className="text-xs sm:text-sm font-semibold text-[#e6d7bd]">
                            {t.mouseRightLabel}
                          </label>
                          <select
                            id="settings-mouse-right"
                            value={settings.keyBindings.mouseRight}
                            onChange={(e) =>
                              onUpdateSettings({
                                ...settings,
                                keyBindings: {
                                  ...settings.keyBindings,
                                  mouseRight: e.target.value as MouseAction,
                                },
                              })
                            }
                            className="h-7 bg-[#16110c] border border-[#8e6d3d] rounded px-2 text-xs font-semibold text-[#f2d085] cursor-pointer focus:border-[#d4a250] focus:outline-none"
                          >
                            {MOUSE_ACTIONS.map((act) => (
                              <option key={act} value={act}>
                                {t.mouseActions[act]}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    }
                    if (row.kind === 'mouseMiddle') {
                      return (
                        <div key="mouseMiddle" className={rowClass}>
                          <label htmlFor="settings-mouse-middle" className="text-xs sm:text-sm font-semibold text-[#e6d7bd]">
                            {t.mouseMiddleLabel}
                          </label>
                          <select
                            id="settings-mouse-middle"
                            value={settings.keyBindings.mouseMiddle}
                            onChange={(e) =>
                              onUpdateSettings({
                                ...settings,
                                keyBindings: {
                                  ...settings.keyBindings,
                                  mouseMiddle: e.target.value as MouseAction,
                                },
                              })
                            }
                            className="h-7 bg-[#16110c] border border-[#8e6d3d] rounded px-2 text-xs font-semibold text-[#f2d085] cursor-pointer focus:border-[#d4a250] focus:outline-none"
                          >
                            {MOUSE_ACTIONS.map((act) => (
                              <option key={act} value={act}>
                                {t.mouseActions[act]}
                              </option>
                            ))}
                          </select>
                        </div>
                      );
                    }
                    if (row.kind === 'reset') {
                      return (
                        <div key="reset" className="flex justify-end pt-1">
                          <button
                            type="button"
                            data-testid="settings-reset-controls"
                            onClick={resetBindings}
                            className="h-7 px-3 text-xs font-body font-bold uppercase tracking-[0.12em] slavic-seal text-[#dfd0b2] cursor-pointer"
                          >
                            {t.resetDefaults}
                          </button>
                        </div>
                      );
                    }
                    const listening = listeningKey === row.actionKey;
                    return (
                      <div key={row.actionKey} className={rowClass}>
                        <span className="text-xs sm:text-sm font-medium text-[#dfd2b8] truncate">
                          {t.keyActions[row.actionKey]}
                        </span>
                        <button
                          type="button"
                          onClick={() => setListeningKey(listening ? null : row.actionKey)}
                          className={`min-w-[78px] h-6 px-2 rounded text-[11px] font-mono-num font-semibold cursor-pointer border shrink-0 ${
                            listening
                              ? 'bg-[#d8a146] text-[#140f0a] border-[#fff0c2]'
                              : 'bg-[#19130e] text-[#f2d085] border-[#735933] hover:border-[#d8a146]'
                          }`}
                        >
                          {listening ? t.pressKeyPrompt : formatKeyCode(settings.keyBindings[row.actionKey])}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {/* Pagination Bar: Back · 1 / N · Next (Zero Vertical Scroll) */}
                <div className="pt-1.5 border-t border-[rgba(148,112,62,0.22)] flex items-center justify-between gap-2 shrink-0">
                  <button
                    type="button"
                    data-testid="settings-controls-prev"
                    disabled={safeControlsPage === 0}
                    onClick={() => {
                      audioEngine.playMechClick();
                      setControlsPage((p) => Math.max(0, Math.min(totalControlsPages - 1, p) - 1));
                    }}
                    className={`h-6 px-3 text-[11px] font-body font-bold uppercase tracking-[0.1em] ${
                      safeControlsPage === 0 ? 'slavic-seal opacity-40 cursor-not-allowed' : 'slavic-seal text-[#dfd0b2] cursor-pointer'
                    }`}
                  >
                    ‹ {t.prevPage}
                  </button>
                  <span className="font-mono-num text-[11px] text-[#cbb898]">
                    {safeControlsPage + 1} / {totalControlsPages}
                  </span>
                  <button
                    type="button"
                    data-testid="settings-controls-next"
                    disabled={safeControlsPage >= totalControlsPages - 1}
                    onClick={() => {
                      audioEngine.playMechClick();
                      setControlsPage((p) => Math.min(totalControlsPages - 1, p + 1));
                    }}
                    className={`h-6 px-3 text-[11px] font-body font-bold uppercase tracking-[0.1em] ${
                      safeControlsPage >= totalControlsPages - 1
                        ? 'slavic-seal opacity-40 cursor-not-allowed'
                        : 'slavic-bronze-seal cursor-pointer'
                    }`}
                  >
                    {t.nextPage} ›
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Pinned Bottom-Right Footer with DONE Button */}
        <div className="px-3.5 py-2 border-t border-[rgba(148,112,62,0.3)] flex items-center justify-end shrink-0 bg-[#150e08]/80">
          <button
            type="button"
            data-testid="settings-done-btn"
            onClick={() => {
              audioEngine.playMechClick();
              onClose();
            }}
            className="slavic-bronze-seal h-8 px-6 text-xs sm:text-sm font-body font-bold uppercase tracking-[0.16em] cursor-pointer"
          >
            {t.close}
          </button>
        </div>
      </div>
    </div>
  );
});
