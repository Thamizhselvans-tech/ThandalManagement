import {
  InterestModel,
  CompoundingFrequency,
  InterestRateType,
  InterestDeductionType,
} from '../types';

export interface CalculationOptions {
  customRate?: number;
  rateType?: InterestRateType;
  compoundingFrequency?: CompoundingFrequency;
  customCalculationMode?: 'percentage' | 'flat_amount';
  customFlatAmount?: number;
  interestDeductionType?: InterestDeductionType;
}

export interface AmortizationRow {
  month: number;
  openingBalance: number;
  installment: number;
  interestPortion: number;
  principalPortion: number;
  closingBalance: number;
}

export interface CalculationResult {
  principal: number;
  totalInterest: number;
  totalAmount: number;
  monthlyPayment: number;
  months: number;
  netDisbursedAmount: number;
  effectiveAnnualRate: number;
  effectiveMonthlyRate: number;
  monthlyInterestAmount: number;
  dailyPaymentEstimate: number;
  formulaBreakdown: string;
  modelDisplayName: string;
  rateType: InterestRateType;
  compoundingFrequency?: CompoundingFrequency;
  interestDeductionType: InterestDeductionType;
  amortizationSchedule?: AmortizationRow[];
}

/**
 * Universal Precision Loan & Interest Calculator for THANDAL APP
 * Accurately calculates Thandal ₹30/1k, ₹50/1k, Simple Interest, Compound Interest, and Custom Schemes.
 */
