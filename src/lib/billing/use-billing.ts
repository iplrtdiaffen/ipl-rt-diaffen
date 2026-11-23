import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import type { BillingState } from "./amount-changes";
import { getBillingState } from "./billing.functions";

export const EMPTY_BILLING: BillingState = { homes: [], invoices: [], payments: [], changes: [] };
export const BILLING_KEY = ["billing-state"];

export function useBilling() {
  const fn = useServerFn(getBillingState);
  const q = useQuery({ queryKey: BILLING_KEY, queryFn: () => fn() });
  return { state: q.data ?? EMPTY_BILLING, isLoading: q.isLoading, error: q.error };
}
