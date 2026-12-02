import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Calculator, Calendar, Droplets } from 'lucide-react';
import { format, parseISO } from 'date-fns';
import { WaterData, WaterCalculation } from '@/types/invoice';
import { PartyInformation } from './party-information';
import { DateRangePicker } from '@/components/ui/date-range-picker';

interface WaterFormProps {
  data: WaterData;
  calculation: WaterCalculation;
  onUpdate: <Field extends keyof WaterData>(field: Field, value: WaterData[Field]) => void;
}

export function WaterForm({ data, calculation, onUpdate }: WaterFormProps) {
  const { occupancyPeriod } = data;
  const { proration, prorationError, tenantOwes } = calculation;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm p-6">
        <div className="flex items-center space-x-3 mb-6">
          <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
            <Droplets className="h-4 w-4 text-blue-600" />
          </div>
          <h2 className="text-xl font-semibold text-slate-900">Water Utility Calculator</h2>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-6">
            <h3 className="text-lg font-medium text-slate-800 border-b border-slate-200 pb-2">Bill & Lease Details</h3>
            
            <div className="relative">
              <Input
                type="number"
                placeholder=" "
                value={data.quarterlyBill || ''}
                onChange={(e) => onUpdate('quarterlyBill', parseFloat(e.target.value) || 0)}
                className="form-input peer w-full px-4 pt-6 pb-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
              />
              <Label className="form-floating-label absolute left-4 top-4 text-slate-500 pointer-events-none">
                Quarterly Water Bill ($)
              </Label>
            </div>

            <div className="relative">
              <Input
                type="number"
                placeholder=" "
                value={data.monthlyAllowance || ''}
                onChange={(e) => onUpdate('monthlyAllowance', parseFloat(e.target.value) || 0)}
                className="form-input peer w-full px-4 pt-6 pb-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
              />
              <Label className="form-floating-label absolute left-4 top-4 text-slate-500 pointer-events-none">
                Monthly Allowance ($)
              </Label>
            </div>

            <div className="space-y-2">
              <Label className="text-sm font-medium text-slate-700">
                Billing Period
              </Label>
              <DateRangePicker
                value={data.billingPeriod}
                onChange={(value) => onUpdate('billingPeriod', value)}
                placeholder="Select billing period dates"
              />
            </div>

            <div className="bg-blue-50 rounded-lg p-4 border border-blue-200 space-y-4">
              <div className="flex items-center space-x-2">
                <Checkbox
                  id="water-proration-enabled"
                  checked={data.isProratedEnabled}
                  onCheckedChange={(checked) => onUpdate('isProratedEnabled', checked === true)}
                />
                <Label htmlFor="water-proration-enabled" className="text-sm font-medium text-blue-800 cursor-pointer">
                  Prorate for partial occupancy
                </Label>
              </div>

              {data.isProratedEnabled && (
                <div className="space-y-4">
                  <p className="text-xs text-blue-700">
                    Enter either date or both. A blank date uses the corresponding billing period date.
                  </p>
                  <div className="space-y-2">
                    <Label htmlFor="water-move-in" className="text-sm font-medium text-blue-800">
                      <Calendar className="h-3 w-3 inline mr-1" />
                      Tenant Move-in Date
                    </Label>
                    <Input
                      id="water-move-in"
                      type="date"
                      value={occupancyPeriod.moveInDate ? format(occupancyPeriod.moveInDate, 'yyyy-MM-dd') : ''}
                      onChange={(e) => onUpdate('occupancyPeriod', {
                        ...occupancyPeriod,
                        moveInDate: e.target.value ? parseISO(e.target.value) : null,
                      })}
                      className="text-sm border-blue-300 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="water-move-out" className="text-sm font-medium text-blue-800">
                      <Calendar className="h-3 w-3 inline mr-1" />
                      Tenant Move-out Date
                    </Label>
                    <Input
                      id="water-move-out"
                      type="date"
                      value={occupancyPeriod.moveOutDate ? format(occupancyPeriod.moveOutDate, 'yyyy-MM-dd') : ''}
                      onChange={(e) => onUpdate('occupancyPeriod', {
                        ...occupancyPeriod,
                        moveOutDate: e.target.value ? parseISO(e.target.value) : null,
                      })}
                      className="text-sm border-blue-300 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  {prorationError && <p role="status" className="text-sm text-red-700">{prorationError}</p>}
                  {proration && (
                    <p className="bg-blue-100 rounded p-3 border border-blue-300 text-sm text-blue-800">
                      {proration.occupancyDays} of {proration.totalBillingDays} billing days ({(proration.factor * 100).toFixed(1)}%)
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <h3 className="text-lg font-medium text-slate-800 border-b border-slate-200 pb-2">Allocation</h3>
            
            <div className="relative">
              <Input
                type="number"
                placeholder=" "
                value={data.totalSqFt || ''}
                onChange={(e) => onUpdate('totalSqFt', parseFloat(e.target.value) || 0)}
                className="form-input peer w-full px-4 pt-6 pb-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
              />
              <Label className="form-floating-label absolute left-4 top-4 text-slate-500 pointer-events-none">
                Total Property Sq. Ft.
              </Label>
            </div>

            <div className="relative">
              <Input
                type="number"
                placeholder=" "
                value={data.tenantSqFt || ''}
                onChange={(e) => onUpdate('tenantSqFt', parseFloat(e.target.value) || 0)}
                className="form-input peer w-full px-4 pt-6 pb-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-colors duration-200"
              />
              <Label className="form-floating-label absolute left-4 top-4 text-slate-500 pointer-events-none">
                Tenant Unit Sq. Ft.
              </Label>
            </div>

            {calculation.isValid && (
              <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200 calculation-badge">
                <div className="flex items-center space-x-2 mb-3">
                  <Calculator className="h-4 w-4 text-blue-600" />
                  <span className="font-medium text-blue-800">Live Calculation</span>
                </div>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-blue-700">Property Share:</span>
                    <span className="font-medium text-blue-800">{calculation.sharePercentage.toFixed(1)}%</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-blue-700">Total Overage:</span>
                    <span className="font-medium text-blue-800">${calculation.totalOverage.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between border-t border-blue-200 pt-2">
                    <span className="font-medium text-blue-800">Amount Due:</span>
                    <span className="font-bold text-blue-900">{tenantOwes === null ? 'Pending dates' : `$${tenantOwes.toFixed(2)}`}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
      <PartyInformation 
        data={data} 
        onUpdate={onUpdate}
      />
    </div>
  );
}
