import { STANDARD_IPL_AMOUNT, type BillingState, type Home, type Invoice, type Payment } from "@/lib/billing/amount-changes";

// Temporary sample data for testing before the real database is connected.
// The demo clock sits at 15 April 2027: January–April are issued, May–December are not yet.
export const DEMO_TODAY = new Date(2027, 3, 15);
export const DEMO_YEAR = 2027;
const ISSUED_THROUGH_MONTH = 4;

const BLOCKS: [string, number][] = [["A", 31], ["B", 30], ["C", 30], ["D", 30], ["E", 30]];
// Share of homes (out of 100) that paid each issued month in full.
const PAID_SHARE: Record<number, number> = { 1: 86, 2: 72, 3: 58, 4: 34 };

export function createSeed(): BillingState {
  const homes: Home[] = [];
  const invoices: Invoice[] = [];
  const payments: Payment[] = [];

  let index = 0;
  for (const [block, count] of BLOCKS) {
    for (let n = 1; n <= count; n++) {
      const code = `${block}-${String(n).padStart(2, "0")}`;
      const homeId = `h-${code}`;
      homes.push({ id: homeId, code, owner: `Pemilik ${code}` });

      for (let month = 1; month <= 12; month++) {
        const mm = String(month).padStart(2, "0");
        const invoiceId = `inv-${code}-${DEMO_YEAR}${mm}`;
        invoices.push({
          id: invoiceId,
          homeId,
          year: DEMO_YEAR,
          month,
          invoiceNo: `IPL/${DEMO_YEAR}${mm}/${code}`,
          standardAmount: STANDARD_IPL_AMOUNT,
          amount: STANDARD_IPL_AMOUNT,
          stage: month <= ISSUED_THROUGH_MONTH ? "issued" : "scheduled",
        });

        const share = PAID_SHARE[month];
        if (share === undefined) continue;
        const roll = (index * 37 + month * 11) % 100;
        const ref = `QRIS-${DEMO_YEAR}${mm}-${code}`;
        if (roll < share) {
          payments.push({ id: `pay-${code}-${mm}`, invoiceId, amount: STANDARD_IPL_AMOUNT, paidAt: `${DEMO_YEAR}-${mm}-03T09:00:00+07:00`, ref });
        } else if (roll < share + 6) {
          payments.push({ id: `pay-${code}-${mm}`, invoiceId, amount: 60_000, paidAt: `${DEMO_YEAR}-${mm}-04T19:30:00+07:00`, ref });
        }
      }
      index++;
    }
  }

  return { homes, invoices, payments, changes: [] };
}
