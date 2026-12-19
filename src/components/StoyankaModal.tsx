import React, { useEffect, useMemo, useState } from 'react';
import { audioEngine } from '../game/audio';
import {
  DRUZHINA_RECRUITS_10,
  DruzhinaTier,
  GEAR_CATALOG_30,
  GearSlot,
  META,
  VELES_SHOP_LINES,
} from '../game/campaignData';
import {
  buyVelesGear,
  CampaignMetaState,
  equipHeroGear,
  HERO_KEYS,
  HeroKey,
  promoteDruzhinaRecruit,
  saveCampaignMeta,
  STOYANKA_BUILDINGS,
  unlockHeroTalent,
  upgradeStoyankaBuilding,
} from '../game/meta';

interface StoyankaModalProps {
  meta: CampaignMetaState;
  onUpdateMeta: (next: CampaignMetaState) => void;
  onClose: () => void;
}

type StoyankaTab = 'buildings' | 'heroes' | 'druzhina' | 'veles';

const HERO_DISPLAY: Record<HeroKey, { name: string; title: string }> = {
  Svyatoslav: { name: 'Святослав', title: 'Воевода · Громовержец' },
  Lada: { name: 'Лада', title: 'Ведунья · Хранительница Веры' },
  Vereteynik: { name: 'Веретейник', title: 'Чародей Счёта и Огня' },
  Dobrynya: { name: 'Добрыня', title: 'Воин Набега и Тени' },
  Malusha: { name: 'Малуша', title: 'Зодчая Посада и Укреплений' },
};

const SLOT_LABELS: Record<GearSlot, string> = {
  weapon: 'Оружие',
  armor: 'Доспех',
  talisman: 'Оберег',
  relic: 'Реликвия',
};

const TIER_LABELS: Record<DruzhinaTier, string> = {
  opolchenets: 'Ополченец',
  vityaz: 'Витязь',
  boyarin: 'Боярин',
};

const RARITY_COLOR: Record<string, string> = {
  common: 'text-[#d4c4a4] border-[#6a5233]',
  rare: 'text-[#89d4f2] border-[#3d7c99]',
  relic: 'text-[#f2c86b] border-[#b88635]',
};

const STOYANKA_TABS: ReadonlyArray<{ id: StoyankaTab; label: string }> = [
  { id: 'buildings', label: 'Строения (6)' },
  { id: 'heroes', label: 'Герои (5)' },
  { id: 'druzhina', label: 'Дружина (10)' },
  { id: 'veles', label: 'Торг Велеса' },
];

const BUILDING_LEVEL_PIPS = [1, 2, 3] as const;
const GEAR_SLOTS: readonly GearSlot[] = ['weapon', 'armor', 'talisman', 'relic'];

const GEAR_BY_ID = new Map(GEAR_CATALOG_30.map((g) => [g.id, g]));
const GEAR_BY_SLOT: Record<GearSlot, typeof GEAR_CATALOG_30> = {
  weapon: GEAR_CATALOG_30.filter((g) => g.slot === 'weapon'),
  armor: GEAR_CATALOG_30.filter((g) => g.slot === 'armor'),
  talisman: GEAR_CATALOG_30.filter((g) => g.slot === 'talisman'),
  relic: GEAR_CATALOG_30.filter((g) => g.slot === 'relic'),
};

