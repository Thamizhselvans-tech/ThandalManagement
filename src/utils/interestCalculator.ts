import { InterestModel } from '../types';

export interface CalculationResult {
  principal: number;
  totalInterest: number;
  totalAmount: number;
  monthlyPayment: number;
  months: number;
}

export function calculateLoanInterest(
  principal: number,
  months: number,
  model: InterestModel,
  customRate: number = 12
): CalculationResult {
  const p = Math.max(0, principal);
  const m = Math.max(1, months);
  let totalInterest = 0;

  switch (model) {
    case '30_per_1000':
      // ₹30 interest per ₹1000 per month
      totalInterest = (p / 1000) * 30 * m;
      break;

    case '50_per_1000':
      // ₹50 interest per ₹1000 per month
      totalInterest = (p / 1000) * 50 * m;
      break;

    case 'simple':
      // Simple Interest: P * R * (M / 12) / 100
      totalInterest = (p * customRate * (m / 12)) / 100;
      break;

    case 'compound':
      // Compound Interest: P * (1 + R/100)^(M/12) - P
      const annualRate = customRate / 100;
      const years = m / 12;
      const compoundAmount = p * Math.pow(1 + annualRate, years);
      totalInterest = compoundAmount - p;
      break;

    case 'custom':
      totalInterest = (p * customRate * (m / 12)) / 100;
      break;
  }

  const totalAmount = Math.round(p + totalInterest);
  const monthlyPayment = Math.round(totalAmount / m);

  return {
    principal: p,
    totalInterest: Math.round(totalInterest),
    totalAmount,
    monthlyPayment,
    months: m,
  };
}
