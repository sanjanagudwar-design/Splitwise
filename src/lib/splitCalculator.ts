import { type SplitItem } from '../api/mockData';

export interface SplitCalculationResult {
  splits: SplitItem[];
  isValid: boolean;
  remainingPaise: number; // 0 if valid, positive if under-allocated, negative if over-allocated
}

/**
 * Calculates expense splits with exact integer paise precision
 * and fair leftover paise distribution.
 */
export function calculateSplits(
  totalAmountPaise: number,
  memberIds: string[],
  splitType: 'equal' | 'exact' | 'percentage' | 'shares' | 'adjustment' | 'itemized',
  customValues: Record<string, number> = {} // exact amounts (in paise), percentages (0-100), share counts, or +/- adjustment in paise
): SplitCalculationResult {
  if (memberIds.length === 0 || !Number.isFinite(totalAmountPaise) || totalAmountPaise <= 0) {
    return { splits: [], isValid: false, remainingPaise: Number.isFinite(totalAmountPaise) ? totalAmountPaise : 0 };
  }

  const count = memberIds.length;

  // 1. EQUAL SPLIT
  if (splitType === 'equal') {
    const baseShare = Math.floor(totalAmountPaise / count);
    const remainder = totalAmountPaise % count;

    const splits: SplitItem[] = memberIds.map((userId, index) => ({
      userId,
      // Distribute the remainder paise sequentially one by one
      amountPaise: index < remainder ? baseShare + 1 : baseShare,
    }));

    return {
      splits,
      isValid: true,
      remainingPaise: 0,
    };
  }

  // 2. EXACT SPLIT (customValues contains amount in paise per user)
  if (splitType === 'exact') {
    let sumPaise = 0;
    const splits: SplitItem[] = memberIds.map((userId) => {
      const raw = customValues[userId] ?? 0;
      const amt = Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
      sumPaise += amt;
      return {
        userId,
        amountPaise: amt,
      };
    });

    const diff = totalAmountPaise - sumPaise;
    return {
      splits,
      isValid: diff === 0,
      remainingPaise: diff,
    };
  }

  // 3. PERCENTAGE SPLIT (customValues contains percentage per user)
  if (splitType === 'percentage') {
    let totalPct = 0;
    memberIds.forEach((id) => {
      const raw = customValues[id] ?? 0;
      totalPct += Number.isFinite(raw) ? Math.max(0, raw) : 0;
    });

    // Check if percentages add up to 100% (within 0.05 tolerance)
    const pctValid = Math.abs(totalPct - 100) < 0.05;

    let allocatedPaise = 0;
    const items = memberIds.map((userId) => {
      const raw = customValues[userId] ?? 0;
      const pct = Number.isFinite(raw) ? Math.max(0, raw) : 0;
      const amt = Math.floor((totalAmountPaise * pct) / 100);
      allocatedPaise += amt;
      return {
        userId,
        amountPaise: amt,
        percentage: pct,
      };
    });

    const remainder = totalAmountPaise - allocatedPaise;
    // Fairly distribute remainder paise to the top percentage holders
    const sortedIndices = [...items.keys()].sort(
      (a, b) => (items[b].percentage || 0) - (items[a].percentage || 0)
    );

    if (pctValid && remainder > 0 && sortedIndices.length > 0) {
      for (let i = 0; i < remainder; i++) {
        items[sortedIndices[i % sortedIndices.length]].amountPaise += 1;
      }
    }

    return {
      splits: items,
      isValid: pctValid,
      remainingPaise: pctValid ? 0 : Math.round(((100 - totalPct) / 100) * totalAmountPaise),
    };
  }

  // 4. SHARES SPLIT (customValues contains number of shares per user, e.g. 2, 1, 1)
  if (splitType === 'shares') {
    let totalShares = 0;
    memberIds.forEach((id) => {
      const raw = customValues[id] ?? 1;
      totalShares += Number.isFinite(raw) ? Math.max(0, raw) : 0;
    });

    if (totalShares <= 0) {
      return { splits: [], isValid: false, remainingPaise: totalAmountPaise };
    }

    let allocatedPaise = 0;
    const items = memberIds.map((userId) => {
      const raw = customValues[userId] ?? 1;
      const shares = Number.isFinite(raw) ? Math.max(0, raw) : 0;
      const amt = Math.floor((totalAmountPaise * shares) / totalShares);
      allocatedPaise += amt;
      return {
        userId,
        amountPaise: amt,
        shares,
      };
    });

    const remainder = totalAmountPaise - allocatedPaise;
    // Distribute remainder paise sequentially among participating (>0 share) members
    const activeIndices = [...items.keys()].filter((idx) => (items[idx].shares || 0) > 0);
    const targetIndices = activeIndices.length > 0 ? activeIndices : [...items.keys()];
    for (let i = 0; i < remainder; i++) {
      items[targetIndices[i % targetIndices.length]].amountPaise += 1;
    }

    return {
      splits: items,
      isValid: true,
      remainingPaise: 0,
    };
  }

  // 5. ADJUSTMENT SPLIT (equal base of (total - sumAdjustments) + individual extra adjustments in paise)
  if (splitType === 'adjustment') {
    let totalAdjustmentPaise = 0;
    const adjustments: Record<string, number> = {};
    memberIds.forEach((id) => {
      const raw = customValues[id] ?? 0;
      const adj = Number.isFinite(raw) ? Math.round(raw) : 0;
      adjustments[id] = adj;
      totalAdjustmentPaise += adj;
    });

    const poolPaise = totalAmountPaise - totalAdjustmentPaise;
    if (poolPaise < 0) {
      return {
        splits: memberIds.map((userId) => ({ userId, amountPaise: Math.max(0, adjustments[userId]) })),
        isValid: false,
        remainingPaise: poolPaise,
      };
    }

    const baseShare = Math.floor(poolPaise / count);
    const remainder = poolPaise % count;

    const items = memberIds.map((userId, index) => ({
      userId,
      amountPaise: baseShare + (index < remainder ? 1 : 0) + adjustments[userId],
    }));

    const hasNegativeMember = items.some((item) => item.amountPaise < 0);
    return {
      splits: items,
      isValid: !hasNegativeMember,
      remainingPaise: 0,
    };
  }

  // 6. ITEMIZED SPLIT (customValues contains pre-summed exact item+tax paise per user)
  if (splitType === 'itemized') {
    let sumPaise = 0;
    const splits: SplitItem[] = memberIds.map((userId) => {
      const raw = customValues[userId] ?? 0;
      const amt = Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
      sumPaise += amt;
      return { userId, amountPaise: amt };
    });
    const diff = totalAmountPaise - sumPaise;
    return {
      splits,
      isValid: diff === 0 && totalAmountPaise > 0,
      remainingPaise: diff,
    };
  }

  return { splits: [], isValid: false, remainingPaise: totalAmountPaise };
}
