-- Preserve any unassigned local prototype rows without exposing them to new users.
DROP POLICY IF EXISTS anon_expenses_access ON public.expenses;
REVOKE ALL ON public.expenses FROM anon, PUBLIC;
REVOKE ALL ON SEQUENCE public.expenses_id_seq FROM anon, PUBLIC;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ADD COLUMN owner_id text REFERENCES auth."user"(id);
ALTER TABLE public.expenses ALTER COLUMN owner_id SET DEFAULT auth.uid();
ALTER TABLE public.expenses ADD CONSTRAINT expenses_valid_entry CHECK (
  owner_id IS NOT NULL AND amount <= 99999999.99 AND
  description ~ '[^[:space:]]' AND length(description) <= 120 AND
  category IN ('Food','Transport','Education','Shopping','Entertainment','Other')
) NOT VALID;
CREATE INDEX expenses_by_owner ON public.expenses (owner_id, expense_date DESC, id DESC);
CREATE POLICY own_expenses ON public.expenses FOR ALL TO authenticated
  USING (owner_id = (SELECT auth.uid()))
  WITH CHECK (owner_id = (SELECT auth.uid()));
GRANT SELECT, DELETE ON public.expenses TO authenticated;
GRANT INSERT (amount, description, expense_date, category),
      UPDATE (amount, description, expense_date, category)
ON public.expenses TO authenticated;
GRANT USAGE ON SEQUENCE public.expenses_id_seq TO authenticated;
