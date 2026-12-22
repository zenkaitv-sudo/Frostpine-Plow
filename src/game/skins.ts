import { SkinId } from './types';

export interface CarSkinSpec {
  id: SkinId;
  name: string;
  tagline: string;
  cost: number;
  cabHex: number;
  hopperHex: number;
  bladeHex: number;
  trimHex: number;
  beaconHex: number;
}

export const CAR_SKINS: CarSkinSpec[] = [
  {
    id: 'crimson',
    name: 'Crimson Ranger',
    tagline: 'Classic Frostpine cherry cab & amber steel blade',
    cost: 0,
    cabHex: 0xd94436,
    hopperHex: 0xe6dac3,
    bladeHex: 0xf4a62a,
    trimHex: 0xe8b948,
    beaconHex: 0xffa726,
  },
  {
    id: 'glacier',
    name: 'Glacier Mint',
    tagline: 'Crisp alpine teal with frosted ice-blue plow',
    cost: 80,
    cabHex: 0x2c9c92,
    hopperHex: 0xedf6f9,
    bladeHex: 0x5cc6e8,
    trimHex: 0xb6e8f8,
    beaconHex: 0x5eead4,
  },
  {
    id: 'gold',
    name: 'Timber Gold',
    tagline: 'Marigold cab with dark walnut salt hopper',
    cost: 140,
    cabHex: 0xe8a427,
    hopperHex: 0x5e4332,
    bladeHex: 0x2f3b48,
    trimHex: 0xf7cf6b,
    beaconHex: 0xffd166,
  },
  {
    id: 'aurora',
    name: 'Midnight Aurora',
    tagline: 'Deep twilight indigo with glowing mint trim',
    cost: 220,
    cabHex: 0x353c6e,
    hopperHex: 0xc8d4e6,
    bladeHex: 0x36c7a3,
    trimHex: 0x8ef5dc,
    beaconHex: 0x5eead4,
  },
  {
    id: 'peppermint',
    name: 'Peppermint Express',
    tagline: 'Snow-white cab with festive cranberry & gold accents',
    cost: 320,
    cabHex: 0xf4f7fa,
    hopperHex: 0xb8353b,
    bladeHex: 0xe85a4f,
    trimHex: 0xffd166,
    beaconHex: 0xff6b6b,
  },
  {
    id: 'cobalt',
    name: 'Summit Cobalt',
    tagline: 'Pro mountain-rescue blue & brushed titanium blade',
    cost: 450,
    cabHex: 0x2563eb,
    hopperHex: 0xdbe5f1,
    bladeHex: 0xf59e0b,
    trimHex: 0xfde68a,
    beaconHex: 0x60a5fa,
  },
];

export function getSkinSpec(id: SkinId): CarSkinSpec {
  return CAR_SKINS.find((s) => s.id === id) ?? CAR_SKINS[0];
}

export function canUnlockOrEquipSkin(
  coins: number,
  skinId: SkinId,
  unlockedSkins: SkinId[],
): { unlocked: boolean; affordable: boolean; cost: number } {
  const spec = getSkinSpec(skinId);
  const unlocked = unlockedSkins.includes(skinId);
  return {
    unlocked,
    affordable: unlocked || coins >= spec.cost,
    cost: spec.cost,
  };
}

export function purchaseOrEquipSkin(
  coins: number,
  unlockedSkins: SkinId[],
  equippedSkin: SkinId,
  skinId: SkinId,
): {
  success: boolean;
  coins: number;
  unlockedSkins: SkinId[];
  equippedSkin: SkinId;
} {
  if (unlockedSkins.includes(skinId)) {
    return { success: true, coins, unlockedSkins, equippedSkin: skinId };
  }
  const spec = getSkinSpec(skinId);
  if (coins < spec.cost) {
    return { success: false, coins, unlockedSkins, equippedSkin };
  }
  return {
    success: true,
    coins: coins - spec.cost,
    unlockedSkins: [...unlockedSkins, skinId],
    equippedSkin: skinId,
  };
}
