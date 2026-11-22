import { useSyncExternalStore } from "react";

import { applyAmountChange, type AmountChangeInput, type BillingState } from "@/lib/billing/amount-changes";
import { createSeed } from "./seed";

// Temporary in-browser store. Replaced by the database once it is connected.
const STORAGE_KEY = "ipl-demo-billing-v1";
const SEED = createSeed();

let state: BillingState = SEED;
let loaded = false;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // storage full or unavailable: keep working in memory
  }
}

function loadOnce() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) state = JSON.parse(raw) as BillingState;
  } catch {
    state = SEED;
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!loaded) {
    loadOnce();
    queueMicrotask(emit);
  }
  return () => listeners.delete(listener);
}

export function useBillingState(): BillingState {
  return useSyncExternalStore(subscribe, () => state, () => SEED);
}

export function saveAmountChange(input: AmountChangeInput) {
  const result = applyAmountChange(state, input);
  state = result.state;
  persist();
  emit();
  return result.changes;
}

export function resetDemoData() {
  state = createSeed();
  persist();
  emit();
}
