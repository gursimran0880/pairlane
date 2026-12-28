-- Runs the daily reset inside the database, so no server needs an admin key.
create extension if not exists pg_cron;
select cron.schedule('pairlane-daily-cleanup', '0 3 * * *', 'select private.daily_cleanup()');
