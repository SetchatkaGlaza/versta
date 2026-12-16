// Ипотечный калькулятор: аннуитет, комбинированный кредит сверх лимита льготной программы, график остатка.

export interface ProgramTerms {
  code: string
  rate: number // % годовых
  minDown: number // %
  maxLoan: number // ₽
  maxYears: number
}

export interface MortgageInput {
  price: number
  down: number
  years: number
  program: ProgramTerms
  marketRate: number // ставка для части сверх лимита программы
}

export interface MortgageResult {
  loan: number
  monthly: number
  overpay: number
  total: number
  income: number // доход, при котором банк обычно одобряет (платёж ≤ 50% дохода)
  parts: { amount: number; rate: number; monthly: number }[]
  downPct: number
  errors: ('down' | 'years' | 'price')[]
  balance: number[] // остаток долга на конец каждого года
}

/** Ежемесячный аннуитетный платёж. */
export function annuity(principal: number, ratePct: number, years: number): number {
  if (principal <= 0) return 0
  const n = Math.round(years * 12)
  if (n <= 0) return principal
  const i = ratePct / 100 / 12
  if (i === 0) return principal / n
  return (principal * i) / (1 - (1 + i) ** -n)
}

/** Остаток долга после k платежей. */
export function remaining(principal: number, ratePct: number, years: number, k: number): number {
  const n = Math.round(years * 12)
  if (k >= n) return 0
  const i = ratePct / 100 / 12
  if (i === 0) return principal * (1 - k / n)
  const p = annuity(principal, ratePct, years)
  return principal * (1 + i) ** k - (p * ((1 + i) ** k - 1)) / i
}

export function calcMortgage(input: MortgageInput): MortgageResult {
  const { price, program, marketRate } = input
  const years = Math.max(1, Math.min(input.years, program.maxYears))
  const down = Math.max(0, Math.min(input.down, price))
  const loan = Math.max(0, price - down)
  const errors: MortgageResult['errors'] = []
  if (price <= 0) errors.push('price')
  const downPct = price > 0 ? (down / price) * 100 : 0
  if (downPct + 1e-9 < program.minDown) errors.push('down')
  if (input.years > program.maxYears) errors.push('years')

  // сверх лимита льготной программы — по рыночной ставке (так оформляют комбинированный кредит)
  const preferential = Math.min(loan, program.maxLoan)
  const rest = loan - preferential
  const parts = [{ amount: preferential, rate: program.rate, monthly: annuity(preferential, program.rate, years) }]
  if (rest > 0) parts.push({ amount: rest, rate: marketRate, monthly: annuity(rest, marketRate, years) })

  const monthly = parts.reduce((s, p) => s + p.monthly, 0)
  const total = monthly * years * 12
  const balance: number[] = []
  for (let y = 1; y <= years; y++)
    balance.push(Math.max(0, parts.reduce((s, p) => s + remaining(p.amount, p.rate, years, y * 12), 0)))

  return {
    loan,
    monthly: Math.round(monthly),
    overpay: Math.round(total - loan),
    total: Math.round(total + down),
    income: Math.round(monthly / 0.5 / 1000) * 1000,
    parts: parts.map((p) => ({ ...p, monthly: Math.round(p.monthly) })),
    downPct: Math.round(downPct * 10) / 10,
    errors,
    balance: balance.map(Math.round),
  }
}
