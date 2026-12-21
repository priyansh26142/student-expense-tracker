-- One budget per user and calendar month. No changes to expenses or accounts.
CREATE TABLE public.monthly_budgets (
    owner_id text NOT NULL DEFAULT auth.uid() REFERENCES auth."user"(id) ON DELETE CASCADE,
    month_start date NOT NULL CHECK (EXTRACT(DAY FROM month_start) = 1),
    amount numeric(10,2) NOT NULL CHECK (amount > 0 AND amount <= 99999999.99),
    PRIMARY KEY (owner_id, month_start)
);

ALTER TABLE public.monthly_budgets ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.monthly_budgets FROM anon, PUBLIC, authenticated;
CREATE POLICY own_monthly_budgets ON public.monthly_budgets FOR ALL TO authenticated
    USING (owner_id = (SELECT auth.uid()))
    WITH CHECK (owner_id = (SELECT auth.uid()));

GRANT SELECT, DELETE ON public.monthly_budgets TO authenticated;
GRANT INSERT (month_start, amount), UPDATE (amount) ON public.monthly_budgets TO authenticated;
