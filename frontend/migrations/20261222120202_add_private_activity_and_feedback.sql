-- Server-only. Never read or backfill financial records to infer visits.
-- One date per account per modulo-30 slot, so a returning account uses at
-- most 30 rows. Older dates may stay in unused slots but never enter counts.
CREATE TABLE public.activity_days (
    account_id text NOT NULL REFERENCES auth."user"(id) ON DELETE CASCADE,
    active_on date NOT NULL,
    slot integer GENERATED ALWAYS AS ((active_on - DATE '2000-01-01') % 30) STORED,
    PRIMARY KEY (account_id, slot)
);
CREATE INDEX activity_days_by_date ON public.activity_days(active_on, account_id);

-- The latest submission replaces the previous one, including any comment.
CREATE TABLE public.product_feedback (
    account_id text PRIMARY KEY REFERENCES auth."user"(id) ON DELETE CASCADE,
    rating smallint NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment text NOT NULL CHECK (char_length(comment) <= 500),
    submitted_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX product_feedback_by_time ON public.product_feedback(submitted_at DESC, account_id);

ALTER TABLE public.activity_days ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_feedback ENABLE ROW LEVEL SECURITY;
-- Default deny for all client roles. Only the signed server service bypasses RLS.
REVOKE ALL ON public.activity_days, public.product_feedback FROM PUBLIC, anon, authenticated;
GRANT SELECT, INSERT, UPDATE ON public.activity_days, public.product_feedback TO service_role;

CREATE FUNCTION public.record_activity(member_id text) RETURNS void
LANGUAGE sql SECURITY INVOKER SET search_path = '' AS $$
    INSERT INTO public.activity_days AS seen (account_id, active_on)
    VALUES (member_id, (now() AT TIME ZONE 'Asia/Kolkata')::date)
    ON CONFLICT (account_id, slot) DO UPDATE SET active_on = excluded.active_on
    WHERE seen.active_on < excluded.active_on;
$$;

-- Compare two complete 7-day periods. The three active windows include today.
-- Aggregate inside Postgres so API row limits cannot truncate the user count.
CREATE FUNCTION public.activity_summary() RETURNS jsonb
LANGUAGE sql STABLE SECURITY INVOKER SET search_path = '' AS $$
    WITH bounds AS (
        SELECT (now() AT TIME ZONE 'Asia/Kolkata')::date AS d,
               min(active_on) AS first_observation FROM public.activity_days
    ), recent AS (
        SELECT account_id, d - active_on AS age
        FROM public.activity_days CROSS JOIN bounds
        WHERE active_on BETWEEN d - 29 AND d
    ), members AS (
        SELECT account_id, min(age) AS last_seen,
            bool_or(age BETWEEN 8 AND 14) AS prior_week,
            bool_or(age BETWEEN 1 AND 7) AS following_week
        FROM recent GROUP BY account_id
    ), totals AS (
        SELECT count(*) FILTER (WHERE last_seen = 0) AS daily,
               count(*) FILTER (WHERE last_seen < 7) AS weekly,
               count(*) AS monthly,
               count(*) FILTER (WHERE prior_week) AS eligible,
               count(*) FILTER (WHERE prior_week AND following_week) AS returned
        FROM members
    ), trend AS (
        SELECT days.n, count(recent.account_id) AS visitors
        FROM generate_series(0, 13) AS days(n)
        LEFT JOIN recent ON age = days.n GROUP BY days.n
    )
    SELECT jsonb_build_object(
        'today', d, 'firstObserved', first_observation,
        'daily', daily, 'weekly', weekly, 'monthly', monthly,
        'eligible', eligible, 'returned', returned,
        'trend', (SELECT jsonb_agg(jsonb_build_object(
            'date', d - n, 'count', CASE WHEN d - n >= first_observation THEN visitors END
        ) ORDER BY n DESC) FROM trend)
    ) FROM bounds CROSS JOIN totals;
$$;
REVOKE ALL ON FUNCTION public.record_activity(text), public.activity_summary() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.record_activity(text), public.activity_summary() TO service_role;