export const StoyankaModal: React.FC<StoyankaModalProps> = React.memo(({ meta, onUpdateMeta, onClose }) => {
  const [tab, setTab] = useState<StoyankaTab>('buildings');
  const [selectedHero, setSelectedHero] = useState<HeroKey>('Svyatoslav');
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

  const showNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice((prev) => (prev === msg ? null : prev)), 2200);
  };

  const velesQuote = VELES_SHOP_LINES[meta.velesRotationIndex % VELES_SHOP_LINES.length];
  const heroProgress = meta.heroes[selectedHero];
  const nextTalentCost = 45 + heroProgress.talentsUnlocked * 15;
  const ownedGearSet = useMemo(() => new Set(meta.ownedGearIds), [meta.ownedGearIds]);
  const druzhinaById = useMemo(
    () => new Map(meta.druzhinaRoster.map((r) => [r.id, r])),
    [meta.druzhinaRoster],
  );

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-2.5 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label="Стоянка Дружины"
      onClick={onClose}
    >
      <div
        data-testid="stoyanka-modal"
        onClick={(e) => e.stopPropagation()}
        className="slavic-wooden-board w-full max-w-[740px] max-h-[90vh] rounded border border-[#75532d] shadow-[0_18px_48px_rgba(0,0,0,0.92)] p-3 sm:p-4 flex flex-col gap-2.5 overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2 pb-2 border-b border-[rgba(168,128,68,0.34)] shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="text-[#f0c665] text-base leading-none" aria-hidden="true">❖</span>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-sm sm:text-base tracking-wider uppercase text-[#f3e1bd] truncate">
                Стоянка Дружины
              </h2>
              <p className="text-[10.5px] text-[#baa684] truncate">
                Лагерь между главами · Пройдено глав: {meta.completedChapters.length}/16
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              data-testid="stoyanka-gold"
              className="slavic-inset px-2.5 py-1 flex items-center gap-1.5 text-xs font-mono-num font-bold text-[#f2c86b]"
            >
              <span>Казна:</span>
              <span>{meta.campaignGold}</span>
            </div>

            <button
              type="button"
              data-testid="stoyanka-ironman-toggle"
              aria-pressed={meta.ironmanMode}
              onClick={() => {
                audioEngine.playMechClick();
                onUpdateMeta(saveCampaignMeta({ ...meta, ironmanMode: !meta.ironmanMode }));
              }}
              className={`px-2 py-1 rounded text-[10px] font-bold uppercase tracking-wider border cursor-pointer whitespace-nowrap ${
                meta.ironmanMode
                  ? 'bg-[#631e19] text-[#ffd4c4] border-[#d9614a]'
                  : 'bg-[#1c150f] text-[#b4a081] border-[#4e3821] hover:text-[#ebd8b5]'
              }`}
              title="В режиме Железной Воли павшие рекруты дружины не возвращаются"
            >
              Железная Воля: {meta.ironmanMode ? 'ВКЛ' : 'ВЫКЛ'}
            </button>

            <button
              type="button"
              data-testid="stoyanka-close-btn"
              aria-label="Закрыть Стоянку"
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

        {/* 4 Tabs */}
        <div className="grid grid-cols-4 gap-1.5 shrink-0">
          {STOYANKA_TABS.map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                data-testid={`stoyanka-tab-${item.id}`}
                onClick={() => {
                  audioEngine.playParchmentRustle();
                  setTab(item.id);
                }}
                className={`py-1.5 px-2 rounded text-[11px] font-semibold uppercase tracking-wider border cursor-pointer truncate transition-colors ${
                  active
                    ? 'bg-[#563519] text-[#f5d88f] border-[#c89646]'
                    : 'bg-[#19120c]/85 text-[#baa484] border-[#4d3721] hover:text-[#ebd8b5]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>

        {notice && (
          <div className="px-2.5 py-1 rounded bg-[#3b1c15] border border-[#b56145] text-[11px] text-[#ffd8c4] text-center shrink-0">
            {notice}
          </div>
        )}

        {/* Tab Body */}
        <div className="flex-1 min-h-0 overflow-y-auto pr-0.5 space-y-2">
          {tab === 'buildings' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {STOYANKA_BUILDINGS.map((b) => {
                const lvl = meta.stoyankaLevels[b.id] ?? 0;
                const maxed = lvl >= 3;
                const cost = maxed ? 0 : (b.costs[lvl as 0 | 1 | 2] ?? 0);
                const canAfford = !maxed && meta.campaignGold >= cost;
                return (
                  <div
                    key={b.id}
                    data-testid={`stoyanka-building-${b.id}`}
                    className="slavic-inset p-2.5 flex flex-col justify-between gap-2 bg-[#16100a]/90 border border-[#4f3820]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-display text-sm font-bold text-[#f2d492] truncate">{b.name}</div>
                        <div className="text-[11px] text-[#c7b698] leading-snug mt-0.5">{b.effect}</div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0 pt-0.5" aria-label={`Уровень ${lvl} из 3`}>
                        {BUILDING_LEVEL_PIPS.map((pip) => (
                          <span
                            key={pip}
                            className={`w-2.5 h-2.5 rounded-full border ${
                              lvl >= pip
                                ? 'bg-[#e8b954] border-[#fff0b8]'
                                : 'bg-[#221911] border-[#5b4428]'
                            }`}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#3b2918]">
                      <span className="font-mono-num text-[11px] text-[#a79579]">
                        Ур. {lvl} / 3
                      </span>
                      <button
                        type="button"
                        data-testid={`stoyanka-upgrade-${b.id}`}
                        disabled={maxed || !canAfford}
                        onClick={() => {
                          const res = upgradeStoyankaBuilding(meta, b.id);
                          if (res.ok) {
                            audioEngine.playWoodLatch();
                            onUpdateMeta(res.meta);
                          } else {
                            audioEngine.playMechClick();
                            showNotice(res.reason ?? 'Невозможно улучшить');
                          }
                        }}
                        className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider border whitespace-nowrap ${
                          maxed
                            ? 'bg-[#1c2b1d] text-[#8fd998] border-[#3d7042] cursor-default'
                            : canAfford
                              ? 'bg-[#5c3618] text-[#f7dca1] border-[#c89646] hover:brightness-110 cursor-pointer'
                              : 'bg-[#1a130d] text-[#7c6d56] border-[#3c2d1d] cursor-not-allowed'
                        }`}
                      >
                        {maxed ? 'Максимум' : `Улучшить · ${cost} З`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'heroes' && (
            <div className="space-y-2.5">
              {/* Hero Selector Strip */}
              <div className="grid grid-cols-5 gap-1.5">
                {HERO_KEYS.map((hk) => {
                  const active = selectedHero === hk;
                  const hp = meta.heroes[hk];
                  return (
                    <button
                      key={hk}
                      type="button"
                      data-testid={`stoyanka-hero-${hk}`}
                      onClick={() => {
                        audioEngine.playMechClick();
                        setSelectedHero(hk);
                      }}
                      className={`p-1.5 rounded border text-center cursor-pointer transition-colors ${
                        active
                          ? 'bg-[#543217] text-[#f5d88f] border-[#cf9b48]'
                          : 'bg-[#1a130d] text-[#c2b090] border-[#4a341e] hover:border-[#8e6738]'
                      }`}
                    >
                      <div className="text-[11px] font-bold truncate">{HERO_DISPLAY[hk].name}</div>
                      <div className="font-mono-num text-[9.5px] text-[#bfa982]">
                        Ур.{hp.level} · {hp.talentsUnlocked}/{META.talentNodes}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Active Hero Sheet */}
              <div className="slavic-inset p-3 bg-[#150f09]/90 border border-[#4f3820] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-[#3a2817]">
                  <div>
                    <h3 className="font-display text-base font-bold text-[#f3d896]">
                      {HERO_DISPLAY[selectedHero].name}
                    </h3>
                    <p className="text-[11px] text-[#b8a280]">{HERO_DISPLAY[selectedHero].title}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono-num text-xs text-[#dfd0b2]">
                      Таланты: {heroProgress.talentsUnlocked}/{META.talentNodes}
                    </span>
                    <button
                      type="button"
                      data-testid="stoyanka-unlock-talent-btn"
                      disabled={heroProgress.talentsUnlocked >= META.talentNodes || meta.campaignGold < nextTalentCost}
                      onClick={() => {
                        const res = unlockHeroTalent(meta, selectedHero);
                        if (res.ok) {
                          audioEngine.playWoodLatch();
                          onUpdateMeta(res.meta);
                        } else {
                          showNotice(res.reason ?? 'Недостаточно золота');
                        }
                      }}
                      className={`px-2.5 py-1 rounded text-[11px] font-bold uppercase tracking-wider border whitespace-nowrap ${
                        heroProgress.talentsUnlocked >= META.talentNodes
                          ? 'bg-[#1b2e1e] text-[#8fe29b] border-[#3d7a47]'
                          : meta.campaignGold >= nextTalentCost
                            ? 'bg-[#5c3618] text-[#f7dca1] border-[#c89646] hover:brightness-110 cursor-pointer'
                            : 'bg-[#1a130d] text-[#7d6e58] border-[#3b2c1c] cursor-not-allowed'
                      }`}
                    >
                      {heroProgress.talentsUnlocked >= META.talentNodes
                        ? 'Все таланты открыты'
                        : `Открыть узел · ${nextTalentCost} З`}
                    </button>
                  </div>
                </div>

                {/* 4 Gear Slots */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {GEAR_SLOTS.map((slot) => {
                    const equippedId = heroProgress.equipped[slot];
                    const equippedItem = equippedId ? GEAR_BY_ID.get(equippedId) : undefined;
                    const availableForSlot = GEAR_BY_SLOT[slot].filter((g) => ownedGearSet.has(g.id));
                    return (
                      <div key={slot} className="p-2 rounded bg-[#1d150e] border border-[#44311c] space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] uppercase tracking-wider font-bold text-[#a79271]">
                            {SLOT_LABELS[slot]}
                          </span>
                          <span className="text-[11px] font-semibold text-[#f1d18c] truncate">
                            {equippedItem ? equippedItem.name : 'Пусто'}
                          </span>
                        </div>
                        {equippedItem && (
                          <div className="font-mono-num text-[10px] text-[#95d6a4]">
                            {equippedItem.attackBonus > 0 ? `+${equippedItem.attackBonus} УРН ` : ''}
                            {equippedItem.armorBonus > 0 ? `+${equippedItem.armorBonus} БРН ` : ''}
                            {equippedItem.hpBonus > 0 ? `+${equippedItem.hpBonus} HP ` : ''}
                            {equippedItem.faithRateBonus > 0 ? `+${Math.round(equippedItem.faithRateBonus * 100)}% Вера` : ''}
                          </div>
                        )}
                        {availableForSlot.length > 0 ? (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {availableForSlot.map((item) => {
                              const isEquipped = equippedId === item.id;
                              return (
                                <button
                                  key={item.id}
                                  type="button"
                                  onClick={() => {
                                    const res = equipHeroGear(meta, selectedHero, item.id);
                                    if (res.ok) {
                                      audioEngine.playMechClick();
                                      onUpdateMeta(res.meta);
                                    }
                                  }}
                                  className={`px-1.5 py-0.5 rounded text-[10px] border cursor-pointer ${
                                    isEquipped
                                      ? 'bg-[#4f3218] text-[#ffdf85] border-[#d69f48]'
                                      : 'bg-[#140e09] text-[#ccb894] border-[#46331e] hover:border-[#8e6738]'
                                  }`}
                                >
                                  {item.name}
                                </button>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-[10px] text-[#7c6e59]">Нет купленных предметов для слота</div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {tab === 'druzhina' && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {DRUZHINA_RECRUITS_10.map((def) => {
                const state = druzhinaById.get(def.id) ?? {
                  id: def.id,
                  tier: 'opolchenets' as DruzhinaTier,
                  alive: true,
                  chaptersSurvived: 0,
                };
                const promoCost = state.tier === 'opolchenets' ? 90 : 180;
                const canPromote = state.alive && state.tier !== 'boyarin' && meta.campaignGold >= promoCost;
                return (
                  <div
                    key={def.id}
                    data-testid={`stoyanka-recruit-${def.id}`}
                    className={`slavic-inset p-2.5 flex flex-col justify-between gap-1.5 border ${
                      state.alive ? 'bg-[#16100a]/90 border-[#4e3820]' : 'bg-[#1a1010]/75 border-[#5a2924] opacity-65'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-display text-xs sm:text-sm font-bold text-[#f2d492] truncate">
                          {def.name}
                        </div>
                        <p className="text-[10.5px] text-[#baa684] leading-snug mt-0.5">{def.lore}</p>
                      </div>
                      <span className="px-1.5 py-0.5 rounded bg-[#23190f] border border-[#614728] text-[9.5px] font-bold uppercase text-[#e6c278] shrink-0">
                        {TIER_LABELS[state.tier]}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1 border-t border-[#3b2918]">
                      <span className="font-mono-num text-[10px] text-[#a59377]">
                        Глав пережито: {state.chaptersSurvived}
                      </span>
                      <button
                        type="button"
                        disabled={!canPromote}
                        onClick={() => {
                          const res = promoteDruzhinaRecruit(meta, def.id);
                          if (res.ok) {
                            audioEngine.playWoodLatch();
                            onUpdateMeta(res.meta);
                          } else {
                            showNotice(res.reason ?? 'Невозможно повысить');
                          }
                        }}
                        className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase border whitespace-nowrap ${
                          !state.alive
                            ? 'bg-[#2a1312] text-[#e08b80] border-[#6b2e28]'
                            : state.tier === 'boyarin'
                              ? 'bg-[#1b2d1d] text-[#92de9e] border-[#3d7243]'
                              : canPromote
                                ? 'bg-[#5c3618] text-[#f7dca1] border-[#c89646] hover:brightness-110 cursor-pointer'
                                : 'bg-[#1a130d] text-[#7c6d56] border-[#3c2d1d] cursor-not-allowed'
                        }`}
                      >
                        {!state.alive
                          ? 'Пал'
                          : state.tier === 'boyarin'
                            ? 'Боярский чин'
                            : `Повысить · ${promoCost} З`}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {tab === 'veles' && (
            <div className="space-y-2.5">
              <div className="slavic-parchment px-3 py-2 rounded border border-[#5d3d1c] text-xs italic text-[#2f1c0e]">
                <span className="font-bold not-italic text-[#572714]">Велес: </span>«{velesQuote}»
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {GEAR_CATALOG_30.map((item) => {
                  const owned = ownedGearSet.has(item.id);
                  const canBuy = !owned && meta.campaignGold >= item.costGold;
                  return (
                    <div
                      key={item.id}
                      data-testid={`stoyanka-gear-${item.id}`}
                      className={`slavic-inset p-2 rounded border flex items-center justify-between gap-2 bg-[#16100a]/90 ${
                        RARITY_COLOR[item.rarity] ?? 'border-[#4f3820]'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{item.name}</div>
                        <div className="text-[10px] text-[#baa684] truncate">
                          {SLOT_LABELS[item.slot]} · {item.source}
                        </div>
                        <div className="font-mono-num text-[9.5px] text-[#9be0aa] mt-0.5">
                          {item.attackBonus > 0 ? `+${item.attackBonus}УРН ` : ''}
                          {item.armorBonus > 0 ? `+${item.armorBonus}БРН ` : ''}
                          {item.hpBonus > 0 ? `+${item.hpBonus}HP ` : ''}
                          {item.faithRateBonus > 0 ? `+${Math.round(item.faithRateBonus * 100)}%Вера` : ''}
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={owned || !canBuy}
                        onClick={() => {
                          const res = buyVelesGear(meta, item.id);
                          if (res.ok) {
                            audioEngine.playWoodLatch();
                            onUpdateMeta(res.meta);
                          } else {
                            showNotice(res.reason ?? 'Недостаточно золота');
                          }
                        }}
                        className={`px-2 py-1 rounded text-[10px] font-bold uppercase border shrink-0 whitespace-nowrap ${
                          owned
                            ? 'bg-[#1c2b1e] text-[#8be098] border-[#3c7344]'
                            : canBuy
                              ? 'bg-[#5c3618] text-[#f7dca1] border-[#c89646] hover:brightness-110 cursor-pointer'
                              : 'bg-[#1a130d] text-[#7c6d56] border-[#3c2d1d] cursor-not-allowed'
                        }`}
                      >
                        {owned ? 'Куплено' : `${item.costGold} З`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
