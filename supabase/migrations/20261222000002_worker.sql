-- The radio-worker's settings live in Vault. `npm run sync:secrets` pushes them
-- from .env.local with the secret key; they are never committed.
-- Both functions are callable by service_role only.

create function public.get_worker_config()
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(jsonb_object_agg(name, decrypted_secret), '{}'::jsonb)
  from vault.decrypted_secrets
  where name in ('zeno_worker_secret', 'zeno_api_key', 'zeno_project_id', 'zeno_api_url');
$$;

create function public.set_worker_secret(secret_name text, secret_value text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  existing uuid;
begin
  if secret_name not in ('zeno_worker_secret', 'zeno_worker_url', 'zeno_api_key', 'zeno_project_id', 'zeno_api_url') then
    raise exception 'unknown worker secret %', secret_name;
  end if;
  if coalesce(secret_value, '') = '' then
    raise exception 'empty value for %', secret_name;
  end if;
  select id into existing from vault.secrets where name = secret_name;
  if existing is null then
    perform vault.create_secret(secret_value, secret_name);
  else
    perform vault.update_secret(existing, secret_value);
  end if;
end;
$$;

revoke execute on function public.get_worker_config() from public, anon, authenticated;
revoke execute on function public.set_worker_secret(text, text) from public, anon, authenticated;
grant execute on function public.get_worker_config() to service_role;
grant execute on function public.set_worker_secret(text, text) to service_role;

-- ---------------------------------------------------------------- cron
-- Every minute, wake the worker if there is something to do: tracks on their
-- way to Zeno, or feeds due for a refresh (every 30 minutes).
create extension if not exists pg_cron;
create extension if not exists pg_net with schema extensions;

create function app_private.kick_radio_worker()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  fn_url text;
  secret text;
begin
  if not exists (select 1 from public.radio_tracks where status in ('queued', 'uploading', 'processing'))
     and not exists (
       select 1 from public.radio_stations
        where not is_demo
          and (feed_synced_at is null or feed_synced_at < now() - interval '30 minutes')
     )
  then
    return;
  end if;

  select decrypted_secret into fn_url
    from vault.decrypted_secrets where name = 'zeno_worker_url';
  select decrypted_secret into secret
    from vault.decrypted_secrets where name = 'zeno_worker_secret';

  if fn_url is null or secret is null then
    raise warning 'radio-worker secrets missing in vault (npm run sync:secrets)';
    return;
  end if;

  perform net.http_post(
    url := fn_url,
    headers := jsonb_build_object(
      'content-type', 'application/json',
      'x-worker-secret', secret
    ),
    body := jsonb_build_object('action', 'sync'),
    timeout_milliseconds := 60000
  );
end;
$$;

revoke execute on function app_private.kick_radio_worker() from public, anon, authenticated;

select cron.schedule('radio-worker-sync', '* * * * *', 'select app_private.kick_radio_worker()');
