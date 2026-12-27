-- Extend the existing owner report without changing stored visits or permissions.
-- Keep the original 14-point trend for the previous server during a rollout.
CREATE OR REPLACE FUNCTION public.activity_summary() RETURNS jsonb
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
               count(*) FILTER (WHERE last_seen < 14) AS fortnight,
               count(*) AS monthly,
               count(*) FILTER (WHERE prior_week) AS eligible,
               count(*) FILTER (WHERE prior_week AND following_week) AS returned
        FROM members
    ), visits AS (
        SELECT age, count(*) AS visitors FROM recent GROUP BY age
    ), points AS (
        SELECT n, jsonb_build_object('date', d - n,
            'count', CASE WHEN d - n >= first_observation THEN coalesce(visitors, 0) END
        ) AS point
        FROM bounds CROSS JOIN generate_series(0, 29) AS days(n)
        LEFT JOIN visits ON age = n
    )
    SELECT jsonb_build_object(
        'today', d, 'firstObserved', first_observation,
        'daily', daily, 'weekly', weekly, 'fortnight', fortnight, 'monthly', monthly,
        'eligible', eligible, 'returned', returned,
        'trend', (SELECT jsonb_agg(point ORDER BY n DESC) FROM points WHERE n < 14),
        'history', (SELECT jsonb_agg(point ORDER BY n DESC) FROM points)
    ) FROM bounds CROSS JOIN totals;
$$;
