import React, { useEffect, useRef, useState } from 'react';
import { audioEngine, MUSIC_TRACKS, MusicPlayerSnapshot } from '../game/audio';
import { getT } from '../game/i18n';
import { LanguageCode } from '../game/types';

interface MusicCarouselProps {
  language: LanguageCode;
  variant?: 'compact' | 'full' | 'hud';
  isMobile?: boolean;
  isShortLandscape?: boolean;
}

const BrassDiscGlyph: React.FC<{ spinning: boolean; sizeClass?: string }> = ({
  spinning,
  sizeClass = 'w-6 h-6',
}) => (
  <svg
    viewBox="0 0 32 32"
    className={`${sizeClass} shrink-0 ${spinning ? 'animate-[spin_9s_linear_infinite]' : ''}`}
    aria-hidden="true"
  >
    <circle cx="16" cy="16" r="14" fill="#2a1c10" stroke="#c89645" strokeWidth="1.6" />
    <circle cx="16" cy="16" r="10.5" fill="none" stroke="rgba(214,168,88,0.4)" strokeWidth="0.9" strokeDasharray="3 2" />
    <circle cx="16" cy="16" r="6.8" fill="none" stroke="rgba(214,168,88,0.55)" strokeWidth="0.9" />
    <circle cx="16" cy="16" r="3.4" fill="#8b281e" stroke="#e4bc70" strokeWidth="1" />
    <circle cx="16" cy="16" r="1.1" fill="#18100a" />
  </svg>
);

