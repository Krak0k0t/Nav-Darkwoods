import React, { useEffect, useMemo, useState } from 'react';
import { audioEngine } from '../game/audio';
import {
  BESTIARY_40,
  BestiaryCategory,
  EASTER_EGGS_15,
  SKAZ_O_VOEVODE,
} from '../game/campaignData';
import { getT } from '../game/i18n';
import { CampaignMetaState } from '../game/meta';
import { HudSnapshot, LanguageCode, UnitKind } from '../game/types';

interface BestiaryModalProps {
  hud: HudSnapshot;
  meta?: CampaignMetaState;
  language: LanguageCode;
  onClose: () => void;
}

type CodexTab = BestiaryCategory | 'eggs';

const TAB_DEFS: Array<{ id: CodexTab; label: string }> = [
  { id: 'infantry', label: 'Пехота (8)' },
  { id: 'elite', label: 'Элита (8)' },
  { id: 'siege', label: 'Осада (5)' },
  { id: 'miniboss', label: 'Мини-боссы (6)' },
  { id: 'boss', label: 'Боссы (4)' },
  { id: 'allies', label: 'Дружина (9)' },
  { id: 'eggs', label: 'Пасхалки (15)' },
];

const BESTIARY_BY_CATEGORY: Record<BestiaryCategory, typeof BESTIARY_40> = {
  infantry: BESTIARY_40.filter((e) => e.category === 'infantry'),
  elite: BESTIARY_40.filter((e) => e.category === 'elite'),
  siege: BESTIARY_40.filter((e) => e.category === 'siege'),
  miniboss: BESTIARY_40.filter((e) => e.category === 'miniboss'),
  boss: BESTIARY_40.filter((e) => e.category === 'boss'),
  allies: BESTIARY_40.filter((e) => e.category === 'allies'),
};

const EMPTY_BESTIARY: typeof BESTIARY_40 = [];

