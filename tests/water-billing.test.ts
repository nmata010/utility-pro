import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseISO } from 'date-fns';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { WaterForm } from '../client/src/components/water-form';
import { WaterInvoice } from '../client/src/components/water-invoice';
import { calculateWaterBill } from '../client/src/lib/water-calculation';
import type { WaterData } from '../client/src/types/invoice';

const waterBill: WaterData = {
  quarterlyBill: 450,
  monthlyAllowance: 100,
  totalSqFt: 1000,
  tenantSqFt: 400,
  billingPeriod: { startDate: parseISO('2026-01-01'), endDate: parseISO('2026-03-31') },
  occupancyPeriod: { moveInDate: null, moveOutDate: null },
  isProratedEnabled: false,
  landlordName: '',
  landlordAddress: '',
  landlordPhone: '',
  tenantName: '',
  propertyAddress: '',
};

function withOccupancy(moveIn: string | null, moveOut: string | null): WaterData {
  return {
    ...waterBill,
    isProratedEnabled: true,
    occupancyPeriod: {
      moveInDate: moveIn ? parseISO(moveIn) : null,
      moveOutDate: moveOut ? parseISO(moveOut) : null,
    },
  };
}

test('regular water billing applies the quarterly allowance and square-footage share', () => {
  const data = {
    ...withOccupancy('2026-03-02', null),
    isProratedEnabled: false,
    billingPeriod: { startDate: null, endDate: null },
  };

  assert.deepEqual(calculateWaterBill(data), {
    quarterlyAllowance: 300,
    totalOverage: 150,
    sharePercentage: 40,
    tenantShare: 60,
    tenantOwes: 60,
    proration: null,
    prorationError: null,
    isValid: true,
  });
});

test('water below the quarterly allowance has no overage or amount due', () => {
  const calculation = calculateWaterBill({ ...withOccupancy('2026-03-02', null), quarterlyBill: 250 });
  assert.equal(calculation.totalOverage, 0);
  assert.equal(calculation.tenantOwes, 0);
});

test('missing property square footage leaves the bill incomplete', () => {
  const calculation = calculateWaterBill({ ...waterBill, totalSqFt: 0 });
  assert.equal(calculation.isValid, false);
  assert.equal(calculation.tenantOwes, 0);
});

test('move-in only counts both endpoints across the spring daylight saving change', () => {
  const calculation = calculateWaterBill(withOccupancy('2026-03-02', null));
  assert.deepEqual(calculation.proration, { totalBillingDays: 90, occupancyDays: 30, factor: 1 / 3 });
  assert.equal(calculation.tenantShare, 60);
  assert.equal(calculation.tenantOwes, 20);
});

test('move-out only defaults occupancy to the billing start', () => {
  const calculation = calculateWaterBill(withOccupancy(null, '2026-01-30'));
  assert.equal(calculation.proration?.occupancyDays, 30);
  assert.equal(calculation.tenantOwes, 20);
});

test('occupancy dates outside the quarter are clipped to the billing period', () => {
  const calculation = calculateWaterBill(withOccupancy('2025-12-15', '2026-04-15'));
  assert.equal(calculation.proration?.occupancyDays, 90);
  assert.equal(calculation.tenantOwes, 60);
});

test('valid occupancy entirely before or after the bill results in zero due', () => {
  for (const data of [withOccupancy(null, '2025-12-31'), withOccupancy('2026-04-01', null)]) {
    const calculation = calculateWaterBill(data);
    assert.equal(calculation.proration?.occupancyDays, 0);
    assert.equal(calculation.tenantOwes, 0);
    assert.equal(calculation.prorationError, null);
  }
});

test('the same move-in and move-out date counts as one occupied day', () => {
  const calculation = calculateWaterBill(withOccupancy('2026-03-31', '2026-03-31'));
  assert.equal(calculation.proration?.occupancyDays, 1);
  assert.equal(calculation.tenantOwes?.toFixed(2), '0.67');
});

test('missing or reversed dates keep the prorated amount pending', () => {
  const moveInOnly = withOccupancy('2026-03-02', null);
  const cases = [
    { ...moveInOnly, billingPeriod: { ...waterBill.billingPeriod, endDate: null } },
    { ...moveInOnly, billingPeriod: { startDate: parseISO('2026-04-01'), endDate: parseISO('2026-03-31') } },
    withOccupancy(null, null),
    withOccupancy('2026-03-03', '2026-03-02'),
  ];

  for (const data of cases) {
    const calculation = calculateWaterBill(data);
    assert.equal(calculation.proration, null);
    assert.equal(calculation.tenantOwes, null);
    assert.ok(calculation.prorationError);
  }
});

function renderWaterBill(data: WaterData) {
  const props = { data, calculation: calculateWaterBill(data) };
  return {
    form: renderToStaticMarkup(createElement(WaterForm, { ...props, onUpdate: () => {} })),
    invoice: renderToStaticMarkup(createElement(WaterInvoice, props)),
  };
}

test('the water form and invoice agree on the adjusted amount and show its breakdown', () => {
  const { form, invoice } = renderWaterBill(withOccupancy('2026-03-02', null));

  assert.match(form, /30 of 90 billing days \(33\.3%\)/);
  assert.match(form, /Amount Due:<\/span><span[^>]*>\$20\.00/);
  assert.match(invoice, /Your Portion of Overage:<\/span><span[^>]*>\$60\.00/);
  assert.match(invoice, /Proration Reduction<\/span><span[^>]*>\$40\.00/);
  assert.match(invoice, /Total Due:<\/span><span[^>]*>\$20\.00/);
});

test('proration is optional and incomplete dates do not show a payable total', () => {
  const regular = renderWaterBill(waterBill);
  assert.doesNotMatch(regular.form, /Tenant Move-in Date/);
  assert.doesNotMatch(regular.invoice, /Proration Calculation/);
  assert.match(regular.invoice, /Total Due:<\/span><span[^>]*>\$60\.00/);

  const incomplete = renderWaterBill(withOccupancy(null, null));
  assert.match(incomplete.form, /Enter a move-in or move-out date/);
  assert.match(incomplete.invoice, /Total Due:<\/span><span[^>]*>Pending dates/);
});
