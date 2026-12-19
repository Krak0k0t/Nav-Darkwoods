import React from 'react';
import { audioEngine } from '../game/audio';
import { getT } from '../game/i18n';
import { LanguageCode, WorldPromptData } from '../game/types';

interface WorldPromptProps {
  prompt: WorldPromptData | null;
  language: LanguageCode;
  onInteract: (targetId: string) => void;
}

/**
 * Floating world-space interaction prompt projected from 3D landmark coordinates.
 */
export const WorldPrompt: React.FC<WorldPromptProps> = ({ prompt, language, onInteract }) => {
  if (!prompt || !prompt.visible) return null;
  const t = getT(language);
  const label =
    prompt.actionKey === 'beacon'
      ? t.worldPrompts.beacon
      : prompt.actionKey === 'merchant'
        ? t.worldPrompts.merchant
        : t.worldPrompts.fountain;

  return (
    <button
      type="button"
      data-testid="world-space-prompt"
      tabIndex={-1}
      onClick={(e) => {
        e.currentTarget.blur();
        audioEngine.playWoodLatch();
        onInteract(prompt.id);
      }}
      style={{
        position: 'absolute',
        left: `${prompt.screenX}px`,
        top: `${prompt.screenY}px`,
        transform: 'translate(-50%, -100%)',
      }}
      className="z-20 pointer-events-auto slavic-oak px-2.5 py-1 text-[11px] font-semibold text-[#f2d085] hover:border-[#f2d085] transition-transform duration-100 cursor-pointer whitespace-nowrap drop-shadow-md hud-text-shadow"
    >
      {label}
    </button>
  );
};
