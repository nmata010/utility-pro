import { differenceInCalendarDays } from 'date-fns';
import type { WaterData, WaterCalculation } from '@/types/invoice';

function calculateProration(data: WaterData): Pick<WaterCalculation, 'proration' | 'prorationError'> {
  if (!data.isProratedEnabled) {
    return { proration: null, prorationError: null };
  }

  const { startDate, endDate } = data.billingPeriod;
  const { moveInDate, moveOutDate } = data.occupancyPeriod;
  if (!startDate || !endDate || differenceInCalendarDays(endDate, startDate) < 0) {
    return { proration: null, prorationError: 'Select a valid billing period.' };
  }
  if (!moveInDate && !moveOutDate) {
    return { proration: null, prorationError: 'Enter a move-in or move-out date.' };
  }
  if (moveInDate && moveOutDate && differenceInCalendarDays(moveOutDate, moveInDate) < 0) {
    return { proration: null, prorationError: 'Move-out date must be on or after the move-in date.' };
  }

  const occupiedStart = moveInDate && moveInDate > startDate ? moveInDate : startDate;
  const occupiedEnd = moveOutDate && moveOutDate < endDate ? moveOutDate : endDate;
  const totalBillingDays = differenceInCalendarDays(endDate, startDate) + 1;
  const occupancyDays = Math.max(0, differenceInCalendarDays(occupiedEnd, occupiedStart) + 1);

  return {
    proration: { totalBillingDays, occupancyDays, factor: occupancyDays / totalBillingDays },
    prorationError: null,
  };
}

export function calculateWaterBill(data: WaterData): WaterCalculation {
  const { quarterlyBill, monthlyAllowance, totalSqFt, tenantSqFt } = data;
  const { proration, prorationError } = calculateProration(data);

  if (quarterlyBill <= 0 || monthlyAllowance <= 0 || totalSqFt <= 0 || tenantSqFt <= 0) {
    return {
      quarterlyAllowance: 0,
      totalOverage: 0,
      sharePercentage: 0,
      tenantShare: 0,
      tenantOwes: prorationError ? null : 0,
      proration,
      prorationError,
      isValid: false,
    };
  }

  const quarterlyAllowance = monthlyAllowance * 3;
  const totalOverage = Math.max(0, quarterlyBill - quarterlyAllowance);
  const sharePercentage = (tenantSqFt / totalSqFt) * 100;
  const tenantShare = totalOverage * (tenantSqFt / totalSqFt);

  return {
    quarterlyAllowance,
    totalOverage,
    sharePercentage,
    tenantShare,
    tenantOwes: prorationError ? null : tenantShare * (proration?.factor ?? 1),
    proration,
    prorationError,
    isValid: true,
  };
}