export const BestiaryModal: React.FC<BestiaryModalProps> = React.memo(({ hud, meta, language, onClose }) => {
  const t = getT(language);
  const [tab, setTab] = useState<CodexTab>('infantry');
  const [selectedIdx, setSelectedIdx] = useState(0);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const seenSet = useMemo(() => {
    const next = new Set<UnitKind>(meta?.bestiarySeen ?? []);
    for (const k of hud.seenUnitKinds ?? []) next.add(k);
    return next;
  }, [meta?.bestiarySeen, hud.seenUnitKinds]);

  const killsByKind = useMemo(() => {
    const next: Partial<Record<UnitKind, number>> = { ...(meta?.bestiaryKills ?? {}) };
    for (const [k, v] of Object.entries(hud.slainByKind ?? {})) {
      const uk = k as UnitKind;
      next[uk] = (next[uk] ?? 0) + (v ?? 0);
    }
    return next;
  }, [meta?.bestiaryKills, hud.slainByKind]);

  const foundEggsSet = useMemo(() => {
    const next = new Set<string>(meta?.easterEggsFound ?? []);
    for (const egg of hud.discoveredEggs ?? []) next.add(egg);
    return next;
  }, [meta?.easterEggsFound, hud.discoveredEggs]);

  const entriesForTab = tab === 'eggs' ? EMPTY_BESTIARY : BESTIARY_BY_CATEGORY[tab];

  const activeListLen = tab === 'eggs' ? EASTER_EGGS_15.length : entriesForTab.length;
  const clampedIdx = activeListLen > 0 ? selectedIdx % activeListLen : 0;
  const activeEntry = tab !== 'eggs' ? entriesForTab[clampedIdx] : null;
  const activeEgg = tab === 'eggs' ? EASTER_EGGS_15[clampedIdx] : null;

  const isEntrySeen = activeEntry
    ? tab === 'allies' || (activeEntry.unitKind ? seenSet.has(activeEntry.unitKind as UnitKind) : true)
    : true;
  const slainCount =
    activeEntry?.unitKind ? (killsByKind[activeEntry.unitKind as UnitKind] ?? 0) : 0;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-2.5 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={t.bestiaryTitle}
      onClick={onClose}
    >
      <div
        data-testid="bestiary-modal"
        onClick={(e) => e.stopPropagation()}
        className="slavic-wooden-board w-full max-w-[640px] max-h-[90vh] rounded border border-[#6e4c2a] shadow-[0_16px_42px_rgba(0,0,0,0.92)] p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[rgba(148,112,62,0.32)] shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <span className="text-[#e8ba58] text-sm leading-none" aria-hidden="true">❖</span>
            <h2 className="font-display font-bold text-sm sm:text-base tracking-wider uppercase text-[#f0dec0] truncate">
              {t.bestiaryTitle} · Бестиарий (40)
            </h2>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <span className="font-mono-num text-[11px] text-[#baa684]">
              Пасхалки: {foundEggsSet.size}/15
            </span>
            <button
              type="button"
              data-testid="bestiary-close-btn"
              aria-label={t.close}
              onClick={() => {
                audioEngine.playMechClick();
                onClose();
              }}
              className="slavic-iron-rivet w-7 h-7 rounded-full flex items-center justify-center text-[#dfc89e] hover:text-[#f6d57e] cursor-pointer text-xs font-bold"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Category Tabs */}
        <div className="grid grid-cols-4 sm:grid-cols-7 gap-1 shrink-0">
          {TAB_DEFS.map((td) => {
            const active = tab === td.id;
            return (
              <button
                key={td.id}
                type="button"
                data-testid={`bestiary-tab-${td.id}`}
                onClick={() => {
                  audioEngine.playParchmentRustle();
                  setTab(td.id);
                  setSelectedIdx(0);
                }}
                className={`py-1 px-1 rounded text-[10px] font-semibold border cursor-pointer truncate transition-colors ${
                  active
                    ? 'bg-[#4f3218] text-[#f4d78e] border-[#c49245]'
                    : 'bg-[#1a130d]/80 text-[#b4a081] border-[#4e3821] hover:text-[#ebd8b5]'
                }`}
              >
                {td.label}
              </button>
            );
          })}
        </div>

        {/* Selector Chips */}
        <div className="flex flex-wrap gap-1 shrink-0 max-h-[88px] overflow-y-auto">
          {tab !== 'eggs'
            ? entriesForTab.map((entry, idx) => {
                const selected = idx === clampedIdx;
                const seen =
                  tab === 'allies' || (entry.unitKind ? seenSet.has(entry.unitKind as UnitKind) : true);
                return (
                  <button
                    key={entry.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playMechClick();
                      setSelectedIdx(idx);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#6b2f1f] text-[#f5dfb3] border-[#d69f48]'
                        : seen
                          ? 'bg-[#21170e] text-[#cdbb9c] border-[#4d3721] hover:border-[#8e6637]'
                          : 'bg-[#15100b] text-[#7c6e59] border-[#382919]'
                    }`}
                  >
                    #{entry.index} {entry.name}
                  </button>
                );
              })
            : EASTER_EGGS_15.map((egg, idx) => {
                const selected = idx === clampedIdx;
                const found = foundEggsSet.has(egg.id);
                return (
                  <button
                    key={egg.id}
                    type="button"
                    onClick={() => {
                      audioEngine.playMechClick();
                      setSelectedIdx(idx);
                    }}
                    className={`px-2 py-0.5 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#6b2f1f] text-[#f5dfb3] border-[#d69f48]'
                        : found
                          ? 'bg-[#162d1c] text-[#9de6aa] border-[#3d7c4a]'
                          : 'bg-[#15100b] text-[#8d7d66] border-[#382919]'
                    }`}
                  >
                    #{egg.index} {found ? '✓ ' : ''}{egg.title}
                  </button>
                );
              })}
        </div>

        {/* Active Card */}
        <div className="flex-1 min-h-0 overflow-y-auto space-y-2">
          {activeEntry && (
            <div className="slavic-inset rounded p-3 flex flex-col gap-2.5 bg-[#16100a]/90 border border-[#4e3820]">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-display font-bold text-sm sm:text-base text-[#f4dfb6] truncate">
                    #{activeEntry.index} · {activeEntry.name}
                  </h3>
                  <p className="text-[11px] text-[#baa482]">
                    {activeEntry.role} · Условие: {activeEntry.unlockHint}
                  </p>
                </div>
                <span
                  className={`px-2 py-0.5 rounded text-[9.5px] font-mono-num font-bold uppercase shrink-0 border ${
                    isEntrySeen
                      ? 'bg-[#143020] text-[#7be6a1] border-[#3f9160]'
                      : 'bg-[#282017] text-[#9c8c74] border-[#5c4832]'
                  }`}
                >
                  {isEntrySeen
                    ? `${t.bestiary.seenLabel}${slainCount > 0 ? ` · ${t.bestiary.slainLabel}: ${slainCount}` : ''}`
                    : t.bestiary.unseenLabel}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-1.5 text-center">
                <div className="bg-[#21170e] border border-[#44311c] rounded py-1 px-1">
                  <div className="text-[9px] uppercase text-[#a38e6d]">{t.bestiary.hpLabel}</div>
                  <div className="font-mono-num text-xs font-bold text-[#95e29e]">{activeEntry.hp}</div>
                </div>
                <div className="bg-[#21170e] border border-[#44311c] rounded py-1 px-1">
                  <div className="text-[9px] uppercase text-[#a38e6d]">{t.bestiary.dmgLabel}</div>
                  <div className="font-mono-num text-xs font-bold text-[#f2b363]">{activeEntry.damage}</div>
                </div>
                <div className="bg-[#21170e] border border-[#44311c] rounded py-1 px-1">
                  <div className="text-[9px] uppercase text-[#a38e6d]">{t.bestiary.armLabel}</div>
                  <div className="font-mono-num text-xs font-bold text-[#9bc6e6]">{activeEntry.armor}</div>
                </div>
                <div className="bg-[#21170e] border border-[#44311c] rounded py-1 px-1">
                  <div className="text-[9px] uppercase text-[#a38e6d]">Уязвимость</div>
                  <div className="text-[10.5px] font-bold text-[#e5d2ad] truncate">{activeEntry.vulnerability}</div>
                </div>
              </div>

              <div className="space-y-1 text-xs leading-snug">
                <span className="text-[10px] uppercase tracking-wider font-bold text-[#cfa050] block">
                  {t.bestiary.loreLabel}
                </span>
                <p className="text-[#e6d6b8]">{activeEntry.lore}</p>
              </div>
            </div>
          )}

          {activeEgg && (
            <div className="space-y-2">
              <div className="slavic-inset rounded p-3 flex flex-col gap-2 bg-[#16100a]/90 border border-[#4e3820]">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display font-bold text-sm sm:text-base text-[#f4dfb6] min-w-0">
                    #{activeEgg.index} · {activeEgg.title}
                  </h3>
                  <span
                    className={`px-2 py-0.5 rounded text-[9.5px] font-bold uppercase border whitespace-nowrap shrink-0 ${
                      foundEggsSet.has(activeEgg.id)
                        ? 'bg-[#143020] text-[#7be6a1] border-[#3f9160]'
                        : 'bg-[#282017] text-[#9c8c74] border-[#5c4832]'
                    }`}
                  >
                    {foundEggsSet.has(activeEgg.id) ? 'Найдена' : `Глава ${activeEgg.chapter}`}
                  </span>
                </div>
                <p className="text-xs text-[#e6d6b8] leading-relaxed">{activeEgg.description}</p>
              </div>

              <div className="slavic-inset rounded p-3 bg-[#150f0a] border border-[#6b4b24] space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display text-xs font-bold uppercase tracking-wider text-[#f2c86b]">
                    {SKAZ_O_VOEVODE.title}
                  </span>
                  <span className="text-[10px] text-[#9be0aa]">
                    {meta?.skazUnlocked ? 'Открыт (Финал)' : 'Откроется после Главы XII'}
                  </span>
                </div>
                <p className="text-xs italic text-[#d5c3a1] leading-relaxed">
                  {meta?.skazUnlocked
                    ? `«${SKAZ_O_VOEVODE.text}»`
                    : 'Пройдите Главу XII «Явь и Навь», чтобы услышать финал сказания от голоса Лешего.'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Pagination / Footer */}
        <div className="flex items-center justify-between gap-2 shrink-0 pt-0.5">
          <button
            type="button"
            data-testid="bestiary-prev-btn"
            onClick={() => {
              audioEngine.playParchmentRustle();
              setSelectedIdx((clampedIdx - 1 + activeListLen) % Math.max(1, activeListLen));
            }}
            className="slavic-seal px-3 py-1 text-xs font-semibold text-[#e6d4b2] cursor-pointer"
          >
            ← {t.prevPage}
          </button>
          <span className="font-mono-num text-[11px] text-[#b8a27d]">
            {clampedIdx + 1} / {activeListLen}
          </span>
          <button
            type="button"
            data-testid="bestiary-next-btn"
            onClick={() => {
              audioEngine.playParchmentRustle();
              setSelectedIdx((clampedIdx + 1) % Math.max(1, activeListLen));
            }}
            className="slavic-seal px-3 py-1 text-xs font-semibold text-[#e6d4b2] cursor-pointer"
          >
            {t.nextPage} →
          </button>
        </div>
      </div>
    </div>
  );
});
