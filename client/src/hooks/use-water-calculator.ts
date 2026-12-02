import { useState, useCallback, useEffect } from 'react';
import { calculateWaterBill } from '@/lib/water-calculation';
import type { WaterData } from '@/types/invoice';

export function useWaterCalculator() {
  const [data, setData] = useState<WaterData>({
    quarterlyBill: 0,
    monthlyAllowance: 0,
    totalSqFt: 0,
    tenantSqFt: 0,
    billingPeriod: { startDate: null, endDate: null },
    isProratedEnabled: false,
    occupancyPeriod: { moveInDate: null, moveOutDate: null },
    landlordName: '',
    landlordAddress: '',
    landlordPhone: '',
    tenantName: '',
    propertyAddress: '',
  });

  // Load landlord settings from localStorage on mount
  useEffect(() => {
    try {
      const stored = localStorage.getItem('utilitypro-landlord-settings');
      if (stored) {
        const landlordSettings = JSON.parse(stored);
        setData(prev => ({
          ...prev,
          landlordName: landlordSettings.landlordName || '',
          landlordAddress: landlordSettings.landlordAddress || '',
          landlordPhone: landlordSettings.landlordPhone || '',
        }));
      }
    } catch (error) {
      console.error('Failed to load landlord settings:', error);
    }
  }, []);

  const updateField = useCallback(<Field extends keyof WaterData>(field: Field, value: WaterData[Field]) => {
    setData(prev => ({
      ...prev,
      [field]: value,
    }));
  }, []);

  return {
    data,
    calculation: calculateWaterBill(data),
    updateField,
  };
}
