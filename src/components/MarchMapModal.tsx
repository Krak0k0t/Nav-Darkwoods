import React, { useEffect, useMemo, useState } from 'react';
import { audioEngine } from '../game/audio';
import { aggregateMarchBonuses, MARCH_ACTS, MARCH_ENCOUNTERS } from '../game/expansions';
import { CampaignMetaState, selectMarchBranch, triggerNextMarchEncounter } from '../game/meta';
import { MarchActId, MarchBranchId } from '../game/types';

interface MarchMapModalProps {
  meta: CampaignMetaState;
  onUpdateMeta: (next: CampaignMetaState) => void;
  onClose: () => void;
}

export const MarchMapModal: React.FC<MarchMapModalProps> = React.memo(({ meta, onUpdateMeta, onClose }) => {
  const [notice, setNotice] = useState<string | null>(null);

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

  const maxUnlocked = useMemo(
    () => Math.max(1, ...(meta.unlockedChapters ?? [1])),
    [meta.unlockedChapters],
  );
  const bonuses = useMemo(
    () => aggregateMarchBonuses(meta.marchChoices, meta.marchEncountersDone),
    [meta.marchChoices, meta.marchEncountersDone],
  );
  const allEncountersDone = (meta.marchEncountersDone?.length ?? 0) >= MARCH_ENCOUNTERS.length;

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 2500);
  };

  const handleChooseBranch = (actId: MarchActId, branchId: MarchBranchId, title: string) => {
    audioEngine.playWoodLatch();
    const next = selectMarchBranch(meta, actId, branchId);
    onUpdateMeta(next);
    showNotice(`Выбран путь: ${title}`);
  };

  const handleScoutEncounter = () => {
    const res = triggerNextMarchEncounter(meta);
    if (res.resolved) {
      audioEngine.playWoodLatch();
      onUpdateMeta(res.meta);
      const enc = MARCH_ENCOUNTERS.find((e) => e.id === res.resolved);
      showNotice(`${enc?.title ?? 'Разведка'}: +${res.goldGranted} казны похода`);
    } else {
      audioEngine.playMechClick();
      showNotice('Все тракты уже разведаны');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/68 flex items-center justify-center p-2.5 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Путь Воеводы"
      onClick={onClose}
    >
      <div
        data-testid="march-map-modal"
        onClick={(e) => e.stopPropagation()}
        className="slavic-wooden-board w-full max-w-[780px] max-h-[92vh] rounded border border-[#75532d] shadow-[0_18px_48px_rgba(0,0,0,0.92)] p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[rgba(168,128,68,0.34)] shrink-0">
          <div className="min-w-0">
            <h2 className="font-display font-bold text-sm sm:text-base tracking-wider uppercase text-[#f3e1bd] truncate">
              Путь Воеводы · Стратегическая карта похода
            </h2>
            <p className="text-[10.5px] text-[#baa684] truncate">
              Выберите развилки похода между актами и разведайте тракты для постоянных бонусов в главах
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <div className="slavic-inset px-2.5 py-1 flex items-center gap-1.5 text-xs font-mono-num font-bold text-[#f2c86b]">
              <span>Казна:</span>
              <span>{meta.campaignGold}</span>
            </div>
            <button
              type="button"
              data-testid="march-map-close-btn"
              aria-label="Закрыть карту похода"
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

        {/* Route SVG Map Header */}
        <div className="slavic-inset px-3 py-2 bg-[#140e09]/95 border border-[#4f3820] shrink-0">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 flex-wrap">
              {MARCH_ACTS.map((act, idx) => {
                const unlocked = maxUnlocked >= act.unlockChapter;
                const chosen = Boolean(meta.marchChoices?.[act.id]);
                return (
                  <React.Fragment key={act.id}>
                    <div
                      className={`px-2 py-0.5 rounded border text-[10px] font-bold uppercase tracking-wide ${
                        !unlocked
                          ? 'bg-[#1a130d] text-[#7a6b55] border-[#3a2c1d]'
                          : chosen
                            ? 'bg-[#213a23] text-[#9be3a4] border-[#4d8753]'
                            : 'bg-[#3b2511] text-[#f2c86b] border-[#a87834]'
                      }`}
                    >
                      {idx + 1}. {act.title}
                    </div>
                    {idx < MARCH_ACTS.length - 1 && (
                      <span className="text-[#8a6838] font-bold text-xs" aria-hidden="true">→</span>
                    )}
                  </React.Fragment>
                );
              })}
            </div>
            <div className="font-mono-num text-[10.5px] text-[#e8d5b3]">
              Развилок выбрано: {Object.keys(meta.marchChoices ?? {}).length}/4
            </div>
          </div>
        </div>

        {notice && (
          <div className="px-2.5 py-1 rounded bg-[#27381f] border border-[#5f8d4b] text-[11px] text-[#d6f5c8] text-center shrink-0">
            {notice}
          </div>
        )}

        {/* Scrollable Body */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-2.5">
          {/* Aggregate Bonuses Strip */}
          <div
            data-testid="march-bonus-summary"
            className="slavic-parchment px-3 py-2 rounded border border-[#5d3d1c] text-[#2a170a] flex flex-wrap items-center justify-between gap-2"
          >
            <span className="font-display text-xs font-bold uppercase tracking-wider text-[#4b2310]">
              Суммарный дар похода:
            </span>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 font-mono-num text-[11px] font-bold text-[#3b2210]">
              <span>+{bonuses.startingGoldBonus} злата</span>
              <span>+{bonuses.startingWoodBonus} леса</span>
              <span>+{bonuses.startingFaithBonus} Веры</span>
              <span>+{bonuses.extraWorkers} холоп.</span>
              <span>+{Math.round(bonuses.faithRateBonus * 100)}% приток Веры</span>
              <span>+{bonuses.heroArmorBonus} броня героев</span>
              <span>Волны ×{bonuses.waveDelayMult.toFixed(2)}</span>
            </div>
          </div>

          {/* 4 Crossroads */}
          <div className="space-y-2">
            {MARCH_ACTS.map((act) => {
              const unlocked = maxUnlocked >= act.unlockChapter;
              const selectedBranch = meta.marchChoices?.[act.id];
              return (
                <section
                  key={act.id}
                  data-testid={`march-act-${act.id}`}
                  className={`slavic-inset p-2.5 border ${
                    unlocked
                      ? 'bg-[#17100a]/90 border-[#573e22]'
                      : 'bg-[#140e09]/60 border-[#382919] opacity-65'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 pb-1.5 border-b border-[#3c2a18]">
                    <div className="min-w-0">
                      <h3 className="font-display text-xs sm:text-sm font-bold text-[#f2d085] truncate">
                        {act.title}
                      </h3>
                      <p className="text-[10.5px] text-[#baa684] truncate">{act.subtitle}</p>
                    </div>
                    <span className="font-mono-num text-[10px] font-bold uppercase px-1.5 py-0.5 rounded bg-[#23180f] border border-[#5a4124] text-[#d8be92] shrink-0">
                      {unlocked ? 'Доступно' : `Откроется с гл. ${act.unlockChapter}`}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 mt-2">
                    {act.branches.map((br) => {
                      const isActive = selectedBranch === br.id;
                      return (
                        <button
                          key={br.id}
                          type="button"
                          data-testid={`march-branch-${br.id}`}
                          disabled={!unlocked}
                          onClick={() => handleChooseBranch(act.id, br.id, br.title)}
                          className={`p-2 rounded border text-left transition-colors flex flex-col justify-between gap-1 ${
                            !unlocked
                              ? 'bg-[#140e0a] border-[#332415] text-[#7b6c55] cursor-not-allowed'
                              : isActive
                                ? 'bg-[#4f2f14] border-[#e8b954] text-[#faebca] cursor-pointer'
                                : 'bg-[#1c140d] border-[#4c3720] text-[#dfd0b2] hover:border-[#b88644] cursor-pointer'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                              <span className="truncate">{br.title}</span>
                              {isActive && <span className="text-[#9be8a6] shrink-0">✓</span>}
                            </div>
                            <p className="text-[10px] text-[#b9a582] leading-snug mt-0.5">{br.subtitle}</p>
                          </div>
                          <div className="text-[10px] font-semibold text-[#92de9e] pt-1 border-t border-[#4b361f]/45">
                            {br.effectText}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>

          {/* Overland Encounters */}
          <section className="slavic-inset p-2.5 bg-[#17100a]/90 border border-[#573e22] space-y-2">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h3 className="font-display text-xs sm:text-sm font-bold text-[#f2d085]">
                  Случайные встречи на тракте ({meta.marchEncountersDone?.length ?? 0}/{MARCH_ENCOUNTERS.length})
                </h3>
                <p className="text-[10.5px] text-[#baa684]">
                  Разведка дозора приносит золото в казну Стоянки и постоянный припас на миссии
                </p>
              </div>
              <button
                type="button"
                data-testid="march-scout-btn"
                disabled={allEncountersDone}
                onClick={handleScoutEncounter}
                className={`px-3 py-1.5 rounded border text-[11px] font-bold uppercase tracking-wider whitespace-nowrap shrink-0 ${
                  allEncountersDone
                    ? 'bg-[#1b2b1d] text-[#8be098] border-[#3d7345] cursor-default'
                    : 'bg-[#5c3618] text-[#f7dca1] border-[#c89646] hover:brightness-110 cursor-pointer'
                }`}
              >
                {allEncountersDone ? 'Тракты разведаны' : 'Разведать тракт'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5">
              {MARCH_ENCOUNTERS.map((enc) => {
                const done = (meta.marchEncountersDone ?? []).includes(enc.id);
                return (
                  <div
                    key={enc.id}
                    data-testid={`march-encounter-${enc.id}`}
                    className={`p-2 rounded border ${
                      done
                        ? 'bg-[#1a291b] border-[#487e4e] text-[#dcf5df]'
                        : 'bg-[#140e09] border-[#42301c] text-[#aa9777] opacity-75'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 text-[11px] font-bold">
                      <span className="truncate">{enc.title}</span>
                      <span>{done ? '✓' : '·'}</span>
                    </div>
                    <p className="text-[10px] leading-snug mt-0.5">{enc.description}</p>
                    <div className="text-[9.5px] font-semibold text-[#f0cf88] mt-1">{enc.effectText}</div>
                  </div>
                );
              })}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
});
