CREATE POLICY "anon_expenses_access"
ON public.expenses
FOR ALL
TO anon
USING (true)
WITH CHECK (true);