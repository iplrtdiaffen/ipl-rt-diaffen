CREATE TABLE public.cash_transactions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  kind text NOT NULL CHECK (kind IN ('income','expense','transfer')),
  category text,
  amount bigint NOT NULL CHECK (amount > 0),
  account text NOT NULL CHECK (account IN ('cash','bank')),
  to_account text CHECK (to_account IN ('cash','bank')),
  occurred_on date NOT NULL DEFAULT current_date,
  recipient text,
  note text,
  created_by uuid DEFAULT auth.uid(),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (kind <> 'transfer' OR (to_account IS NOT NULL AND to_account <> account))
);
GRANT SELECT, INSERT ON public.cash_transactions TO authenticated;
GRANT ALL ON public.cash_transactions TO service_role;
ALTER TABLE public.cash_transactions ENABLE ROW LEVEL SECURITY;
CREATE POLICY cash_tx_read ON public.cash_transactions FOR SELECT TO authenticated
  USING (public.current_app_role() IN ('admin','bendahara'));
CREATE POLICY cash_tx_insert ON public.cash_transactions FOR INSERT TO authenticated
  WITH CHECK (public.current_app_role() IN ('admin','bendahara') AND created_by = auth.uid());