import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";

import { getMyHome, listMyPayments } from "@/lib/billing/billing.functions";

export function useMyHome() {
  const fn = useServerFn(getMyHome);
  return useQuery({ queryKey: ["my-home"], queryFn: () => fn() });
}

export function useMyPayments() {
  const fn = useServerFn(listMyPayments);
  return useQuery({ queryKey: ["my-payments"], queryFn: () => fn() });
}

export const METHOD_LABEL: Record<string, string> = { cash: "Tunai", transfer_mandiri: "Transfer Mandiri", qris: "QRIS" };
