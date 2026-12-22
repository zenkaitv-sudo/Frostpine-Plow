import {
  findShortestWorldRoute,
  getOpenWorldTown,
  OPEN_WORLD_TOWNS,
  WORLD_ROAD_LINKS,
} from './openWorld';
import {
  ActiveChore,
  BargainModalState,
  CargoKind,
  ChoreKind,
} from './types';

export interface VillagerChoreProfile {
  role: string;
  preferredKinds: ChoreKind[];
}

export function inferVillagerRole(name: string, activity: string): VillagerChoreProfile {
  const lower = name.toLowerCase();
  if (lower.includes('chef') || lower.includes('baker') || activity === 'cook') {
    return { role: 'Town Baker & Grocer', preferredKinds: ['groceries', 'parcel', 'snow_clear'] };
  }
  if (lower.includes('carpenter') || activity === 'build') {
    return { role: 'Carpenter & Timber Yard', preferredKinds: ['firewood', 'parcel', 'snow_clear'] };
  }
  if (lower.includes('angler') || activity === 'fish') {
    return { role: 'Harbor Angler', preferredKinds: ['groceries', 'passenger_ride', 'firewood'] };
  }
  if (lower.includes('mayor')) {
    return { role: 'Town Mayor', preferredKinds: ['snow_clear', 'parcel', 'passenger_ride'] };
  }
  return {
    role: activity === 'shovel' ? 'Street Caretaker' : 'Town Resident',
    preferredKinds: ['firewood', 'groceries', 'passenger_ride', 'snow_clear', 'parcel'],
  };
}

export function getMoodLabel(
  moodScore: number,
): 'Delighted' | 'Warm' | 'Fair' | 'Hesitant' | 'Impatient' {
  if (moodScore >= 82) return 'Delighted';
  if (moodScore >= 64) return 'Warm';
  if (moodScore >= 44) return 'Fair';
  if (moodScore >= 24) return 'Hesitant';
  return 'Impatient';
}

export function calculateSliderMoodPreview(
  basePay: number,
  askPay: number,
  currentMood: number,
  villagerTrust: number,
): { moodScore: number; moodLabel: 'Delighted' | 'Warm' | 'Fair' | 'Hesitant' | 'Impatient'; riskText: string } {
  const ratio = askPay / Math.max(1, basePay);
  const trustBonus = Math.min(10, Math.round(villagerTrust * 0.1));

  let delta = 0;
  if (ratio <= 0.95) {
    delta = 14;
  } else if (ratio <= 1.1) {
    delta = 4;
  } else if (ratio <= 1.24) {
    delta = -10;
  } else if (ratio <= 1.42) {
    delta = -28;
  } else {
    delta = -48;
  }

  const previewMood = Math.max(5, Math.min(100, currentMood + delta + trustBonus));
  const moodLabel = getMoodLabel(previewMood);
  const riskText =
    ratio <= 1.12
      ? 'Very likely to say yes!'
      : ratio <= 1.26
        ? 'Reasonable counter-offer.'
        : ratio <= 1.42
          ? 'Pushing your luck—might counter.'
          : 'Too pricey! Risk of walk-away.';
  return { moodScore: previewMood, moodLabel, riskText };
}

function pickPartnerTown(originTownId: number, seed: number): number {
  const neighbors = WORLD_ROAD_LINKS
    .filter((l) => l.fromTownId === originTownId || l.toTownId === originTownId)
    .map((l) => (l.fromTownId === originTownId ? l.toTownId : l.fromTownId));
  if (neighbors.length > 0 && seed % 3 !== 0) {
    return neighbors[seed % neighbors.length];
  }
  const pool = OPEN_WORLD_TOWNS.filter((t) => t.id !== originTownId);
  return pool[seed % pool.length].id;
}

