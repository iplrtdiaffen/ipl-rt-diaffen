import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { getBankAccount } from "./bank-account.functions";

export const BANK_QUERY_KEY = ["rt-bank-account"] as const;

export function useBankAccount() {
  const fn = useServerFn(getBankAccount);
  return useQuery({ queryKey: BANK_QUERY_KEY, queryFn: () => fn() });
}
