import React, { useEffect } from 'react';
import { audioEngine } from '../game/audio';
import { Ch10PathId, SKAZ_O_VOEVODE, THREE_PATHS } from '../game/campaignData';
import { CampaignMetaState } from '../game/meta';
import { Act2Bonus, Ch10Path } from '../game/types';

export type InterludeModalMode = 'act2_bonus' | 'ch10_path' | 'ch12_ending';

interface ChoiceInterludeModalProps {
  mode: InterludeModalMode;
  meta: CampaignMetaState;
  onChooseAct2Bonus?: (bonus: Act2Bonus) => void;
  onChooseCh10Path?: (path: Ch10Path) => void;
  onClose: () => void;
}

const CH10_PATH_KEYS: readonly Ch10PathId[] = ['homeland', 'will', 'vedunya'];

export const ChoiceInterludeModal: React.FC<ChoiceInterludeModalProps> = React.memo(({
  mode,
  meta,
  onChooseAct2Bonus,
  onChooseCh10Path,
  onClose,
}) => {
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

  const endingKey: Ch10PathId = meta.endingSeen ?? meta.ch10Path ?? 'homeland';
  const endingDef = THREE_PATHS[endingKey];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-3 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={
        mode === 'act2_bonus'
          ? 'Выбор Акта II'
          : mode === 'ch10_path'
            ? 'Глава X · Три Пути'
            : endingDef.endingTitle
      }
    >
      <div
        data-testid={`interlude-modal-${mode}`}
        onClick={(e) => e.stopPropagation()}
        className="slavic-wooden-board w-full max-w-[680px] max-h-[90vh] rounded border border-[#7c582e] shadow-[0_18px_48px_rgba(0,0,0,0.95)] p-4 flex flex-col gap-3 overflow-y-auto"
      >
        {mode === 'act2_bonus' && (
          <>
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[rgba(168,128,68,0.34)]">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold uppercase tracking-wider text-[#f3dca0]">
                  Наследие Пепелища · Выбор Акта II
                </h2>
                <p className="text-xs text-[#cbb898] mt-0.5">
                  Пепелище позади. На что направите силы перед походом на Городище и Болота?
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="slavic-iron-rivet w-7 h-7 rounded-full text-xs font-bold text-[#dfc89e] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                data-testid="choice-act2-walls"
                onClick={() => {
                  audioEngine.playWoodLatch();
                  onChooseAct2Bonus?.('walls');
                }}
                className="slavic-inset p-3 text-left border border-[#7d582c] hover:border-[#e8b954] bg-[#18110b] space-y-1.5 cursor-pointer"
              >
                <div className="font-display text-sm font-bold text-[#f4d489]">Укрепление Стен</div>
                <p className="text-xs text-[#cbb898] leading-snug">
                  Малуша заложит двойные дубовые венцы на всех подступах Акта II.
                </p>
                <div className="text-[11px] font-semibold text-[#8ce0a2]">
                  +25% HP стен, ворот и башен в главах 6–8
                </div>
              </button>

              <button
                type="button"
                data-testid="choice-act2-scouting"
                onClick={() => {
                  audioEngine.playWoodLatch();
                  onChooseAct2Bonus?.('scouting');
                }}
                className="slavic-inset p-3 text-left border border-[#7d582c] hover:border-[#e8b954] bg-[#18110b] space-y-1.5 cursor-pointer"
              >
                <div className="font-display text-sm font-bold text-[#97dbf2]">Дальняя Разведка</div>
                <p className="text-xs text-[#cbb898] leading-snug">
                  Добрыня вышлет дозоры к бродам и болотам ещё до первой волны.
                </p>
                <div className="text-[11px] font-semibold text-[#9fdbf5]">
                  Расширенный обзор и раннее раскрытие маяков в главах 6–8
                </div>
              </button>
            </div>
          </>
        )}

        {mode === 'ch10_path' && (
          <>
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[rgba(168,128,68,0.34)]">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold uppercase tracking-wider text-[#f3dca0]">
                  Глава X · Три Пути перед Гостомыслом
                </h2>
                <p className="text-xs text-[#cbb898] mt-0.5">
                  Выбор определит укрепления на Погосте Гостомысл (гл. 11) и судьбу финала «Явь и Навь» (гл. 12).
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="slavic-iron-rivet w-7 h-7 rounded-full text-xs font-bold text-[#dfc89e] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {CH10_PATH_KEYS.map((pathKey) => {
                const p = THREE_PATHS[pathKey];
                const selected = meta.ch10Path === pathKey;
                return (
                  <button
                    key={pathKey}
                    type="button"
                    data-testid={`choice-ch10-${pathKey}`}
                    onClick={() => {
                      audioEngine.playWoodLatch();
                      onChooseCh10Path?.(pathKey);
                    }}
                    className={`slavic-inset p-3 text-left flex flex-col justify-between gap-2 border cursor-pointer transition-colors ${
                      selected
                        ? 'bg-[#3e2512] border-[#f2c86b]'
                        : 'bg-[#17110b] border-[#664825] hover:border-[#d69f48]'
                    }`}
                  >
                    <div className="space-y-1.5">
                      <div className="font-display text-sm font-bold text-[#f4d78e]">{p.title}</div>
                      <div className="text-[10px] uppercase tracking-wider text-[#bba581]">{p.subtitle}</div>
                      <div className="slavic-parchment px-2 py-1.5 rounded text-[11px] italic text-[#2d1a0d]">
                        <span className="font-bold not-italic">{p.heroSpeaker}:</span> «{p.heroQuote}»
                      </div>
                    </div>
                    <div className="text-[11px] font-semibold text-[#96deaa] pt-1 border-t border-[#3b2918]">
                      {p.mechanicSummary}
                    </div>
                  </button>
                );
              })}
            </div>
          </>
        )}

        {mode === 'ch12_ending' && (
          <>
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-[rgba(168,128,68,0.34)]">
              <div>
                <h2 className="font-display text-base sm:text-lg font-bold uppercase tracking-wider text-[#f3dca0]">
                  {endingDef.endingTitle}
                </h2>
                <p className="text-xs text-[#9be0aa] mt-0.5">
                  Марена повержена. Открыты режимы «Порубежье» (Endless) и «Новая Игра+ (1.4×)».
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="slavic-iron-rivet w-7 h-7 rounded-full text-xs font-bold text-[#dfc89e] cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="slavic-parchment p-3.5 rounded border border-[#5e3d1c] space-y-2 text-[#2d1a0d]">
              <p className="font-body text-sm leading-relaxed">{endingDef.endingNarrative}</p>
              <p className="font-display text-xs font-bold uppercase tracking-wider text-[#5b2816] pt-1 border-t border-[#8b6335]/40">
                {endingDef.endingEpitaph}
              </p>
            </div>

            <div className="slavic-inset p-3 rounded border border-[#7c5a2c] bg-[#16100a] space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-xs font-bold uppercase tracking-wider text-[#f2c86b]">
                  {SKAZ_O_VOEVODE.title}
                </span>
                <span className="text-[10.5px] text-[#9be0aa]">{SKAZ_O_VOEVODE.speaker}</span>
              </div>
              <p className="text-xs italic text-[#dfd0b2] leading-relaxed">«{SKAZ_O_VOEVODE.text}»</p>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                data-testid="ending-continue-btn"
                onClick={() => {
                  audioEngine.playMenuClick();
                  onClose();
                }}
                className="px-5 py-2 rounded border border-[#8b5a2b] bg-gradient-to-b from-[#6b2a20] via-[#4a1c15] to-[#2c100c] text-[#f4e5c7] font-body font-bold text-xs uppercase tracking-[0.14em] cursor-pointer"
              >
                В Летопись
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
});