export function createTownChoreBargain(
  townId: number,
  villagerId: string,
  villagerName: string,
  activity: string,
  villagerTrust: number,
  completedChoreCount: number,
  seedHint = 0,
): BargainModalState {
  const originTown = getOpenWorldTown(townId);
  const profile = inferVillagerRole(villagerName, activity);
  const seed = Math.abs(
    townId * 31 +
      completedChoreCount * 17 +
      seedHint * 13 +
      villagerName.charCodeAt(0),
  );
  const kind = profile.preferredKinds[seed % profile.preferredKinds.length];
  const partnerTownId = pickPartnerTown(townId, seed);
  const partnerTown = getOpenWorldTown(partnerTownId);

  const route = findShortestWorldRoute(townId, partnerTownId, false);
  const distFactor = Math.max(0, Math.round(route.totalDistanceM / 18));

  let title = '';
  let summary = '';
  let pickupTownId = townId;
  let deliveryTownId = townId;
  let cargoKind: CargoKind | null = null;
  let basePay = 55;
  let deliveryVillagerName = villagerName;

  if (kind === 'snow_clear') {
    title = `Clear ${originTown.name.split(' ')[0]} Streets`;
    summary = `${villagerName} wants 24 drifts cleared right around ${originTown.name}.`;
    basePay = 46 + Math.min(20, Math.round(villagerTrust * 0.15));
  } else if (kind === 'groceries') {
    pickupTownId = partnerTownId;
    deliveryTownId = townId;
    cargoKind = 'groceries';
    title = `Groceries from ${partnerTown.name.split(' ')[0]}`;
    summary = `Drive or walk to ${partnerTown.name} to pick up ${partnerTown.specialty.toLowerCase()}, then bring them back to ${villagerName}.`;
    basePay = 58 + distFactor;
  } else if (kind === 'firewood') {
    pickupTownId = partnerTownId;
    deliveryTownId = townId;
    cargoKind = 'firewood';
    title = `Firewood Haul (${partnerTown.name.split(' ')[0]})`;
    summary = `Collect seasoned stove firewood in ${partnerTown.name} (${route.totalDistanceM}m away) and stack it at ${originTown.name}.`;
    basePay = 64 + distFactor;
  } else if (kind === 'parcel') {
    pickupTownId = townId;
    deliveryTownId = partnerTownId;
    cargoKind = 'parcel';
    deliveryVillagerName = `${partnerTown.name.split(' ')[0]} Post`;
    title = `Parcel to ${partnerTown.name}`;
    summary = `Deliver ${villagerName}'s sealed town crate directly to ${partnerTown.name} (${route.totalDistanceM}m).`;
    basePay = 60 + distFactor;
  } else {
    pickupTownId = townId;
    deliveryTownId = partnerTownId;
    cargoKind = 'passenger';
    deliveryVillagerName = partnerTown.name;
    title = `Ride to ${partnerTown.name}`;
    summary = `${villagerName} needs a lift in Shuu's cab over to ${partnerTown.name}.`;
    basePay = 68 + distFactor;
  }

  const startMood = Math.min(92, 72 + Math.round(villagerTrust * 0.2));
  const minAskPay = Math.max(25, Math.round(basePay * 0.85));
  const maxAskPay = Math.round(basePay * 1.65);

  return {
    active: true,
    townId,
    villagerId,
    villagerName,
    villagerRole: profile.role,
    kind,
    title,
    summary,
    pickupTownId,
    pickupTownName: getOpenWorldTown(pickupTownId).name,
    deliveryTownId,
    deliveryTownName: getOpenWorldTown(deliveryTownId).name,
    deliveryVillagerName,
    cargoKind,
    basePay,
    minAskPay,
    maxAskPay,
    sliderPay: basePay,
    moodScore: startMood,
    moodLabel: getMoodLabel(startMood),
    attempts: 0,
    maxAttempts: 3,
    status: 'negotiating',
    dialogLine: `"Hey Shuu! I'm offering ${basePay} Coins for this job. What do you say?"`,
  };
}

export interface BargainSubmitOutcome {
  bargain: BargainModalState;
  acceptedChore: ActiveChore | null;
  trustDelta: number;
}

