export function createShuffledOrder(
  count: number,
  rng: () => number = Math.random,
  avoidFirst?: number,
): number[] {
  if (count <= 0) return [];
  const order = new Array<number>(count);
  for (let i = 0; i < count; i++) {
    order[i] = i;
  }
  for (let i = count - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const tmp = order[i];
    order[i] = order[j];
    order[j] = tmp;
  }
  if (avoidFirst !== undefined && count > 1 && order[0] === avoidFirst) {
    const swapIdx = 1 + Math.floor(rng() * (count - 1));
    const tmp = order[0];
    order[0] = order[swapIdx];
    order[swapIdx] = tmp;
  }
  return order;
}

export function resolveInitialOrderPos(
  order: readonly number[],
  isAvailable: (trackIndex: number) => boolean,
): number {
  for (let pos = 0; pos < order.length; pos++) {
    if (isAvailable(order[pos])) return pos;
  }
  return 0;
}

export interface OrderStepResult {
  order: number[];
  orderPos: number;
  trackIndex: number;
}

export function stepShuffledOrder(
  order: readonly number[],
  currentPos: number,
  direction: 1 | -1,
  hasAnyAvailable: boolean,
  isAvailable: (trackIndex: number) => boolean,
  reshuffleOnWrap: boolean,
  rng: () => number = Math.random,
): OrderStepResult {
  const count = order.length;
  if (count <= 0) {
    return { order: [], orderPos: 0, trackIndex: 0 };
  }

  const safePos = ((currentPos % count) + count) % count;
  const currentTrack = order[safePos] ?? 0;

  // Check if stepping forward wraps around to start of shuffled queue
  if (direction === 1 && reshuffleOnWrap && count > 1) {
    let hasLaterAvailable = false;
    for (let pos = safePos + 1; pos < count; pos++) {
      if (!hasAnyAvailable || isAvailable(order[pos])) {
        hasLaterAvailable = true;
        break;
      }
    }
    if (!hasLaterAvailable) {
      const nextOrder = createShuffledOrder(count, rng, currentTrack);
      const nextPos = hasAnyAvailable ? resolveInitialOrderPos(nextOrder, isAvailable) : 0;
      return {
        order: nextOrder,
        orderPos: nextPos,
        trackIndex: nextOrder[nextPos] ?? 0,
      };
    }
  }

  const mutableOrder = order.slice();
  if (!hasAnyAvailable) {
    const nextPos = (safePos + direction + count) % count;
    return {
      order: mutableOrder,
      orderPos: nextPos,
      trackIndex: mutableOrder[nextPos] ?? 0,
    };
  }

  for (let step = 1; step <= count; step++) {
    const candidatePos = (safePos + step * direction + count * 2) % count;
    const trackIdx = mutableOrder[candidatePos];
    if (isAvailable(trackIdx)) {
      return {
        order: mutableOrder,
        orderPos: candidatePos,
        trackIndex: trackIdx,
      };
    }
  }

  return {
    order: mutableOrder,
    orderPos: safePos,
    trackIndex: currentTrack,
  };
}
