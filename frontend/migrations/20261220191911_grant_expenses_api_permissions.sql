GRANT SELECT, INSERT, UPDATE, DELETE
ON TABLE public.expenses
TO anon;

GRANT USAGE, SELECT
ON SEQUENCE public.expenses_id_seq
TO anon;