export function submitBargainOffer(
  current: BargainModalState,
  askPay: number,
  villagerTrust: number,
): BargainSubmitOutcome {
  if (current.status !== 'negotiating') {
    return { bargain: current, acceptedChore: null, trustDelta: 0 };
  }

  const clampedAsk = Math.max(current.minAskPay, Math.min(current.maxAskPay, Math.round(askPay)));
  const ratio = clampedAsk / Math.max(1, current.basePay);
  const attempts = current.attempts + 1;

  // Higher villager trust widens acceptable markup slightly
  const fairLimit = 1.15 + Math.min(0.12, villagerTrust * 0.0012);
  const stretchLimit = 1.28 + Math.min(0.1, villagerTrust * 0.001);

  const accepted =
    ratio <= fairLimit ||
    (ratio <= stretchLimit && current.moodScore >= 52 && attempts <= 2);

  if (accepted) {
    const pickupTown = getOpenWorldTown(current.pickupTownId);
    const deliveryTown = getOpenWorldTown(current.deliveryTownId);
    const originTown = getOpenWorldTown(current.townId);

    const stage: ActiveChore['stage'] =
      current.kind === 'snow_clear'
        ? 'clear_snow'
        : current.pickupTownId !== current.townId
          ? 'to_pickup'
          : 'to_deliver';

    const chore: ActiveChore = {
      id: `chore-${current.townId}-${current.villagerId}-${Date.now()}`,
      kind: current.kind,
      title: current.title,
      description: current.summary,
      villagerId: current.villagerId,
      villagerName: current.villagerName,
      originTownId: current.townId,
      originTownName: originTown.name,
      pickupTownId: current.pickupTownId,
      pickupTownName: pickupTown.name,
      deliveryTownId: current.deliveryTownId,
      deliveryTownName: deliveryTown.name,
      deliveryVillagerName: current.deliveryVillagerName,
      pickupX: pickupTown.worldX + 2,
      pickupZ: pickupTown.worldZ + 6,
      deliveryX: deliveryTown.worldX - 3,
      deliveryZ: deliveryTown.worldZ + 8,
      agreedPay: clampedAsk,
      cargoKind: current.cargoKind,
      stage,
      snowClearRequired: current.kind === 'snow_clear' ? 24 : 0,
      snowClearedDone: 0,
    };

    const nextMood = Math.min(100, current.moodScore + (ratio <= 1.02 ? 12 : 4));
    return {
      bargain: {
        ...current,
        attempts,
        sliderPay: clampedAsk,
        moodScore: nextMood,
        moodLabel: getMoodLabel(nextMood),
        status: 'accepted',
        dialogLine:
          ratio <= 1.0
            ? `"Deal, Shuu! ${clampedAsk} Coins is super fair—thank you!"`
            : `"Alright, ${clampedAsk} Coins works for me. Safe roads out there!"`,
      },
      acceptedChore: chore,
      trustDelta: ratio <= 1.05 ? 4 : 2,
    };
  }

  // Rejected — reduce mood and offer a counter-price or walk away
  const moodDrop = ratio > 1.45 ? 36 : ratio > 1.3 ? 24 : 15;
  const nextMood = Math.max(0, current.moodScore - moodDrop);
  const walkedAway = nextMood <= 14 || attempts >= current.maxAttempts;

  if (walkedAway) {
    return {
      bargain: {
        ...current,
        attempts,
        sliderPay: clampedAsk,
        moodScore: nextMood,
        moodLabel: getMoodLabel(nextMood),
        status: 'walked_away',
        dialogLine: `"Sorry Shuu, ${clampedAsk} Coins is way over my budget. Ask me again later."`,
      },
      acceptedChore: null,
      trustDelta: -3,
    };
  }

  const counterOffer = Math.round(current.basePay * (1.06 + Math.min(0.08, villagerTrust * 0.0008)));
  return {
    bargain: {
      ...current,
      attempts,
      sliderPay: counterOffer,
      moodScore: nextMood,
      moodLabel: getMoodLabel(nextMood),
      status: 'negotiating',
      dialogLine: `"Whoa, ${clampedAsk} is steep! How about ${counterOffer} Coins instead?"`,
    },
    acceptedChore: null,
    trustDelta: 0,
  };
}
