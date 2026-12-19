import React, { useEffect, useRef, useState } from 'react';
import { audioEngine, MUSIC_TRACKS } from '../game/audio';
import { CHAPTERS as CAMPAIGN_CHAPTERS, CHRONICLE_TRIALS } from '../game/campaignData';
import {
  aggregateOathModifiers,
  EPIC_CAMPAIGNS,
  MIRROR_MISSIONS,
  OATH_DEFS,
} from '../game/expansions';
import { getT, LANGUAGE_OPTIONS } from '../game/i18n';
import { CampaignMetaState } from '../game/meta';
import {
  ChapterId,
  DifficultyLevel,
  EpicCampaignId,
  GameMode,
  GameSettings,
  LanguageCode,
  MirrorMissionId,
  OathId,
  SaveSlotSummary,
} from '../game/types';
import { MusicCarousel } from './MusicCarousel';

interface TitleOverlayProps {
  settings: GameSettings;
  meta: CampaignMetaState;
  selectedChapter: ChapterId;
  highestUnlockedChapter: ChapterId;
  savedSummary: SaveSlotSummary | null;
  gameMode: GameMode;
  selectedTrialId: string | null;
  selectedMirrorId: MirrorMissionId;
  selectedEpicId: EpicCampaignId;
  ngPlusActive: boolean;
  dailySeedActive: boolean;
  isFullscreen: boolean;
  isMobile?: boolean;
  isLandscape?: boolean;
  isShortLandscape?: boolean;
  transitioning?: boolean;
  onSelectChapter: (chapter: ChapterId) => void;
  onStart: () => void;
  onContinueSaved: () => void;
  onOpenSettings: () => void;
  onOpenStoyanka: () => void;
  onOpenMarchMap: () => void;
  onSelectMode: (mode: GameMode, trialId?: string | null) => void;
  onSelectMirrorMission: (id: MirrorMissionId) => void;
  onSelectEpicCampaign: (id: EpicCampaignId) => void;
  onToggleOath: (oathId: OathId) => void;
  onToggleNgPlus: () => void;
  onToggleDailySeed: () => void;
  onTriggerOwlEgg?: () => void;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onUpdateSettings: (next: GameSettings) => void;
}

type ChronicleTab = 'act1' | 'act2' | 'act3' | 'act4' | 'mirror' | 'epic' | 'postgame';