export const MusicCarousel: React.FC<MusicCarouselProps> = React.memo(({
  language,
  variant = 'compact',
  isMobile = false,
  isShortLandscape = false,
}) => {
  const t = getT(language);
  const [musicState, setMusicState] = useState<MusicPlayerSnapshot>(() => audioEngine.getMusicState());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const rootRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return audioEngine.subscribeMusic(setMusicState);
  }, []);

  useEffect(() => {
    if (!drawerOpen || variant !== 'hud') return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setDrawerOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('touchstart', handleOutside);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('touchstart', handleOutside);
    };
  }, [drawerOpen, variant]);

  const activeMeta = MUSIC_TRACKS[musicState.currentIndex] ?? MUSIC_TRACKS[0];
  const activeTitle = t.musicTracks[activeMeta.id];
  const hasAnyTracks = musicState.availableCount > 0;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      audioEngine.loadLocalMusicFiles(e.target.files);
      e.target.value = '';
    }
  };

  if (variant === 'hud') {
    return (
      <div ref={rootRef} className="relative pointer-events-auto shrink-0">
        <input
          ref={fileInputRef}
          type="file"
          accept=".ogg,audio/*"
          multiple
          onChange={handleFileChange}
          className="hidden"
          aria-label={t.musicPlayer.loadTracksBtn}
        />

        {isMobile ? (
          /* Mobile (portrait & landscape): Single Compact Brass Seal Trigger */
          <button
            type="button"
            data-testid="hud-music-mobile-toggle"
            aria-expanded={drawerOpen}
            aria-label={`${t.musicPlayer.carouselLabel}: ${activeTitle}`}
            title={activeTitle}
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              audioEngine.playMechClick();
              setDrawerOpen((prev) => !prev);
            }}
            className={`slavic-oak min-w-[34px] min-h-[34px] px-1.5 flex items-center justify-center gap-1 cursor-pointer ${
              drawerOpen ? 'border-[#e0ae58]' : ''
            }`}
          >
            <BrassDiscGlyph spinning={musicState.isPlaying} sizeClass="w-4 h-4" />
            <span className="text-[11px] font-semibold text-[#e8c682] leading-none">♪</span>
          </button>
        ) : (
          /* Desktop: Slim Carved Oak & Brass Mini-Player Strip */
          <div
            data-testid="hud-music-miniplayer"
            className="flex slavic-oak px-2 py-1 items-center gap-1.5"
          >
            <BrassDiscGlyph spinning={musicState.isPlaying} sizeClass="w-5 h-5" />
            <button
              type="button"
              data-testid="hud-music-prev-btn"
              aria-label={t.musicPlayer.prevTrack}
              title={t.musicPlayer.prevTrack}
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playMechClick();
                audioEngine.prevTrack();
              }}
              className="slavic-seal min-w-[26px] min-h-[26px] px-1 text-[10px] leading-none cursor-pointer"
            >
              ◀
            </button>
            <button
              type="button"
              data-testid="hud-music-toggle-btn"
              aria-label={musicState.isPlaying ? t.musicPlayer.pauseTrack : t.musicPlayer.play}
              title={musicState.isPlaying ? t.musicPlayer.pauseTrack : t.musicPlayer.play}
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playMechClick();
                audioEngine.togglePlayMusic();
              }}
              className="slavic-seal-active min-w-[28px] min-h-[26px] px-1.5 text-[10px] font-bold leading-none cursor-pointer"
            >
              {musicState.isPlaying ? '❚❚' : '▶'}
            </button>
            <button
              type="button"
              data-testid="hud-music-next-btn"
              aria-label={t.musicPlayer.nextTrack}
              title={t.musicPlayer.nextTrack}
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playMechClick();
                audioEngine.nextTrack(true);
              }}
              className="slavic-seal min-w-[26px] min-h-[26px] px-1 text-[10px] leading-none cursor-pointer"
            >
              ▶
            </button>

            <button
              type="button"
              data-testid="hud-music-list-toggle"
              aria-expanded={drawerOpen}
              title={activeTitle}
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                audioEngine.playMechClick();
                setDrawerOpen((prev) => !prev);
              }}
              className="min-h-[26px] px-1.5 flex items-center gap-1 text-left cursor-pointer hover:text-[#f6d996] max-w-[132px] xl:max-w-[172px]"
            >
              <span className="font-body text-[12px] font-semibold text-[#ecd5a4] truncate">{activeTitle}</span>
              <span className="text-[10px] text-[#c79d52] shrink-0">{drawerOpen ? '▴' : '▾'}</span>
            </button>
          </div>
        )}

        {/* Collapsible Parchment Track Scroll Popover */}
        {drawerOpen && (
          <div
            data-testid="hud-music-popover"
            className={`${
              isMobile
                ? 'fixed left-1/2 -translate-x-1/2 top-12 w-[min(300px,92vw)]'
                : 'absolute right-0 top-full mt-1.5 w-[268px]'
            } slavic-leather p-2 z-40 space-y-1.5`}
          >
            <div className="flex items-center justify-between gap-1.5 pb-1 border-b border-[rgba(176,134,74,0.35)]">
              <div className="flex items-center gap-2 min-w-0">
                <BrassDiscGlyph spinning={musicState.isPlaying} sizeClass="w-6 h-6" />
                <div className="min-w-0">
                  <div className="text-[9px] uppercase tracking-widest text-[#b89b6a]">
                    {t.musicPlayer.carouselLabel} · {musicState.currentIndex + 1}/{MUSIC_TRACKS.length}
                  </div>
                  <div className="font-body text-sm font-bold text-[#f2d085] truncate">{activeTitle}</div>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setDrawerOpen(false)}
                className="slavic-seal min-w-[26px] min-h-[26px] text-xs cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Playback controls inside popover (vital on mobile) */}
            <div className="flex items-center justify-between gap-1.5">
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playMenuClick();
                    audioEngine.prevTrack();
                  }}
                  className="slavic-seal min-w-[34px] min-h-[32px] px-2 text-xs cursor-pointer"
                  aria-label={t.musicPlayer.prevTrack}
                >
                  ◀◀
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playMenuClick();
                    audioEngine.togglePlayMusic();
                  }}
                  className="slavic-seal-active min-h-[32px] px-3 text-xs font-semibold cursor-pointer"
                >
                  {musicState.isPlaying ? `❚❚ ${t.musicPlayer.pauseTrack}` : `▶ ${t.musicPlayer.play}`}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    audioEngine.playMenuClick();
                    audioEngine.nextTrack(true);
                  }}
                  className="slavic-seal min-w-[34px] min-h-[32px] px-2 text-xs cursor-pointer"
                  aria-label={t.musicPlayer.nextTrack}
                >
                  ▶▶
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  audioEngine.playMenuClick();
                  fileInputRef.current?.click();
                }}
                className="slavic-seal min-h-[32px] px-2 text-[11px] font-semibold text-[#d7e2cc] cursor-pointer whitespace-nowrap"
              >
                + .ogg
              </button>
            </div>

            {/* Aged Parchment Scroll Track List */}
            <div className="slavic-parchment p-1.5 space-y-1">
              {MUSIC_TRACKS.map((track, idx) => {
                const isCurrent = musicState.currentTrackId === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    data-testid={`hud-music-track-${track.id}`}
                    onClick={() => {
                      audioEngine.playMenuClick();
                      audioEngine.selectTrack(track.id);
                    }}
                    className={`w-full px-2 py-1 text-left text-xs flex items-center justify-between gap-2 transition-colors cursor-pointer rounded-[2px] ${
                      isCurrent
                        ? 'bg-[rgba(122,34,24,0.16)] text-[#4f120b] font-bold border border-[#8b281e]/60'
                        : 'text-[#3a2515] hover:bg-[rgba(92,62,28,0.12)] font-semibold'
                    }`}
                  >
                    <span className="truncate">
                      <span className="font-mono-num text-[10px] text-[#6d4e2e] mr-1.5">{idx + 1}.</span>
                      {t.musicTracks[track.id]}
                    </span>
                    {isCurrent && <span className="text-[10px] text-[#8b281e] shrink-0">●</span>}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div
      data-testid={variant === 'compact' ? 'title-music-carousel' : 'settings-music-carousel'}
      className={`slavic-leather pointer-events-auto ${
        variant === 'compact'
          ? 'p-1.5 w-full space-y-1'
          : 'p-3 space-y-2'
      }`}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".ogg,audio/*"
        multiple
        onChange={handleFileChange}
        className="hidden"
        aria-label={t.musicPlayer.loadTracksBtn}
      />

      {/* Brass & Bog-Oak Music Box Header */}
      <div
        className={`slavic-oak flex flex-col gap-1 ${
          variant === 'compact'
            ? 'sm:flex-row sm:items-center sm:justify-between px-2 py-1'
            : 'sm:flex-row sm:items-center sm:justify-between px-2.5 py-1.5'
        }`}
      >
        <div className="min-w-0 flex items-center gap-1.5">
          <BrassDiscGlyph spinning={musicState.isPlaying} sizeClass={variant === 'compact' || isShortLandscape ? 'w-4 h-4 sm:w-5 sm:h-5' : 'w-6 h-6'} />
          <div className="min-w-0 flex-1">
            <div className="text-[9px] uppercase tracking-wider text-[#b89b6a] truncate leading-none">
              {t.musicPlayer.carouselLabel} · {musicState.currentIndex + 1}/{MUSIC_TRACKS.length}
            </div>
            <div className="font-body text-[11px] sm:text-xs font-bold text-[#f2d085] truncate slavic-embossed leading-tight">
              {activeTitle}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-1 shrink-0">
          <button
            type="button"
            data-testid="music-prev-btn"
            aria-label={t.musicPlayer.prevTrack}
            title={t.musicPlayer.prevTrack}
            onClick={() => {
              audioEngine.playMechClick();
              audioEngine.prevTrack();
            }}
            className="slavic-seal min-w-[26px] min-h-[24px] px-1.5 text-[10px] cursor-pointer"
          >
            ◀◀
          </button>
          <button
            type="button"
            data-testid="music-toggle-btn"
            aria-label={musicState.isPlaying ? t.musicPlayer.pauseTrack : t.musicPlayer.play}
            title={musicState.isPlaying ? t.musicPlayer.pauseTrack : t.musicPlayer.play}
            onClick={() => {
              audioEngine.playMechClick();
              audioEngine.togglePlayMusic();
            }}
            className="slavic-seal-active min-h-[24px] px-2 text-[10px] font-semibold cursor-pointer"
          >
            {musicState.isPlaying ? `❚❚ ${t.musicPlayer.pauseTrack}` : `▶ ${t.musicPlayer.play}`}
          </button>
          <button
            type="button"
            data-testid="music-next-btn"
            aria-label={t.musicPlayer.nextTrack}
            title={t.musicPlayer.nextTrack}
            onClick={() => {
              audioEngine.playMechClick();
              audioEngine.nextTrack(true);
            }}
            className="slavic-seal min-w-[26px] min-h-[24px] px-1.5 text-[10px] cursor-pointer"
          >
            ▶▶
          </button>
          <button
            type="button"
            data-testid="music-load-files-btn"
            onClick={() => {
              audioEngine.playMechClick();
              fileInputRef.current?.click();
            }}
            className="slavic-seal min-h-[24px] px-1.5 text-[10px] font-semibold text-[#d2dfc4] cursor-pointer whitespace-nowrap"
          >
            + .ogg
          </button>
        </div>
      </div>

      {/* Aged Parchment Scroll Track Index */}
      <div
        className={`slavic-parchment p-1 ${
          variant === 'compact'
            ? 'grid grid-cols-2 sm:grid-cols-3 gap-0.5'
            : 'grid grid-cols-1 sm:grid-cols-2 gap-1'
        }`}
      >
        {MUSIC_TRACKS.map((track, idx) => {
          const isCurrent = musicState.currentTrackId === track.id;
          const isAvailable = musicState.availableIds.includes(track.id);
          return (
            <button
              key={track.id}
              type="button"
              data-testid={`music-track-${track.id}`}
              onClick={() => {
                audioEngine.playMenuClick();
                audioEngine.selectTrack(track.id);
              }}
              className={`px-1.5 py-0.5 text-left text-[11px] transition-colors cursor-pointer truncate flex items-center justify-between gap-1 rounded-[2px] ${
                isCurrent
                  ? 'bg-[rgba(122,34,24,0.18)] text-[#4f120b] font-bold border border-[#8b281e]/60'
                  : 'text-[#3a2515] hover:bg-[rgba(92,62,28,0.12)] font-semibold border border-transparent'
              }`}
              title={`${t.musicTracks[track.id]} (${track.filename})`}
            >
              <span className="truncate">
                <span className="font-mono-num text-[9.5px] text-[#6d4e2e] mr-1">{idx + 1}.</span>
                {t.musicTracks[track.id]}
              </span>
              {!isAvailable && variant === 'full' && (
                <span className="text-[9.5px] text-[#6d4e2e] shrink-0">({track.filename})</span>
              )}
              {isCurrent && <span className="text-[8px] text-[#8b281e] shrink-0">●</span>}
            </button>
          );
        })}
      </div>

      {!hasAnyTracks && (
        <p className="text-[10px] text-[#baa684] leading-tight truncate">
          {t.musicPlayer.noAudioHint}
        </p>
      )}
    </div>
  );
});
