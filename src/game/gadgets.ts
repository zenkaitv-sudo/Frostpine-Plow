import { GadgetId } from './types';

export interface GadgetSpec {
  id: GadgetId;
  name: string;
  description: string;
  cost: number;
  durationSec: number;
  cooldownSec: number;
  accentHex: string;
}

export const GADGET_SPECS: GadgetSpec[] = [
  {
    id: 'salt',
    name: 'Hazard Melter',
    description: 'Neutralizes ice, mud & oil patches under your tires and widens your wake for 6s.',
    cost: 0,
    durationSec: 6.0,
    cooldownSec: 10.0,
    accentHex: '#fb923c',
  },
  {
    id: 'magnet',
    name: 'Turbo Magnet',
    description: 'Pulls nearby coins, cocoa mugs, and extra drifts straight into your plow blade for 6s.',
    cost: 150,
    durationSec: 6.0,
    cooldownSec: 10.0,
    accentHex: '#38bdf8',
  },
  {
    id: 'blower',
    name: 'Snowblower Cannon',
    description: 'Blasts a long-range stream ahead of your truck that clears drifts in a 7.5m cone for 5s.',
    cost: 280,
    durationSec: 5.0,
    cooldownSec: 10.0,
    accentHex: '#a78bfa',
  },
];

export function getGadgetSpec(id: GadgetId): GadgetSpec {
  return GADGET_SPECS.find((g) => g.id === id) ?? GADGET_SPECS[0];
}

export function canUnlockOrEquipGadget(
  coins: number,
  gadgetId: GadgetId,
  unlockedGadgets: GadgetId[],
): { unlocked: boolean; affordable: boolean; cost: number } {
  const spec = getGadgetSpec(gadgetId);
  const unlocked = unlockedGadgets.includes(gadgetId);
  return {
    unlocked,
    affordable: unlocked || coins >= spec.cost,
    cost: spec.cost,
  };
}

export function purchaseOrEquipGadget(
  coins: number,
  unlockedGadgets: GadgetId[],
  equippedGadget: GadgetId,
  targetId: GadgetId,
): {
  success: boolean;
  coins: number;
  unlockedGadgets: GadgetId[];
  equippedGadget: GadgetId;
} {
  if (unlockedGadgets.includes(targetId)) {
    return {
      success: true,
      coins,
      unlockedGadgets,
      equippedGadget: targetId,
    };
  }
  const spec = getGadgetSpec(targetId);
  if (coins < spec.cost) {
    return {
      success: false,
      coins,
      unlockedGadgets,
      equippedGadget,
    };
  }
  return {
    success: true,
    coins: coins - spec.cost,
    unlockedGadgets: [...unlockedGadgets, targetId],
    equippedGadget: targetId,
  };
}