const DIFFICULTIES: DifficultyLevel[] = ['story', 'normal', 'hard', 'nightmare'];

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  settings,
  meta,
  selectedChapter,
  savedSummary,
  gameMode,
  selectedTrialId,
  selectedMirrorId,
  selectedEpicId,
  ngPlusActive,
  dailySeedActive,
  isFullscreen,
  isMobile = false,
  isShortLandscape = false,
  transitioning = false,
  onSelectChapter,
  onStart,
  onContinueSaved,
  onOpenSettings,
  onOpenStoyanka,
  onOpenMarchMap,
  onSelectMode,
  onSelectMirrorMission,
  onSelectEpicCampaign,
  onToggleOath,
  onToggleNgPlus,
  onToggleDailySeed,
  onTriggerOwlEgg,
  onToggleMute,
  onToggleFullscreen,
  onUpdateSettings,
}) => {
  const t = getT(settings.language);
  const activeChapterLoc = t.chapters[selectedChapter] ?? t.chapters[1];

  const [campaignOpen, setCampaignOpen] = useState(false);
  const [campaignPage, setCampaignPage] = useState<0 | 1>(0);
  const [chronicleTab, setChronicleTab] = useState<ChronicleTab>(() =>
    selectedChapter >= 13
      ? 'act4'
      : selectedChapter >= 9
        ? 'act3'
        : selectedChapter >= 5
          ? 'act2'
          : 'act1',
  );
  const [langMenuOpen, setLangMenuOpen] = useState(false);
  const [musicOpen, setMusicOpen] = useState(false);
  const [falconFlying, setFalconFlying] = useState(false);
  const [owlHoverCount, setOwlHoverCount] = useState(0);
  const [owlHovered, setOwlHovered] = useState(false);
  const [owlHeadTurn, setOwlHeadTurn] = useState(0);
  const [owlEyeSparkle, setOwlEyeSparkle] = useState(false);
  const [owlAshScattering, setOwlAshScattering] = useState(false);
  const [musicPlaying, setMusicPlaying] = useState(() => audioEngine.getMusicState().isPlaying);
  const [currentTrackTitle, setCurrentTrackTitle] = useState(() => {
    const st = audioEngine.getMusicState();
    return t.musicTracks[MUSIC_TRACKS[st.currentIndex]?.id ?? 'huntress_witch'];
  });

  const langRef = useRef<HTMLDivElement | null>(null);
  const musicRef = useRef<HTMLDivElement | null>(null);
  const owlBtnRef = useRef<HTMLButtonElement | null>(null);
  const startTimerRef = useRef<number | null>(null);
  const sparkleTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (startTimerRef.current !== null) {
        window.clearTimeout(startTimerRef.current);
      }
      if (sparkleTimerRef.current !== null) {
        window.clearTimeout(sparkleTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    return audioEngine.subscribeMusic((snap) => {
      setMusicPlaying(snap.isPlaying);
      const track = MUSIC_TRACKS[snap.currentIndex] ?? MUSIC_TRACKS[0];
      setCurrentTrackTitle(t.musicTracks[track.id]);
    });
  }, [t.musicTracks]);

  const pulseOwlEyeSparkle = (ms: number) => {
    setOwlEyeSparkle(true);
    if (sparkleTimerRef.current !== null) {
      window.clearTimeout(sparkleTimerRef.current);
    }
    sparkleTimerRef.current = window.setTimeout(() => {
      setOwlEyeSparkle(false);
    }, ms);
  };

  const handleOwlMouseEnter = (e: React.MouseEvent<HTMLButtonElement>) => {
    if (falconFlying || transitioning) return;
    audioEngine.playMenuHover();
    audioEngine.playOwlBeakClick();
    setOwlHovered(true);
    const nextCount = owlHoverCount + 1;
    setOwlHoverCount(nextCount);
    pulseOwlEyeSparkle(650);
    if (nextCount >= 2) {
      onTriggerOwlEgg?.();
    }

    // Compute sharp head turn toward side of approach
    const rect = owlBtnRef.current?.getBoundingClientRect();
    if (rect && nextCount >= 2) {
      const side = e.clientX < rect.left + rect.width * 0.5 ? -15 : 15;
      setOwlHeadTurn(side);
    } else if (nextCount >= 2) {
      setOwlHeadTurn((prev) => (prev >= 0 ? -15 : 15));
    } else {
      setOwlHeadTurn(-6);
    }
  };

  const handleOwlMouseLeave = () => {
    setOwlHovered(false);
    setOwlHeadTurn(0);
  };

  const launchOwlFlight = () => {
    if (falconFlying || transitioning) return;
    audioEngine.playOwlHoot();
    setOwlAshScattering(true);
    setFalconFlying(true);
    const reduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduced) {
      onStart();
      return;
    }
    startTimerRef.current = window.setTimeout(() => {
      onStart();
    }, 1150);
  };

  const triggerOwlClick = () => {
    if (falconFlying || transitioning) return;
    // Only triggers flight after first hover warning ("I warned you...")
    if (owlHoverCount === 0) {
      audioEngine.playOwlBeakClick();
      setOwlHoverCount(1);
      setOwlHovered(true);
      setOwlHeadTurn(-8);
      pulseOwlEyeSparkle(700);
      onTriggerOwlEgg?.();
      return;
    }
    onTriggerOwlEgg?.();
    launchOwlFlight();
  };

  // Close small popovers on outside click
  useEffect(() => {
    const onOutside = (e: MouseEvent | TouchEvent) => {
      const target = e.target as Node;
      if (langMenuOpen && langRef.current && !langRef.current.contains(target)) {
        setLangMenuOpen(false);
      }
      if (musicOpen && musicRef.current && !musicRef.current.contains(target)) {
        setMusicOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    document.addEventListener('touchstart', onOutside);
    return () => {
      document.removeEventListener('mousedown', onOutside);
      document.removeEventListener('touchstart', onOutside);
    };
  }, [langMenuOpen, musicOpen]);

  // Enter / Space launches battle via Owl takeoff (or starts directly inside Campaign modal)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        if (campaignOpen) {
          setCampaignOpen(false);
          e.stopPropagation();
        } else if (langMenuOpen) {
          setLangMenuOpen(false);
        } else if (musicOpen) {
          setMusicOpen(false);
        }
      } else if (e.code === 'Enter' || e.code === 'Space') {
        if (e.target instanceof HTMLSelectElement || e.target instanceof HTMLInputElement) return;
        e.preventDefault();
        if (campaignOpen) {
          audioEngine.playMenuClick();
          onStart();
        } else {
          launchOwlFlight();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [campaignOpen, langMenuOpen, musicOpen, falconFlying, transitioning, onStart]);

  return (
    <div
      className={`fixed inset-0 z-20 flex flex-col justify-between pointer-events-none transition-opacity duration-500 ${
        transitioning ? 'opacity-0' : 'opacity-100'
      }`}
      style={{
        background: transitioning
          ? 'rgba(7, 6, 5, 0.78)'
          : 'linear-gradient(90deg, rgba(8, 7, 6, 0.84) 0%, rgba(11, 9, 8, 0.45) 42%, rgba(11, 10, 9, 0.1) 74%, rgba(8, 7, 6, 0.3) 100%)',
      }}
    >
      {/* Top-Right Corner: 5 Forged Iron Rivet / Carved Rune Utility Icons */}
      <div className="px-3 sm:px-6 pt-2.5 sm:pt-4 flex items-center justify-end gap-2 pointer-events-none shrink-0">
        <div className="pointer-events-auto flex items-center gap-2">
          {/* Language Icon + Compact Popover */}
          <div ref={langRef} className="relative">
            <button
              type="button"
              data-testid="title-language-btn"
              aria-label={t.language}
              aria-expanded={langMenuOpen}
              title={t.language}
              onMouseEnter={() => audioEngine.playMenuHover()}
              onClick={() => {
                audioEngine.playMechClick();
                setLangMenuOpen((prev) => !prev);
              }}
              className="slavic-iron-rivet w-9 h-9 rounded-full flex items-center justify-center text-[#dfd0b2] hover:text-[#f5d57a] hover:scale-110 active:scale-95 transition-transform cursor-pointer"
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
                <circle cx="12" cy="12" r="8.5" />
                <ellipse cx="12" cy="12" rx="3.8" ry="8.5" />
                <line x1="3.5" y1="12" x2="20.5" y2="12" />
              </svg>
            </button>

            {langMenuOpen && (
              <div
                data-testid="title-language-popover"
                className="absolute right-0 top-full mt-1.5 w-[252px] slavic-leather p-1 z-40 grid grid-cols-2 gap-1"
              >
                {LANGUAGE_OPTIONS.map((opt) => {
                  const active = settings.language === opt.code;
                  return (
                    <button
                      key={opt.code}
                      type="button"
                      dir={opt.rtl ? 'rtl' : 'ltr'}
                      onClick={() => {
                        audioEngine.playMenuClick();
                        onUpdateSettings({ ...settings, language: opt.code as LanguageCode });
                        setLangMenuOpen(false);
                      }}
                      className={`px-2 py-1 text-left text-[11px] font-semibold cursor-pointer truncate ${
                        active ? 'slavic-seal-active' : 'slavic-seal text-[#dfd2b8]'
                      }`}
                    >
                      {opt.nativeName}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sound Toggle Icon */}
          <button
            type="button"
            data-testid="title-sound-btn"
            aria-label={t.muteToggle}
            title={t.muteToggle}
            onMouseEnter={() => audioEngine.playMenuHover()}
            onClick={() => {
              audioEngine.playMechClick();
              onToggleMute();
            }}
            className="slavic-iron-rivet w-9 h-9 rounded-full flex items-center justify-center text-[#dfd0b2] hover:text-[#f5d57a] hover:scale-110 active:scale-95 transition-transform cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <path d="M11 5L6 9H2v6h4l5 4V5z" />
              {settings.muted ? (
                <path d="M22 9l-6 6M16 9l6 6" />
              ) : (
                <path d="M15.5 8.5a5 5 0 010 7M19 5a9 9 0 010 14" />
              )}
            </svg>
          </button>

          {/* Settings Gear Icon */}
          <button
            type="button"
            data-testid="title-settings-btn"
            aria-label={t.settings}
            title={t.settings}
            onMouseEnter={() => audioEngine.playMenuHover()}
            onClick={() => {
              audioEngine.playMenuClick();
              onOpenSettings();
            }}
            className="slavic-iron-rivet w-9 h-9 rounded-full flex items-center justify-center text-[#e6c47e] hover:text-[#f5d57a] hover:scale-110 active:scale-95 transition-transform cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              <circle cx="12" cy="12" r="3.2" />
              <path d="M19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09a1.65 1.65 0 00-1-1.51 1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09a1.65 1.65 0 001.51-1 1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33h.08a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82v.08a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z" />
            </svg>
          </button>

          {/* Fullscreen Icon */}
          <button
            type="button"
            data-testid="title-fullscreen-btn"
            aria-label={isFullscreen ? t.fullscreenExit : t.fullscreenEnter}
            title={isFullscreen ? t.fullscreenExit : t.fullscreenEnter}
            onMouseEnter={() => audioEngine.playMenuHover()}
            onClick={() => {
              audioEngine.playMenuClick();
              onToggleFullscreen();
            }}
            className="slavic-iron-rivet w-9 h-9 rounded-full flex items-center justify-center text-[#dfd0b2] hover:text-[#f5d57a] hover:scale-110 active:scale-95 transition-transform cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" aria-hidden="true">
              {isFullscreen ? (
                <path d="M9 3v4a2 2 0 01-2 2H3m18 0h-4a2 2 0 01-2-2V3m0 18v-4a2 2 0 012-2h4M3 15h4a2 2 0 012 2v4" />
              ) : (
                <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
              )}
            </svg>
          </button>

          {/* Icon-only Chapters & Difficulty Button (replaces Exit icon) */}
          <div className="relative group/chron">
            <button
              type="button"
              data-testid="title-chronicle-btn"
              aria-label={t.chronicleBtn}
              aria-expanded={campaignOpen}
              onMouseEnter={() => audioEngine.playMenuHover()}
              onClick={() => {
                audioEngine.playWoodLatch();
                setCampaignPage(0);
                setCampaignOpen((prev) => !prev);
              }}
              className={`slavic-iron-rivet w-9 h-9 rounded-full flex items-center justify-center text-[#e6c47e] hover:text-[#f5d57a] hover:scale-110 active:scale-95 transition-transform cursor-pointer ${
                campaignOpen ? 'border-[#d4a250] ring-1 ring-[#d4a250]/60' : ''
              }`}
            >
              <svg viewBox="0 0 24 24" className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M12 3l7 3v5c0 4.8-3 8.8-7 10-4-1.2-7-5.2-7-10V6l7-3z" />
                <path d="M9.5 14.5L14.5 9.5M14.5 14.5L9.5 9.5" />
              </svg>
            </button>
            <div
              role="tooltip"
              className="slavic-tooltip pointer-events-none opacity-0 group-hover/chron:opacity-100 group-focus-within/chron:opacity-100 transition-opacity duration-150 absolute right-0 top-full mt-1.5 px-2.5 py-1 text-[11px] font-body font-bold uppercase tracking-[0.1em] whitespace-nowrap z-40"
            >
              {t.chronicleBtn}
            </div>
          </div>
        </div>
      </div>

      {/* Left-Side Rolled Birch-Bark Canvas (Береста): Two-line "NAV:" / "Darkwoods" Title, Lore & Falcon Start Figurine */}
      <div className="flex-1 min-h-0 flex items-center px-3 sm:px-8 md:px-14 py-2 overflow-y-auto">
        {!campaignOpen && (
          <div
            data-testid="title-parchment-scroll"
            className={`pointer-events-auto my-auto relative ${
              isShortLandscape ? 'w-[min(360px,54vw)]' : 'w-[min(420px,92vw)]'
            }`}
          >
            {/* Top Carved Birch-Twig Scroll Dowel */}
            <div className="h-3 -mx-2 rounded-full bg-gradient-to-b from-[#cbbba0] via-[#7c6648] to-[#3a2a18] border border-[#6e5232] shadow-[0_4px_10px_rgba(0,0,0,0.8)] flex items-center justify-between px-1.5">
              <span className="w-2 h-2 rounded-full bg-[#4a2e16] border border-[#bfa47a]" />
              <span className="w-2 h-2 rounded-full bg-[#4a2e16] border border-[#bfa47a]" />
            </div>

            {/* Birch-Bark Canvas Body */}
            <div
              className={`slavic-birch-bark border-x-4 border-[#4d3520] relative ${
                isShortLandscape ? 'px-4 py-2.5 space-y-2' : 'px-5 sm:px-7 py-4 sm:py-5 space-y-3'
              }`}
            >
              <div className="flex items-center gap-3.5">
                {/* Forged Bronze & Rusted Iron Kolovrat Seal */}
                <svg
                  viewBox="0 0 88 88"
                  className={`${isShortLandscape ? 'w-11 h-11' : 'w-14 h-14 sm:w-16 sm:h-16'} shrink-0`}
                  aria-hidden="true"
                >
                  <circle cx="44" cy="44" r="38" fill="rgba(30,19,11,0.92)" stroke="#8b5f2b" strokeWidth="2.5" />
                  <circle cx="44" cy="44" r="30" fill="none" stroke="rgba(196,148,68,0.48)" strokeWidth="1.2" strokeDasharray="5 4" />
                  <path d="M24 64 L64 24 M64 64 L24 24" stroke="#8e959c" strokeWidth="3.2" strokeLinecap="round" />
                  <path d="M56 18 C67 20 71 29 66 36 L54 28 Z" fill="#c0c5ca" stroke="#2c3035" strokeWidth="1.4" />
                  <path d="M32 18 C21 20 17 29 22 36 L34 28 Z" fill="#c0c5ca" stroke="#2c3035" strokeWidth="1.4" />
                  <polygon points="44,24 58,38 44,64 30,38" fill="#591813" stroke="#c89645" strokeWidth="2" />
                  <circle cx="44" cy="42" r="5" fill="#d8ab58" />
                </svg>

                <h1
                  data-testid="title-two-line-heading"
                  className={`font-display font-normal slavic-birch-ink leading-[0.98] ${
                    isShortLandscape ? 'text-2xl' : 'text-3xl sm:text-[40px]'
                  }`}
                >
                  <span className="block tracking-[0.14em]">NAV:</span>
                  <span className="block tracking-[0.04em] mt-0.5">Darkwoods</span>
                </h1>
              </div>

              <div className="h-px bg-gradient-to-r from-[#4b3019]/75 via-[#4b3019]/35 to-transparent" />

              <p
                className={`font-body italic text-[#2f1c0e] leading-relaxed ${
                  isShortLandscape ? 'text-xs line-clamp-2' : 'text-sm sm:text-[15px]'
                }`}
              >
                {t.gameSubtitle}
              </p>

              {/* Realistic Perched Northern Owl (Сова) + Smoldering Oak "Do NOT touch" / "I warned you..." Warning */}
              <div className="pt-1 flex flex-col items-center gap-1.5">
                <button
                  ref={owlBtnRef}
                  type="button"
                  data-testid="title-play-btn"
                  data-start="true"
                  aria-label={t.falconStartAria}
                  title={owlHoverCount === 0 ? 'Do NOT touch' : 'I warned you...'}
                  disabled={falconFlying || transitioning}
                  onMouseEnter={handleOwlMouseEnter}
                  onMouseLeave={handleOwlMouseLeave}
                  onClick={triggerOwlClick}
                  className={`group relative w-full flex flex-col items-center justify-center rounded-md border bg-gradient-to-b from-[#23180f]/94 via-[#160e08]/96 to-[#0c0704]/98 px-3 transition-all duration-300 cursor-pointer overflow-visible ${
                    owlHovered && owlHoverCount >= 2
                      ? 'border-[#d64526] shadow-[inset_0_1px_0_rgba(255,140,80,0.3),0_0_28px_rgba(218,52,24,0.42),0_10px_24px_rgba(0,0,0,0.8)]'
                      : owlHoverCount >= 1
                        ? 'border-[#b9823a] shadow-[inset_0_1px_0_rgba(248,210,130,0.28),0_0_22px_rgba(208,136,42,0.32),0_10px_22px_rgba(0,0,0,0.75)]'
                        : 'border-[#543a1d]/85 shadow-[inset_0_1px_0_rgba(232,196,136,0.16),inset_0_-10px_24px_rgba(0,0,0,0.68),0_8px_20px_rgba(24,14,6,0.58)]'
                  } ${isShortLandscape ? 'min-h-[96px] py-1.5' : 'min-h-[132px] py-2'}`}
                >
                  {/* Soft Moonlit / Ember Halo Behind Owl */}
                  <span
                    aria-hidden="true"
                    className={`pointer-events-none absolute inset-x-10 top-2 bottom-6 rounded-full transition-opacity duration-300 ${
                      owlHovered && owlHoverCount >= 2
                        ? 'bg-[radial-gradient(ellipse_at_center,rgba(232,68,28,0.24)_0%,rgba(110,24,12,0.08)_55%,transparent_76%)] opacity-100'
                        : 'bg-[radial-gradient(ellipse_at_center,rgba(202,158,86,0.16)_0%,rgba(90,56,24,0.05)_55%,transparent_75%)] opacity-85 group-hover:opacity-100'
                    }`}
                  />

                  {/* Realistic Layered Northern Eagle-Owl Figurine */}
                  <div
                    data-testid="title-owl-sprite"
                    className={`relative z-10 transition-transform duration-300 ${
                      falconFlying ? 'owl-soaring' : owlHovered ? '-translate-y-1 scale-[1.03]' : ''
                    }`}
                  >
                    <svg
                      viewBox="0 0 220 116"
                      className={`${
                        isShortLandscape ? 'w-36 h-[74px]' : 'w-48 h-[96px]'
                      } drop-shadow-[0_6px_10px_rgba(0,0,0,0.82)] overflow-visible`}
                      fill="none"
                      aria-hidden="true"
                    >
                      <defs>
                        <linearGradient id="owlWingDark" x1="0%" y1="0%" x2="100%" y2="100%">
                          <stop offset="0%" stopColor="#4f3e2f" />
                          <stop offset="52%" stopColor="#2e241c" />
                          <stop offset="100%" stopColor="#16110d" />
                        </linearGradient>
                        <linearGradient id="owlCovert" x1="15%" y1="0%" x2="85%" y2="100%">
                          <stop offset="0%" stopColor="#94744c" />
                          <stop offset="55%" stopColor="#5a432a" />
                          <stop offset="100%" stopColor="#2a1e14" />
                        </linearGradient>
                        <radialGradient id="owlBreast" cx="50%" cy="38%" r="65%">
                          <stop offset="0%" stopColor="#e8d6b6" />
                          <stop offset="56%" stopColor="#bfa074" />
                          <stop offset="100%" stopColor="#6a4f32" />
                        </radialGradient>
                        <radialGradient id="owlFaceDisc" cx="50%" cy="46%" r="55%">
                          <stop offset="0%" stopColor="#d9c39b" />
                          <stop offset="68%" stopColor="#8c6d48" />
                          <stop offset="100%" stopColor="#3c2b1d" />
                        </radialGradient>
                        <linearGradient id="owlOakPerch" x1="0%" y1="0%" x2="100%" y2="0%">
                          <stop offset="0%" stopColor="#2c1a0e" />
                          <stop offset="35%" stopColor="#4f311a" />
                          <stop offset="70%" stopColor="#3c2412" />
                          <stop offset="100%" stopColor="#1f1209" />
                        </linearGradient>
                        <radialGradient id="owlEyeAmber" cx="45%" cy="42%" r="55%">
                          <stop offset="0%" stopColor="#fff099" />
                          <stop offset="48%" stopColor="#f59e0b" />
                          <stop offset="100%" stopColor="#9a3412" />
                        </radialGradient>
                        <radialGradient id="owlEyeCrimson" cx="45%" cy="42%" r="55%">
                          <stop offset="0%" stopColor="#ffd1a6" />
                          <stop offset="42%" stopColor="#ff4518" />
                          <stop offset="100%" stopColor="#8f0f0a" />
                        </radialGradient>
                      </defs>

                      {/* Carved Gnarled Oak Plank Perch */}
                      <ellipse cx="110" cy="107" rx="70" ry="4.5" fill="rgba(0,0,0,0.62)" />
                      <path
                        d="M34 97 C64 94, 88 96, 112 95 C138 94, 162 96, 186 94 L184 106 C158 108, 130 106, 108 107 C82 108, 56 106, 36 107 Z"
                        fill="url(#owlOakPerch)"
                        stroke="#160c05"
                        strokeWidth="1.4"
                      />

                      {/* Spread Left Wing (Visible wider when soaring or menacingly flared on 2nd hover) */}
                      <g
                        className="owl-wing-left"
                        style={{
                          transformOrigin: '96px 56px',
                          transform:
                            !falconFlying && owlHovered && owlHoverCount >= 2
                              ? 'rotate(-8deg) scaleX(1.06)'
                              : undefined,
                          transition: 'transform 180ms cubic-bezier(0.2, 0.9, 0.2, 1)',
                        }}
                      >
                        <path
                          d="M98 52 C74 28, 38 18, 14 27 C20 33, 28 36, 36 39 C25 40, 18 43, 14 48 C26 51, 39 51, 50 53 C38 56, 30 59, 27 64 C41 66, 61 64, 80 62 C68 67, 60 70, 56 75 C72 75, 86 71, 98 67 Z"
                          fill="url(#owlWingDark)"
                          stroke="#140f0c"
                          strokeWidth="1.3"
                        />
                        <path
                          d="M97 53 C78 36, 52 29, 28 33 C37 40, 53 46, 72 51 C57 53, 46 56, 39 60 C57 62, 77 62, 96 63 Z"
                          fill="url(#owlCovert)"
                          stroke="#26190d"
                          strokeWidth="0.9"
                        />
                        <path
                          d="M91 53 C72 38, 46 28, 20 30 M88 57 C67 47, 44 43, 22 47 M86 62 C66 58, 46 58, 32 62"
                          stroke="#d4b783"
                          strokeOpacity="0.46"
                          strokeWidth="0.9"
                          strokeLinecap="round"
                        />
                      </g>

                      {/* Spread Right Wing */}
                      <g
                        className="owl-wing-right"
                        style={{
                          transformOrigin: '124px 56px',
                          transform:
                            !falconFlying && owlHovered && owlHoverCount >= 2
                              ? 'rotate(8deg) scaleX(1.06)'
                              : undefined,
                          transition: 'transform 180ms cubic-bezier(0.2, 0.9, 0.2, 1)',
                        }}
                      >
                        <path
                          d="M122 52 C146 28, 182 18, 206 27 C200 33, 192 36, 184 39 C195 40, 202 43, 206 48 C194 51, 181 51, 170 53 C182 56, 190 59, 193 64 C179 66, 159 64, 140 62 C152 67, 160 70, 164 75 C148 75, 134 71, 122 67 Z"
                          fill="url(#owlWingDark)"
                          stroke="#140f0c"
                          strokeWidth="1.3"
                        />
                        <path
                          d="M123 53 C142 36, 168 29, 192 33 C183 40, 167 46, 148 51 C163 53, 174 56, 181 60 C163 62, 143 62, 124 63 Z"
                          fill="url(#owlCovert)"
                          stroke="#26190d"
                          strokeWidth="0.9"
                        />
                        <path
                          d="M129 53 C148 38, 174 28, 200 30 M132 57 C153 47, 176 43, 198 47 M134 62 C154 58, 174 58, 188 62"
                          stroke="#d4b783"
                          strokeOpacity="0.46"
                          strokeWidth="0.9"
                          strokeLinecap="round"
                        />
                      </g>

                      {/* Barred Owl Tail Behind Perch */}
                      <path
                        d="M99 78 L93 107 L110 111 L127 107 L121 78 Z"
                        fill="#2a2019"
                        stroke="#120d0a"
                        strokeWidth="1.2"
                      />
                      <path d="M97 91 L123 91 M95 99 L125 99" stroke="#b3905c" strokeOpacity="0.45" strokeWidth="1.1" />

                      {/* Sturdy Rounded Owl Torso & Streaked Breast Plumage */}
                      <path
                        d="M89 47 C84 62, 87 82, 99 91 C106 94, 114 94, 121 91 C133 82, 136 62, 131 47 C124 41, 96 41, 89 47 Z"
                        fill="url(#owlBreast)"
                        stroke="#20150c"
                        strokeWidth="1.4"
                      />
                      {/* Heart-Shaped Breast Mottling & Chevrons */}
                      <path
                        d="M99 54 Q103 57 107 54 M113 54 Q117 57 121 54 M96 62 Q101 66 106 62 M114 62 Q119 66 124 62 M99 70 Q105 74 110 70 M110 70 Q115 74 121 70 M103 78 Q110 82 117 78"
                        stroke="#382311"
                        strokeOpacity="0.68"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                      />

                      {/* Feathered Tarsi & Razor Owl Talons Gripping Oak Perch */}
                      <path d="M98 86 C96 90, 97 94, 100 96 L106 96 C106 92, 105 89, 104 86 Z" fill="#c7ac7e" stroke="#24160b" strokeWidth="1" />
                      <path d="M122 86 C124 90, 123 94, 120 96 L114 96 C114 92, 115 89, 116 86 Z" fill="#c7ac7e" stroke="#24160b" strokeWidth="1" />
                      <path
                        d="M97 96 C95 99, 95 101, 97 102 M102 96 C101 100, 102 102, 104 102 M106 96 C107 99, 107 101, 106 102"
                        stroke="#cfa14e"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                      />
                      <path
                        d="M114 96 C113 99, 113 101, 114 102 M118 96 C119 100, 118 102, 116 102 M123 96 C125 99, 125 101, 123 102"
                        stroke="#cfa14e"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                      />

                      {/* Articulated Owl Head Group (Snaps sharply on 2nd+ Hover!) */}
                      <g
                        data-testid="title-owl-head"
                        style={{
                          transformOrigin: '110px 44px',
                          transform: `rotate(${owlHeadTurn}deg)`,
                          transition: 'transform 145ms cubic-bezier(0.22, 1.35, 0.36, 1)',
                        }}
                      >
                        {/* Horned Eagle-Owl Ear Tufts ("Perya / Ushi") */}
                        <path
                          d="M94 25 L84 10 C90 12, 97 17, 101 23 Z"
                          fill="#2f2218"
                          stroke="#140d08"
                          strokeWidth="1.2"
                        />
                        <path
                          d="M126 25 L136 10 C130 12, 123 17, 119 23 Z"
                          fill="#2f2218"
                          stroke="#140d08"
                          strokeWidth="1.2"
                        />

                        {/* Broad Owl Head Cranium & Heart Facial Disc */}
                        <ellipse cx="110" cy="34" rx="20.5" ry="16" fill="#3a2a1d" stroke="#140d08" strokeWidth="1.35" />
                        <path
                          d="M93 33 C93 24, 103 22, 110 28 C117 22, 127 24, 127 33 C127 42, 118 48, 110 46 C102 48, 93 42, 93 33 Z"
                          fill="url(#owlFaceDisc)"
                          stroke="#291a0e"
                          strokeWidth="1.15"
                        />

                        {/* Fierce Furrowed V-Brow */}
                        <path
                          d="M95 27 Q103 31 110 34 Q117 31 125 27"
                          stroke="#231409"
                          strokeWidth="2.4"
                          strokeLinecap="round"
                        />

                        {/* Piercing Nocturnal Owl Eyes (Amber Glow -> Blazing Crimson-Amber Flare on Hover) */}
                        {(() => {
                          const intense = (owlHovered && owlHoverCount >= 2) || owlAshScattering;
                          const sparkle = owlEyeSparkle || owlHovered;
                          const eyeGrad = intense ? 'url(#owlEyeCrimson)' : 'url(#owlEyeAmber)';
                          const haloFill = intense
                            ? 'rgba(255, 58, 22, 0.56)'
                            : sparkle
                              ? 'rgba(245, 180, 42, 0.45)'
                              : 'rgba(245, 168, 42, 0.14)';
                          return (
                            <>
                              {[-8.5, 8.5].map((ox, idx) => (
                                <g key={idx}>
                                  <circle cx={110 + ox} cy="34" r={sparkle ? 7.4 : 5.4} fill={haloFill} />
                                  <circle cx={110 + ox} cy="34" r="5" fill="#170f08" />
                                  <circle cx={110 + ox} cy="34" r="4" fill={eyeGrad} />
                                  <circle cx={110 + ox} cy="34" r={intense ? 1.55 : 2.15} fill="#0b0603" />
                                  <circle cx={111.4 + ox} cy="32.4" r="0.95" fill="#fff8e0" />
                                </g>
                              ))}
                            </>
                          );
                        })()}

                        {/* Sharp Hooked Keratin Owl Beak */}
                        <path
                          d="M107.2 35.5 L112.8 35.5 L110 43.2 Z"
                          fill="#474d54"
                          stroke="#141619"
                          strokeWidth="1"
                          strokeLinejoin="round"
                        />
                        <path d="M109.2 36.5 L110 41" stroke="#c7cfd6" strokeOpacity="0.55" strokeWidth="0.7" strokeLinecap="round" />
                      </g>
                    </svg>
                  </div>

                  {/* Carved Dark-Wood Warning Inscription Beneath the Owl */}
                  <div
                    data-testid="title-owl-warning"
                    className="relative z-10 w-full mt-0.5 py-1 px-2 rounded border border-[#3d2512] bg-gradient-to-b from-[#1e1209] via-[#150c06] to-[#0f0804] shadow-[inset_0_2px_6px_rgba(0,0,0,0.88)] overflow-visible flex items-center justify-center min-h-[26px]"
                  >
                    {owlAshScattering ? (
                      <div className="relative flex items-center justify-center font-display text-xs sm:text-sm tracking-[0.14em] uppercase pointer-events-none select-none">
                        {"Don't touch!".split('').map((ch, idx) => {
                          const offsetX = ((idx - 5.5) * 4.5).toFixed(1);
                          const rot = (((idx % 2 === 0 ? 1 : -1) * (10 + idx * 3))).toFixed(0);
                          return (
                            <span
                              key={idx}
                              className="owl-ash-letter"
                              style={
                                {
                                  '--ash-x': `${offsetX}px`,
                                  '--ash-rot': `${rot}deg`,
                                  animationDelay: `${idx * 24}ms`,
                                } as React.CSSProperties
                              }
                            >
                              {ch === ' ' ? '\u00A0' : ch}
                            </span>
                          );
                        })}
                        {/* Drifting Glowing Ash & Ember Sparks */}
                        {[-34, -18, -4, 12, 26, 40].map((ex, i) => (
                          <span
                            key={`em-${i}`}
                            aria-hidden="true"
                            className="owl-ash-ember absolute w-1.5 h-1.5 rounded-full bg-[#ff5a26] shadow-[0_0_6px_#ff3d18]"
                            style={
                              {
                                left: '50%',
                                top: '50%',
                                '--ember-x': `${ex}px`,
                                '--ember-y': `${16 + (i % 3) * 8}px`,
                                animationDelay: `${80 + i * 45}ms`,
                              } as React.CSSProperties
                            }
                          />
                        ))}
                      </div>
                    ) : (
                      <span
                        className={`font-display text-xs sm:text-sm tracking-[0.14em] uppercase transition-colors duration-200 select-none ${
                          owlHovered && owlHoverCount >= 2
                            ? 'text-[#ff7846] owl-wood-flicker'
                            : owlHoverCount >= 1
                              ? 'text-[#f0a848] drop-shadow-[0_0_8px_rgba(232,140,42,0.58)]'
                              : 'text-[#8c5230]/85 drop-shadow-[0_0_6px_rgba(168,72,24,0.38)]'
                        }`}
                      >
                        {owlHoverCount === 0 ? 'Do NOT touch' : 'I warned you...'}
                      </span>
                    )}
                  </div>
                </button>

                <div className="grid grid-cols-2 gap-1.5 w-full">
                  <button
                    type="button"
                    data-testid="title-stoyanka-btn"
                    onMouseEnter={() => audioEngine.playMenuHover()}
                    onClick={() => {
                      audioEngine.playWoodLatch();
                      onOpenStoyanka();
                    }}
                    className="min-h-[34px] px-2 py-1 rounded border border-[#7d582c] bg-gradient-to-b from-[#2e1e11] to-[#1b1109] text-[#f0cf88] font-body text-[11px] font-bold uppercase tracking-[0.06em] hover:border-[#d8ab58] cursor-pointer whitespace-nowrap flex items-center justify-between gap-1"
                  >
                    <span className="truncate">❖ {t.stoyankaBtn}</span>
                    <span className="font-mono-num text-[10px] text-[#f2c86b] shrink-0">{meta.campaignGold}</span>
                  </button>
                  <button
                    type="button"
                    data-testid="title-march-map-btn"
                    onMouseEnter={() => audioEngine.playMenuHover()}
                    onClick={() => {
                      audioEngine.playParchmentRustle();
                      onOpenMarchMap();
                    }}
                    className="min-h-[34px] px-2 py-1 rounded border border-[#7d582c] bg-gradient-to-b from-[#282115] to-[#17120a] text-[#e6d1a4] font-body text-[11px] font-bold uppercase tracking-[0.06em] hover:border-[#d8ab58] cursor-pointer whitespace-nowrap flex items-center justify-between gap-1"
                  >
                    <span className="truncate">⚑ Путь Воеводы</span>
                    <span className="font-mono-num text-[10px] text-[#9be3a4] shrink-0">
                      {Object.keys(meta.marchChoices ?? {}).length}/4
                    </span>
                  </button>
                </div>

                {savedSummary && (
                  <button
                    type="button"
                    data-testid="title-continue-quick-btn"
                    onMouseEnter={() => audioEngine.playMenuHover()}
                    onClick={() => {
                      audioEngine.playMenuClick();
                      onContinueSaved();
                    }}
                    className="w-full min-h-[34px] px-3 py-1 rounded border border-[#6e4c26] bg-[#24190e]/90 text-[#d8b467] font-body text-xs font-bold uppercase tracking-[0.1em] hover:border-[#cfa050] cursor-pointer whitespace-nowrap"
                  >
                    {t.continueBattle}
                  </button>
                )}
              </div>
            </div>

            {/* Bottom Carved Birch-Twig Scroll Dowel */}
            <div className="h-3 -mx-2 rounded-full bg-gradient-to-b from-[#cbbba0] via-[#7c6648] to-[#3a2a18] border border-[#6e5232] shadow-[0_6px_14px_rgba(0,0,0,0.85)] flex items-center justify-between px-1.5">
              <span className="w-2 h-2 rounded-full bg-[#4a2e16] border border-[#bfa47a]" />
              <span className="w-2 h-2 rounded-full bg-[#4a2e16] border border-[#bfa47a]" />
            </div>
          </div>
        )}
      </div>

      {/* Bottom Bar: Hint on Desktop + Collapsed Musical Note Icon Bottom-Right */}
      <div className="px-3 sm:px-6 pb-3 sm:pb-4 flex items-end justify-between gap-3 pointer-events-none shrink-0">
        {!isMobile && !campaignOpen ? (
          <p className="font-body text-xs text-[#cbbda4] hud-text-shadow leading-snug tracking-wide">
            {t.titleControlHint}
          </p>
        ) : (
          <span />
        )}

        {/* Collapsed Player Note Icon (Bottom-Right) */}
        <div ref={musicRef} className="relative pointer-events-auto shrink-0">
          {musicOpen && (
            <div
              data-testid="title-music-popover"
              className="absolute right-0 bottom-full mb-2 w-[min(360px,90vw)] z-40"
            >
              <MusicCarousel
                language={settings.language}
                variant="compact"
                isMobile={isMobile}
                isShortLandscape={isShortLandscape}
              />
            </div>
          )}

          <button
            type="button"
            data-testid="title-music-toggle"
            aria-expanded={musicOpen}
            aria-label={`${t.musicPlayer.carouselLabel}: ${currentTrackTitle}`}
            title={`${t.musicPlayer.carouselLabel}: ${currentTrackTitle}`}
            onMouseEnter={() => audioEngine.playMenuHover()}
            onClick={() => {
              audioEngine.playMechClick();
              setMusicOpen((prev) => !prev);
            }}
            className={`slavic-iron-rivet w-11 h-11 rounded-full flex items-center justify-center cursor-pointer hover:scale-110 active:scale-95 transition-transform ${
              musicOpen ? 'border-[#d4a250] ring-1 ring-[#d4a250]/50' : ''
            }`}
          >
            <span className="relative flex items-center justify-center">
              <span
                className={`text-lg font-bold text-[#e6c47e] leading-none ${
                  musicPlaying ? 'animate-pulse' : ''
                }`}
                aria-hidden="true"
              >
                ♪
              </span>
            </span>
          </button>
        </div>
      </div>

      {/* Screen 2: Compact Left-Aligned Parchment Chronicle Scroll (Single-Window Fit, Next/Back on Short Viewports) */}
      {campaignOpen && (
        <div
          className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center md:justify-start p-2 sm:p-4 md:pl-10 pointer-events-none"
          role="dialog"
          aria-modal="true"
          aria-label={t.chooseChapterTitle}
        >
          <div className="pointer-events-auto relative w-full max-w-[520px] max-h-[92vh] flex flex-col">
            {/* Slim Top Carved Timber Dowel */}
            <div className="h-1.5 -mx-1 rounded-full bg-gradient-to-b from-[#6e4a27] via-[#3e2612] to-[#211207] border border-[#8f6a3b] shadow-[0_3px_8px_rgba(0,0,0,0.85)] flex items-center justify-between px-1.5 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#b88c46]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#b88c46]" />
            </div>

            {/* Compact Aged Parchment Chronicle Body */}
            <div
              data-testid="title-campaign-panel"
              className="slavic-parchment rounded border border-[#4a2e18] shadow-[0_14px_36px_rgba(0,0,0,0.9)] flex-1 min-h-0 flex flex-col justify-between overflow-hidden px-3 py-2 gap-1.5"
            >
              {/* Compact Header */}
              <div className="flex items-center justify-between gap-1.5 pb-1 border-b border-[#6d4b24]/45 shrink-0">
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    data-testid="chronicle-stoyanka-btn"
                    onClick={() => {
                      audioEngine.playWoodLatch();
                      onOpenStoyanka();
                    }}
                    className="px-2 py-0.5 rounded border border-[#7c5628] bg-[#2b1c10] text-[10px] font-bold uppercase tracking-wider text-[#f0cf88] hover:border-[#d8ab58] cursor-pointer whitespace-nowrap"
                  >
                    {t.stoyankaBtn} · {meta.campaignGold}
                  </button>
                  <button
                    type="button"
                    data-testid="chronicle-march-map-btn"
                    onClick={() => {
                      audioEngine.playParchmentRustle();
                      onOpenMarchMap();
                    }}
                    className="px-2 py-0.5 rounded border border-[#7c5628] bg-[#211a10] text-[10px] font-bold uppercase tracking-wider text-[#e2cd9e] hover:border-[#d8ab58] cursor-pointer whitespace-nowrap"
                  >
                    Путь Воеводы
                  </button>
                </div>
                <h2 className="font-body font-bold text-center uppercase tracking-[0.1em] slavic-burnt-gold truncate text-xs sm:text-sm">
                  {t.chooseChapterTitle}
                </h2>
                <button
                  type="button"
                  data-testid="title-campaign-close"
                  aria-label={t.close}
                  onClick={() => {
                    audioEngine.playMechClick();
                    setCampaignOpen(false);
                  }}
                  className="slavic-iron-rivet w-6 h-6 rounded-full text-[11px] font-bold text-[#e6d5b8] hover:text-[#f5d57a] flex items-center justify-center cursor-pointer shrink-0"
                >
                  ✕
                </button>
              </div>

              {/* Chronicle Tabs: Acts I-IV + Mirror + Epic/Oaths + Postgame */}
              {(!isShortLandscape || campaignPage === 0) && (
                <div className="flex flex-col gap-1 shrink-0" role="tablist">
                  <div className="grid grid-cols-4 gap-1">
                    {(
                      [
                        { id: 'act1', label: 'Акт I · 1–4' },
                        { id: 'act2', label: 'Акт II · 5–8' },
                        { id: 'act3', label: 'Акт III · 9–12' },
                        { id: 'act4', label: 'Акт IV · 13–16' },
                      ] as const
                    ).map((tb) => {
                      const activeTab = chronicleTab === tb.id;
                      return (
                        <button
                          key={tb.id}
                          type="button"
                          role="tab"
                          aria-selected={activeTab}
                          data-testid={`chronicle-tab-${tb.id}`}
                          onClick={() => {
                            audioEngine.playMechClick();
                            setChronicleTab(tb.id);
                          }}
                          className={`py-1 px-1 rounded border text-[9.5px] font-bold uppercase tracking-wide cursor-pointer whitespace-nowrap ${
                            activeTab
                              ? 'bg-[#3b2310] text-[#f5d57a] border-[#9f6e2e]'
                              : 'bg-[rgba(78,52,24,0.12)] text-[#3b2414] border-[#6d4b24]/35 hover:bg-[rgba(108,74,34,0.2)]'
                          }`}
                        >
                          {tb.label}
                        </button>
                      );
                    })}
                  </div>
                  <div className="grid grid-cols-3 gap-1">
                    {(
                      [
                        { id: 'mirror', label: 'Обратная (Навь)' },
                        { id: 'epic', label: 'Эпос и Клятвы' },
                        { id: 'postgame', label: settings.language === 'ru' || settings.language === 'uk' ? 'Постгейм' : 'Postgame' },
                      ] as const
                    ).map((tb) => {
                      const activeTab = chronicleTab === tb.id;
                      return (
                        <button
                          key={tb.id}
                          type="button"
                          role="tab"
                          aria-selected={activeTab}
                          data-testid={`chronicle-tab-${tb.id}`}
                          onClick={() => {
                            audioEngine.playMechClick();
                            setChronicleTab(tb.id);
                          }}
                          className={`py-1 px-1 rounded border text-[9.5px] font-bold uppercase tracking-wide cursor-pointer whitespace-nowrap ${
                            activeTab
                              ? 'bg-[#3b2310] text-[#f5d57a] border-[#9f6e2e]'
                              : 'bg-[rgba(78,52,24,0.12)] text-[#3b2414] border-[#6d4b24]/35 hover:bg-[rgba(108,74,34,0.2)]'
                          }`}
                        >
                          {tb.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Chapters Content (Acts I-IV) */}
              {(!isShortLandscape || campaignPage === 0) &&
                (chronicleTab === 'act1' || chronicleTab === 'act2' || chronicleTab === 'act3' || chronicleTab === 'act4') && (
                <div className="flex flex-col divide-y divide-[#6d4b24]/25 overflow-y-auto min-h-0" role="group" aria-label={t.chapterLabel}>
                  {CAMPAIGN_CHAPTERS.filter((c) => {
                    if (chronicleTab === 'act1') return c.act === 1;
                    if (chronicleTab === 'act2') return c.act === 2;
                    if (chronicleTab === 'act3') return c.act === 3;
                    return c.act === 4;
                  }).map((chSpec) => {
                    const ch = chSpec.id as ChapterId;
                    const locked = !meta.unlockedChapters.includes(ch);
                    const completed = meta.completedChapters.includes(ch);
                    const active = selectedChapter === ch && gameMode === 'campaign';
                    const chLoc = t.chapters[ch];
                    return (
                      <button
                        key={ch}
                        type="button"
                        data-testid={`title-chapter-${ch}`}
                        disabled={locked}
                        onMouseEnter={() => {
                          if (!locked) audioEngine.playMenuHover();
                        }}
                        onClick={() => {
                          audioEngine.playWoodLatch();
                          onSelectMode('campaign', null);
                          onSelectChapter(ch);
                        }}
                        className={`w-full text-left rounded transition-colors flex items-center justify-between gap-2 px-2 py-1 ${
                          locked
                            ? 'opacity-45 cursor-not-allowed'
                            : active
                              ? 'slavic-chronicle-active cursor-pointer'
                              : 'hover:bg-[rgba(128,88,36,0.1)] cursor-pointer'
                        }`}
                      >
                        <div className="min-w-0 flex-1 flex flex-col items-start text-left">
                          <div className="flex items-center gap-1.5 w-full text-left">
                            <span
                              className={`font-body font-bold leading-tight text-left text-xs sm:text-sm truncate ${
                                active ? 'text-[#5b3308]' : 'text-[#2c190c]'
                              }`}
                            >
                              {t.chapterLabel} {chLoc?.short ?? ch}: {chLoc?.title ?? chSpec.title}
                            </span>
                            {ch === 10 && (
                              <span className="px-1 py-0.5 rounded bg-[#4a2e16] text-[#f2d085] text-[9px] font-bold uppercase whitespace-nowrap shrink-0">
                                Три Пути
                              </span>
                            )}
                            {completed && (
                              <span className="text-[11px] font-bold text-[#1f6327] shrink-0" aria-label="Пройдено">
                                ✓
                              </span>
                            )}
                            {locked && (
                              <svg viewBox="0 0 16 16" className="w-3 h-3 text-[#5a4128] shrink-0" fill="currentColor" aria-hidden="true">
                                <path d="M5 7V5a3 3 0 016 0v2h1a1 1 0 011 1v5a1 1 0 01-1 1H4a1 1 0 01-1-1V8a1 1 0 011-1h1zm2 0h2V5a1 1 0 10-2 0v2z" />
                              </svg>
                            )}
                          </div>
                          <p className="font-body text-left text-[#3b2414] leading-tight text-[11px] truncate w-full">
                            {chLoc?.desc ?? chSpec.title}
                          </p>
                        </div>

                        <div className="w-5 shrink-0 flex items-center justify-center">
                          {active && (
                            <svg viewBox="0 0 36 36" className="w-5 h-5" aria-hidden="true">
                              <path
                                d="M18 2 L22 5 L27 4 L29 9 L34 12 L32 17 L34 22 L29 25 L27 30 L22 29 L18 33 L14 29 L9 30 L7 25 L2 22 L4 17 L2 12 L7 9 L9 4 L14 5 Z"
                                fill="#591813"
                                stroke="#350b08"
                                strokeWidth="1.2"
                              />
                              <circle cx="18" cy="17.5" r="9" fill="#6e1f18" stroke="#c89645" strokeWidth="1.1" />
                              <polygon points="18,12 22,17.5 18,23 14,17.5" fill="#cfa050" />
                            </svg>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}

              {(!isShortLandscape || campaignPage === 0) && chronicleTab === 'mirror' && (
                <div className="flex flex-col gap-1.5 overflow-y-auto min-h-0 pr-0.5">
                  <div className="rounded border border-[#2f523a]/60 bg-[#0d1912] p-2 text-[#c9efd6]">
                    <div className="font-display text-xs font-bold text-[#7df2a4]">
                      Обратная Летопись · Поход Нави ({(meta.completedMirrorMissions ?? []).length}/{MIRROR_MISSIONS.length})
                    </div>
                    <div className="text-[10.5px] text-[#98c4a6]">
                      Ведите Лешего, Пепельную Кикимору, навок и упырей против застав Дружины.
                    </div>
                  </div>
                  <div className="grid grid-cols-1 gap-1 overflow-y-auto">
                    {MIRROR_MISSIONS.map((m) => {
                      const active = gameMode === 'mirror' && selectedMirrorId === m.id;
                      const done = (meta.completedMirrorMissions ?? []).includes(m.id);
                      return (
                        <button
                          key={m.id}
                          type="button"
                          data-testid={`title-mirror-${m.id}`}
                          onClick={() => {
                            audioEngine.playWoodLatch();
                            onSelectMirrorMission(m.id);
                          }}
                          className={`p-2 rounded border text-left cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#1a3826] border-[#6ee79c] text-[#e6ffef]'
                              : 'bg-[#131d17] border-[#385842] text-[#cae0d1] hover:border-[#62bd83]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                            <span className="truncate">{m.title}</span>
                            <span className="font-mono-num text-[10px] text-[#f2c86b] shrink-0">
                              {done ? '✓ ' : ''}+{m.rewardGold} З
                            </span>
                          </div>
                          <div className="text-[10px] text-[#9ec4aa] truncate">{m.subtitle}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {(!isShortLandscape || campaignPage === 0) && chronicleTab === 'epic' && (
                <div className="flex flex-col gap-1.5 overflow-y-auto min-h-0 pr-0.5">
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#3b2414]">
                    Эпосы Порубежья · 3 этапа осады ({(meta.completedEpicCampaigns ?? []).length}/{EPIC_CAMPAIGNS.length})
                  </div>
                  <div className="grid grid-cols-1 gap-1">
                    {EPIC_CAMPAIGNS.map((ep) => {
                      const active = gameMode === 'epic' && selectedEpicId === ep.id;
                      const done = (meta.completedEpicCampaigns ?? []).includes(ep.id);
                      return (
                        <button
                          key={ep.id}
                          type="button"
                          data-testid={`title-epic-${ep.id}`}
                          onClick={() => {
                            audioEngine.playWoodLatch();
                            onSelectEpicCampaign(ep.id);
                          }}
                          className={`p-2 rounded border text-left cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#3b2310] border-[#f2c86b] text-[#f5e6c8]'
                              : 'bg-[#1b120b] border-[#5a4124] text-[#dfd0b2] hover:border-[#b88644]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold">
                            <span className="truncate">{ep.title}</span>
                            <span className="font-mono-num text-[10px] text-[#f2c86b] shrink-0">
                              {done ? '✓ ' : ''}+{ep.rewardGold} З
                            </span>
                          </div>
                          <div className="text-[10px] text-[#baa684] truncate">{ep.subtitle}</div>
                        </button>
                      );
                    })}
                  </div>

                  {/* 4 Oaths Toggles */}
                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <span className="text-[10.5px] font-bold uppercase tracking-wider text-[#3b2414]">
                      Клятвы дружины ({(meta.activeOaths ?? []).length}/4)
                    </span>
                    <span className="font-mono-num text-[10px] font-bold text-[#61340f]">
                      Казна: +{Math.round(aggregateOathModifiers(meta.activeOaths ?? []).goldBonusMult * 100)}%
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1">
                    {OATH_DEFS.map((oath) => {
                      const active = (meta.activeOaths ?? []).includes(oath.id);
                      return (
                        <button
                          key={oath.id}
                          type="button"
                          data-testid={`title-oath-${oath.id}`}
                          aria-pressed={active}
                          onClick={() => {
                            audioEngine.playMechClick();
                            onToggleOath(oath.id);
                          }}
                          className={`p-1.5 rounded border text-left cursor-pointer transition-colors ${
                            active
                              ? 'bg-[#5c251c] border-[#f09d5e] text-[#ffdcb8]'
                              : 'bg-[#17110b] border-[#5f4729] text-[#cbb694] hover:border-[#b88644]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 text-[10.5px] font-bold">
                            <span className="truncate">{oath.title}</span>
                            <span>{active ? 'ВКЛ' : 'ВЫКЛ'}</span>
                          </div>
                          <div className="text-[9.5px] text-[#e0988a] truncate">{oath.penalty}</div>
                          <div className="text-[9.5px] text-[#8fe09b] truncate">{oath.reward}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {(!isShortLandscape || campaignPage === 0) && chronicleTab === 'postgame' && (
                <div className="flex flex-col gap-1.5 overflow-y-auto min-h-0 pr-0.5">
                  {/* Endless Mode (Порубежье) + Daily Seed + NG+ */}
                  <div className="rounded border border-[#6d4b24]/45 bg-[#1b120b] p-2 text-[#e8d9bb] space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-display text-xs font-bold text-[#f2c86b]">
                          {t.endlessLabel}
                        </div>
                        <div className="text-[10.5px] text-[#baa684]">
                          Рекорд волн: {meta.endlessBestWave} · {meta.endlessUnlocked ? 'Открыто' : 'Откроется после Гл. XII'}
                        </div>
                      </div>
                      <button
                        type="button"
                        data-testid="title-mode-endless"
                        disabled={!meta.endlessUnlocked}
                        onClick={() => {
                          audioEngine.playWoodLatch();
                          onSelectMode('endless', null);
                        }}
                        className={`px-2.5 py-1 rounded border text-[10.5px] font-bold uppercase whitespace-nowrap ${
                          !meta.endlessUnlocked
                            ? 'opacity-45 border-[#4d3820] text-[#9e8a6b] cursor-not-allowed'
                            : gameMode === 'endless'
                              ? 'bg-[#6b2a20] border-[#f2c86b] text-[#f5e6c8] cursor-pointer'
                              : 'bg-[#2a1d11] border-[#8b5a2b] text-[#e6c47e] cursor-pointer'
                        }`}
                      >
                        {gameMode === 'endless' ? 'Выбрано' : 'Выбрать'}
                      </button>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        data-testid="title-daily-seed-btn"
                        onClick={() => {
                          audioEngine.playMechClick();
                          onToggleDailySeed();
                        }}
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase cursor-pointer whitespace-nowrap ${
                          dailySeedActive
                            ? 'bg-[#2d4f32] border-[#6bd683] text-[#d5f5db]'
                            : 'bg-[#17110b] border-[#5f4729] text-[#cbb694]'
                        }`}
                      >
                        {t.dailySeedLabel}: {dailySeedActive ? 'ВКЛ' : 'ВЫКЛ'}
                      </button>
                      <button
                        type="button"
                        data-testid="title-ngplus-btn"
                        disabled={!meta.ngPlusUnlocked}
                        onClick={() => {
                          audioEngine.playMechClick();
                          onToggleNgPlus();
                        }}
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase whitespace-nowrap ${
                          !meta.ngPlusUnlocked
                            ? 'opacity-45 bg-[#17110b] border-[#4d3820] text-[#9e8a6b] cursor-not-allowed'
                            : ngPlusActive
                              ? 'bg-[#5c251c] border-[#f09d5e] text-[#ffdcb8] cursor-pointer'
                              : 'bg-[#17110b] border-[#5f4729] text-[#cbb694] cursor-pointer'
                        }`}
                      >
                        {t.ngPlusLabel}: {ngPlusActive ? 'ВКЛ' : 'ВЫКЛ'}
                      </button>
                    </div>
                  </div>

                  {/* 10 Chronicle Trials */}
                  <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#3b2414]">
                    {t.trialsLabel} ({meta.trialsCompleted.length}/{CHRONICLE_TRIALS.length})
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1 max-h-[154px] overflow-y-auto pr-0.5">
                    {CHRONICLE_TRIALS.map((tr) => {
                      const done = meta.trialsCompleted.includes(tr.id);
                      const activeTrial = gameMode === 'trial' && selectedTrialId === tr.id;
                      return (
                        <button
                          key={tr.id}
                          type="button"
                          data-testid={`title-trial-${tr.id}`}
                          onClick={() => {
                            audioEngine.playWoodLatch();
                            onSelectMode('trial', tr.id);
                            onSelectChapter(tr.chapterBase as ChapterId);
                          }}
                          className={`p-1.5 rounded border text-left cursor-pointer transition-colors ${
                            activeTrial
                              ? 'bg-[#3b2310] border-[#f2c86b] text-[#f5e6c8]'
                              : 'bg-[#1b120b] border-[#5a4124] text-[#dfd0b2] hover:border-[#b88644]'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                            <span className="truncate">{tr.index}. {tr.title}</span>
                            {done && <span className="text-[#7ce092] shrink-0">✓</span>}
                          </div>
                          <div className="text-[9.5px] text-[#b9a480] truncate">{tr.ruleTag} · {tr.description}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Short Landscape Page 1 Next Footer */}
              {isShortLandscape && campaignPage === 0 && (
                <div className="pt-1 flex items-center justify-between gap-2 border-t border-[#6d4b24]/35 shrink-0">
                  <span className="font-mono-num text-[11px] font-bold text-[#4a2e16]">1 / 2</span>
                  <button
                    type="button"
                    data-testid="campaign-next-btn"
                    onClick={() => {
                      audioEngine.playMechClick();
                      setCampaignPage(1);
                    }}
                    className="h-8 px-4 rounded border border-[#8b5a2b] bg-gradient-to-b from-[#6b2a20] via-[#4a1c15] to-[#2c100c] text-[#f4e5c7] font-body font-bold text-xs uppercase tracking-[0.12em] cursor-pointer"
                  >
                    {t.nextPage} ›
                  </button>
                </div>
              )}

              {/* Difficulty & Start Battle (Shown on Page 1 on short landscape, or always on standard viewports) */}
              {(!isShortLandscape || campaignPage === 1) && (
                <>
                  <div className="flex items-center gap-2 pt-0.5 shrink-0">
                    <span className="h-px flex-1 bg-[#6d4b24]/40" />
                    <span className="font-body font-bold text-[10px] uppercase tracking-[0.18em] text-[#4a2e16]">
                      {t.difficulty}
                    </span>
                    <span className="h-px flex-1 bg-[#6d4b24]/40" />
                  </div>

                  <div className="grid grid-cols-4 gap-1.5 shrink-0" role="group" aria-label={t.difficulty}>
                    {DIFFICULTIES.map((diff, dIdx) => {
                      const active = settings.difficulty === diff;
                      const numeral = ['I', 'II', 'III', 'IV'][dIdx];
                      const label = t.difficulties[diff];
                      const shortName = label.replace(/\s*\([^)]*\)\s*/g, '').trim() || label;
                      return (
                        <button
                          key={diff}
                          type="button"
                          title={label}
                          aria-label={label}
                          aria-pressed={active}
                          onMouseEnter={() => audioEngine.playMenuHover()}
                          onClick={() => {
                            audioEngine.playMechClick();
                            onUpdateSettings({ ...settings, difficulty: diff });
                          }}
                          className="flex flex-col items-center gap-0.5 cursor-pointer group focus:outline-none"
                        >
                          <span className={`relative flex items-center justify-center w-8 h-8 ${active ? 'scale-105' : ''}`}>
                            <svg viewBox="0 0 48 48" className="w-full h-full" aria-hidden="true">
                              <circle
                                cx="24"
                                cy="24"
                                r="20.5"
                                fill={active ? '#4d381b' : '#26201a'}
                                stroke={active ? '#c99742' : '#6b5538'}
                                strokeWidth="2"
                              />
                              <circle
                                cx="24"
                                cy="24"
                                r="16.5"
                                fill={active ? '#372611' : '#1b1611'}
                                stroke={active ? '#9f7530' : '#4a3a26'}
                                strokeWidth="1.2"
                                strokeDasharray="2.5 1.8"
                              />
                            </svg>
                            <span
                              className={`absolute inset-0 flex items-center justify-center font-body font-bold text-xs tracking-wider ${
                                active ? 'text-[#f3dcab]' : 'text-[#bfab88]'
                              }`}
                            >
                              {numeral}
                            </span>
                          </span>
                          <span
                            className={`text-[10px] leading-tight text-center font-body font-bold line-clamp-1 max-w-full ${
                              active ? 'text-[#2b1507] underline decoration-[#8c5d22]/70 underline-offset-2' : 'text-[#4e341c]'
                            }`}
                          >
                            {shortName}
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="pt-1 flex items-center gap-1.5 shrink-0">
                    {isShortLandscape && (
                      <button
                        type="button"
                        data-testid="campaign-prev-btn"
                        onClick={() => {
                          audioEngine.playMechClick();
                          setCampaignPage(0);
                        }}
                        className="h-9 px-3 rounded border border-[#7c5b34] bg-[#2a1d12] text-[#e6d1a4] font-body font-bold text-xs uppercase tracking-[0.1em] cursor-pointer whitespace-nowrap"
                      >
                        ‹ {t.prevPage}
                      </button>
                    )}
                    <button
                      type="button"
                      data-start="true"
                      onMouseEnter={() => audioEngine.playMenuHover()}
                      onClick={() => {
                        audioEngine.playMenuClick();
                        onStart();
                      }}
                      className="flex-1 h-9 px-3 rounded border border-[#8b5a2b] bg-gradient-to-b from-[#6b2a20] via-[#4a1c15] to-[#2c100c] shadow-inner text-[#f4e5c7] font-body font-bold tracking-[0.14em] uppercase text-xs sm:text-sm hover:brightness-110 hover:border-[#b88644] cursor-pointer whitespace-nowrap"
                    >
                      {t.startBattle} ·{' '}
                      {gameMode === 'mirror'
                        ? `Навь · М${selectedMirrorId}`
                        : gameMode === 'epic'
                          ? 'Эпос'
                          : gameMode === 'endless'
                            ? t.endlessLabel
                            : gameMode === 'trial'
                              ? 'Испытание'
                              : activeChapterLoc.short}
                    </button>
                    {savedSummary && (
                      <button
                        type="button"
                        data-testid="title-continue-btn"
                        onMouseEnter={() => audioEngine.playMenuHover()}
                        onClick={() => {
                          audioEngine.playMenuClick();
                          onContinueSaved();
                        }}
                        className="h-9 px-2.5 rounded border border-[#8b5a2b] bg-gradient-to-b from-[#3b2c1c] via-[#281d12] to-[#1a120b] shadow-inner font-body font-bold tracking-[0.08em] uppercase text-xs text-[#e6c47e] hover:border-[#c99848] cursor-pointer whitespace-nowrap"
                      >
                        {t.continueBattle}
                      </button>
                    )}
                  </div>
                </>
              )}
            </div>

            {/* Slim Bottom Carved Timber Dowel */}
            <div className="h-1.5 -mx-1 rounded-full bg-gradient-to-b from-[#6e4a27] via-[#3e2612] to-[#211207] border border-[#8f6a3b] shadow-[0_6px_12px_rgba(0,0,0,0.88)] flex items-center justify-between px-1.5 shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[#b88c46]" />
              <span className="w-1.5 h-1.5 rounded-full bg-[#b88c46]" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