export function calculateLoanInterest(
  principal: number,
  months: number,
  model: InterestModel,
  customRateOrOptions?: number | CalculationOptions,
  legacyRateType?: InterestRateType
): CalculationResult {
  const p = Math.max(0, Number(principal) || 0);
  const m = Math.max(1, Number(months) || 1);

  // Normalize options
  let options: CalculationOptions = {};
  if (typeof customRateOrOptions === 'number') {
    options = {
      customRate: customRateOrOptions,
      rateType: legacyRateType || (customRateOrOptions < 10 && model === 'simple' ? 'per_month' : 'per_annum'),
    };
  } else if (customRateOrOptions && typeof customRateOrOptions === 'object') {
    options = customRateOrOptions;
  }

  const rateType: InterestRateType = options.rateType || 'per_annum';
  const customRate = options.customRate !== undefined ? Math.max(0, Number(options.customRate)) : 12;
  const compoundingFrequency: CompoundingFrequency = options.compoundingFrequency || 'monthly';
  const customMode = options.customCalculationMode || 'percentage';
  const customFlatAmount = Math.max(0, Number(options.customFlatAmount) || 0);
  const deductionType: InterestDeductionType = options.interestDeductionType || 'monthly_emi';

  let totalInterest = 0;
  let modelDisplayName = '';
  let formulaBreakdown = '';
  let effectiveAnnualRate = 0;
  let effectiveMonthlyRate = 0;

  switch (model) {
    case '30_per_1000': {
      // Microfinance Thandal Model: ₹30 per ₹1,000 per month (3% p.m. / 36% p.a.)
      const monthlyInterest = (p / 1000) * 30;
      totalInterest = monthlyInterest * m;
      effectiveMonthlyRate = 3.0; // (30 / 1000) * 100
      effectiveAnnualRate = 36.0;
      modelDisplayName = '₹30 per ₹1,000 (Thandal Scheme)';
      formulaBreakdown = `(₹${p.toLocaleString('en-IN')} ÷ 1,000) × ₹30 × ${m} Months = ₹${Math.round(totalInterest).toLocaleString('en-IN')}`;
      break;
    }

    case '50_per_1000': {
      // Microfinance Thandal Model: ₹50 per ₹1,000 per month (5% p.m. / 60% p.a.)
      const monthlyInterest = (p / 1000) * 50;
      totalInterest = monthlyInterest * m;
      effectiveMonthlyRate = 5.0; // (50 / 1000) * 100
      effectiveAnnualRate = 60.0;
      modelDisplayName = '₹50 per ₹1,000 (Thandal Scheme)';
      formulaBreakdown = `(₹${p.toLocaleString('en-IN')} ÷ 1,000) × ₹50 × ${m} Months = ₹${Math.round(totalInterest).toLocaleString('en-IN')}`;
      break;
    }

    case 'simple': {
      // Simple Interest:
      // If Monthly: Total Interest = P * (R_monthly / 100) * Months
      // If Annual: Total Interest = P * (R_annual / 100) * (Months / 12)
      if (rateType === 'per_month') {
        effectiveMonthlyRate = customRate;
        effectiveAnnualRate = customRate * 12;
        totalInterest = (p * customRate * m) / 100;
        modelDisplayName = `Simple Interest (${customRate}% Per Month / ₹${customRate} வட்டி)`;
        formulaBreakdown = `₹${p.toLocaleString('en-IN')} × ${customRate}%/mo × ${m} Months = ₹${Math.round(totalInterest).toLocaleString('en-IN')} (Annual Equiv: ${effectiveAnnualRate}%)`;
      } else {
        effectiveAnnualRate = customRate;
        effectiveMonthlyRate = customRate / 12;
        totalInterest = (p * customRate * (m / 12)) / 100;
        modelDisplayName = `Simple Interest (${customRate}% Per Annum)`;
        formulaBreakdown = `₹${p.toLocaleString('en-IN')} × ${customRate}% p.a. × (${m}/12) Years = ₹${Math.round(totalInterest).toLocaleString('en-IN')}`;
      }
      break;
    }

    case 'compound': {
      // Compound Interest: A = P * (1 + r/n)^(n*t)
      // Periods per year n: monthly=12, quarterly=4, half_yearly=2, annually=1
      let n = 12;
      let freqLabel = 'Monthly Compounding (மாதாந்திர கூட்டுவட்டி)';
      if (compoundingFrequency === 'quarterly') {
        n = 4;
        freqLabel = 'Quarterly Compounding (காலாண்டு)';
      } else if (compoundingFrequency === 'half_yearly') {
        n = 2;
        freqLabel = 'Half-Yearly Compounding (அரையாண்டு)';
      } else if (compoundingFrequency === 'annually') {
        n = 1;
        freqLabel = 'Annual Compounding (வருடாந்திரம்)';
      }

      let nominalAnnualRate = customRate;
      if (rateType === 'per_month') {
        nominalAnnualRate = customRate * 12;
        effectiveMonthlyRate = customRate;
      } else {
        effectiveMonthlyRate = customRate / 12;
      }
      effectiveAnnualRate = nominalAnnualRate;

      const tYears = m / 12;
      const totalPeriods = n * tYears;
      const ratePerPeriod = nominalAnnualRate / (100 * n);

      // Future Compounded Amount
      const compoundAmount = p * Math.pow(1 + ratePerPeriod, totalPeriods);
      totalInterest = Math.max(0, compoundAmount - p);

      // Effective APY
      const apy = (Math.pow(1 + ratePerPeriod, n) - 1) * 100;

      modelDisplayName = `Compound Interest (${customRate}% ${rateType === 'per_month' ? 'p.m.' : 'p.a.'} - ${compoundingFrequency})`;
      formulaBreakdown = `A = ₹${p.toLocaleString('en-IN')} × (1 + ${(ratePerPeriod * 100).toFixed(3)}%)^${totalPeriods.toFixed(1)} periods = ₹${Math.round(compoundAmount).toLocaleString('en-IN')} (APY: ${apy.toFixed(2)}%)`;
      break;
    }

    case 'custom': {
      if (customMode === 'flat_amount') {
        totalInterest = customFlatAmount;
        effectiveMonthlyRate = p > 0 ? (totalInterest / p / m) * 100 : 0;
        effectiveAnnualRate = effectiveMonthlyRate * 12;
        modelDisplayName = `Custom Fixed Flat Interest (₹${customFlatAmount.toLocaleString('en-IN')})`;
        formulaBreakdown = `Fixed Interest Amount: ₹${customFlatAmount.toLocaleString('en-IN')} for ${m} Months`;
      } else {
        // Percentage custom
        if (rateType === 'per_month') {
          effectiveMonthlyRate = customRate;
          effectiveAnnualRate = customRate * 12;
          totalInterest = (p * customRate * m) / 100;
          modelDisplayName = `Custom Rate (${customRate}% Per Month)`;
          formulaBreakdown = `₹${p.toLocaleString('en-IN')} × ${customRate}%/mo × ${m} Months = ₹${Math.round(totalInterest).toLocaleString('en-IN')}`;
        } else {
          effectiveAnnualRate = customRate;
          effectiveMonthlyRate = customRate / 12;
          totalInterest = (p * customRate * (m / 12)) / 100;
          modelDisplayName = `Custom Rate (${customRate}% Per Annum)`;
          formulaBreakdown = `₹${p.toLocaleString('en-IN')} × ${customRate}% p.a. × (${m}/12) Years = ₹${Math.round(totalInterest).toLocaleString('en-IN')}`;
        }
      }
      break;
    }
  }

  const roundedInterest = Math.round(totalInterest);

  let totalAmount = 0;
  let monthlyPayment = 0;
  let netDisbursedAmount = p;

  if (deductionType === 'upfront_deduction') {
    // Upfront interest deduction (கடன் பிடித்தம் / Discounting)
    // Borrower receives P - Interest
    // Borrower repays P in monthly installments
    netDisbursedAmount = Math.max(0, p - roundedInterest);
    totalAmount = p;
    monthlyPayment = Math.round(p / m);
    formulaBreakdown += ` | ⚠️ Upfront Deducted: Net Disbursal = ₹${netDisbursedAmount.toLocaleString('en-IN')}`;
  } else {
    // Standard Monthly Installment EMI: Principal + Interest
    totalAmount = Math.round(p + roundedInterest);
    monthlyPayment = Math.round(totalAmount / m);
  }

  const monthlyInterestAmount = Math.round(roundedInterest / m);
  const dailyPaymentEstimate = Math.round(monthlyPayment / 30);

  // Generate lightweight amortization schedule
  const amortizationSchedule: AmortizationRow[] = [];
  let curBalance = totalAmount;
  for (let i = 1; i <= m; i++) {
    const installment = i === m ? curBalance : monthlyPayment;
    const intPart = Math.round(roundedInterest / m);
    const princPart = Math.max(0, installment - intPart);
    const closeBal = Math.max(0, curBalance - installment);

    amortizationSchedule.push({
      month: i,
      openingBalance: curBalance,
      installment,
      interestPortion: intPart,
      principalPortion: princPart,
      closingBalance: closeBal,
    });
    curBalance = closeBal;
  }

  return {
    principal: p,
    totalInterest: roundedInterest,
    totalAmount,
    monthlyPayment,
    months: m,
    netDisbursedAmount,
    effectiveAnnualRate: Number(effectiveAnnualRate.toFixed(2)),
    effectiveMonthlyRate: Number(effectiveMonthlyRate.toFixed(2)),
    monthlyInterestAmount,
    dailyPaymentEstimate,
    formulaBreakdown,
    modelDisplayName,
    rateType,
    compoundingFrequency: model === 'compound' ? compoundingFrequency : undefined,
    interestDeductionType: deductionType,
    amortizationSchedule,
  };
}
