-- =============================================================
-- LEONE — schéma Supabase sécurisé
-- À coller dans Supabase > SQL Editor > New query > Run
-- (réexécutable sans risque)
--
-- Principes :
--  * Les événements sont publics en lecture, modifiables uniquement
--    par les organisateurs (comptes Supabase Auth listés dans `admins`).
--  * Les réponses ne sont PAS lisibles directement : le public ne voit
--    qu'un résumé (via public_event_stats) — prénom seulement si la
--    personne a donné son accord, jamais le message ni les réponses aux
--    questions, qui restent réservés aux organisateurs.
--  * Une seule réponse par appareil et par prénom pour chaque événement,
--    vérifié côté serveur (contraintes UNIQUE + fonctions contrôlées).
--  * Tout est validé côté serveur : événement existant et non terminé,
--    longueurs, objets autorisés, quantités, places max, limite d'envois.
-- =============================================================

-- ---------- Tables ----------
create table if not exists public.events (
  id          text primary key check (length(id) between 1 and 64),
  data        jsonb not null,
  created_at  timestamptz not null default now()
);

create table if not exists public.responses (
  id           uuid primary key default gen_random_uuid(),
  event_id     text not null references public.events(id) on delete cascade,
  name         text not null check (length(name) between 1 and 40),
  name_key     text not null,
  show_name    boolean not null default false,
  status       text not null check (status in ('yes', 'maybe', 'no')),
  guests       int  not null default 0 check (guests between 0 and 10),
  items        jsonb not null default '{}'::jsonb,
  other        text not null default '' check (length(other) <= 120),
  answers      jsonb not null default '{}'::jsonb,
  message      text not null default '' check (length(message) <= 300),
  lang         text not null default 'fr' check (lang in ('fr', 'en')),
  device_hash  text not null,
  ip_hash      text,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (event_id, device_hash),
  unique (event_id, name_key)
);
create index if not exists responses_event_idx on public.responses(event_id);
create index if not exists responses_ip_idx on public.responses(ip_hash, created_at);

-- Organisateurs : ajoute ici l'UUID des comptes créés dans Authentication > Users
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

-- ---------- Helpers ----------
create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;

-- Maîtres du jeu : accès à Organiser limité aux Paris & pronos (dont la ligue Loup Garou)
create table if not exists public.game_masters (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.game_masters enable row level security;
drop policy if exists "game masters self" on public.game_masters;
create policy "game masters self" on public.game_masters for select using (user_id = auth.uid());
revoke all on public.game_masters from anon;
create or replace function public.is_game_master() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin() or exists (select 1 from public.game_masters where user_id = auth.uid());
$$;
-- rôle du compte connecté : 'admin' (tout Organiser), 'games' (Paris & pronos seulement) ou null
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select case when public.is_admin() then 'admin'
              when exists (select 1 from public.game_masters where user_id = auth.uid()) then 'games' end;
$$;
grant execute on function public.is_game_master() to anon, authenticated;
grant execute on function public.my_role() to anon, authenticated;

-- prénom normalisé : minuscules, sans accents ni ponctuation, espaces réduits
create or replace function public.leone_name_key(p text) returns text
language sql immutable as $$
  select trim(regexp_replace(regexp_replace(
           lower(translate(coalesce(p, ''),
             'àâäáãåçéèêëíìîïñóòôöõúùûüýÿÀÂÄÁÃÅÇÉÈÊËÍÌÎÏÑÓÒÔÖÕÚÙÛÜÝ',
             'aaaaaaceeeeiiiinooooouuuuyyAAAAAACEEEEIIIINOOOOOUUUUY')),
           '[^a-z0-9 ]', '', 'g'), '\s+', ' ', 'g'));
$$;

create or replace function public.leone_hash(p text) returns text
language sql immutable as $$
  select encode(sha256(convert_to(p, 'UTF8')), 'hex');
$$;

-- heure de fin (heure de Paris ; 3 h après le début si pas de fin)
create or replace function public.leone_event_end(d jsonb) returns timestamptz
language sql immutable as $$
  select coalesce(
    nullif(d->>'end', '')::timestamp,
    (d->>'start')::timestamp + interval '3 hours'
  ) at time zone 'Europe/Paris';
$$;

create or replace function public.leone_client_ip_hash() returns text
language plpgsql stable as $$
declare
  h json;
  ip text;
begin
  begin
    h := current_setting('request.headers', true)::json;
  exception when others then
    return null;
  end;
  ip := split_part(coalesce(h->>'x-forwarded-for', h->>'x-real-ip', ''), ',', 1);
  if ip = '' then return null; end if;
  return public.leone_hash('leone-ip:' || trim(ip));
end;
$$;

-- ---------- RLS ----------
alter table public.events    enable row level security;
alter table public.responses enable row level security;
alter table public.admins    enable row level security;

-- nettoyage des anciennes politiques (version précédente, trop permissive)
drop policy if exists "events read"       on public.events;
drop policy if exists "events write"      on public.events;
drop policy if exists "events update"     on public.events;
drop policy if exists "events delete"     on public.events;
drop policy if exists "responses read"    on public.responses;
drop policy if exists "responses insert"  on public.responses;
drop policy if exists "responses delete"  on public.responses;
drop policy if exists "events admin"      on public.events;
drop policy if exists "responses admin"   on public.responses;
drop policy if exists "admins self"       on public.admins;

create policy "events read"      on public.events    for select using (true);
create policy "events admin"     on public.events    for all    using (public.is_admin()) with check (public.is_admin());
create policy "responses admin"  on public.responses for all    using (public.is_admin()) with check (public.is_admin());
create policy "admins self"      on public.admins    for select using (user_id = auth.uid());

revoke all on public.responses from anon;
revoke all on public.admins from anon;

-- ---------- Résumé public d'un événement ----------
create or replace function public.public_event_stats(p_event_id text default null)
returns table (event_id text, headcount int, replies int, brought jsonb, attendees jsonb)
language sql stable security definer set search_path = public as $$
  select e.id,
    coalesce((select sum(1 + r.guests) from responses r where r.event_id = e.id and r.status = 'yes'), 0)::int,
    (select count(*) from responses r where r.event_id = e.id)::int,
    coalesce((
      select jsonb_object_agg(k, total) from (
        select it.key as k, sum((it.value)::int) as total
        from responses r, jsonb_each_text(r.items) it
        where r.event_id = e.id and r.status <> 'no'
        group by it.key
      ) s
    ), '{}'::jsonb),
    coalesce((
      select jsonb_agg(jsonb_build_object(
               'name',   null::text,  -- site public : les prénoms ne sont jamais affichés (seuls les organisateurs les voient)
               'status', r.status,
               'guests', r.guests,
               'items',  case when r.status <> 'no' then r.items else '{}'::jsonb end,
               'other',  case when r.status <> 'no' then r.other else '' end,
               -- 🎵 playlist collaborative : seulement la chanson proposée (jamais qui l'a proposée)
               'song',   case when r.status <> 'no' and coalesce((e.data->>'playlist')::boolean, false) then nullif(r.answers->>'song', '') end
             ) order by r.created_at desc)
      from responses r where r.event_id = e.id
    ), '[]'::jsonb)
  from events e
  where p_event_id is null or e.id = p_event_id;
$$;

-- ---------- Ma réponse (retrouvée grâce au secret de l'appareil) ----------
-- Site public : plus aucun prénom affiché publiquement (recommandation de confidentialité)
update public.responses set show_name = false where show_name;

create or replace function public.my_response(p_event_id text, p_device text)
returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'id', r.id, 'eventId', r.event_id, 'name', r.name, 'showName', r.show_name,
    'status', r.status, 'guests', r.guests, 'items', r.items, 'other', r.other,
    'answers', r.answers, 'message', r.message, 'createdAt', r.created_at, 'updatedAt', r.updated_at)
  from responses r
  where r.event_id = p_event_id
    and length(coalesce(p_device, '')) between 32 and 128
    and r.device_hash = public.leone_hash(p_device);
$$;

-- ---------- Envoyer / modifier sa réponse ----------
-- Erreurs renvoyées (champ "message") :
--   INVALID, EVENT_NOT_FOUND, EVENT_CLOSED, ALREADY_ANSWERED,
--   NAME_TAKEN, FULL, RATE_LIMIT, NOT_FOUND
create or replace function public.submit_response(
  p_event_id text, p_device text, p_name text, p_show_name boolean,
  p_status text, p_guests int, p_items jsonb, p_other text,
  p_answers jsonb, p_message text, p_lang text, p_update boolean default false
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  ev        jsonb;
  dev_hash  text;
  ip        text;
  nkey      text;
  clean_items   jsonb := '{}'::jsonb;
  clean_answers jsonb := '{}'::jsonb;
  k text; v text; q int;
  existing  responses%rowtype;
  taken     int;
  cap       int;
  g         int := coalesce(p_guests, 0);
  rid       uuid;
begin
  -- appareil
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  dev_hash := public.leone_hash(p_device);

  -- événement
  select data into ev from events where id = p_event_id;
  if ev is null then raise exception 'EVENT_NOT_FOUND'; end if;
  if public.leone_event_end(ev) < now() then raise exception 'EVENT_CLOSED'; end if;
  -- événement « juste pour info » : pas d'inscription
  if lower(coalesce(ev->>'infoOnly', 'false')) = 'true' then raise exception 'EVENT_CLOSED'; end if;

  -- champs
  p_name := trim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
  nkey := public.leone_name_key(p_name);
  if length(p_name) not between 1 and 40 or nkey = '' then raise exception 'INVALID'; end if;
  if p_status not in ('yes', 'maybe', 'no') then raise exception 'INVALID'; end if;
  if g < 0 or g > 10 then raise exception 'INVALID'; end if;
  if coalesce((ev->>'allowGuests')::boolean, false) = false or p_status = 'no' then g := 0; end if;
  p_other   := left(trim(coalesce(p_other, '')), 120);
  p_message := left(trim(coalesce(p_message, '')), 300);
  if p_lang not in ('fr', 'en') then p_lang := 'fr'; end if;

  -- objets : uniquement ceux de l'événement, quantités 1..20
  if p_status <> 'no' and jsonb_typeof(p_items) = 'object' then
    for k, v in select * from jsonb_each_text(p_items) loop
      if not exists (select 1 from jsonb_array_elements(coalesce(ev->'items', '[]'::jsonb)) it where it->>'id' = k) then
        raise exception 'INVALID';
      end if;
      if v !~ '^\d{1,2}$' then raise exception 'INVALID'; end if;
      q := v::int;
      if q > 20 then raise exception 'INVALID'; end if;
      if q > 0 then clean_items := clean_items || jsonb_build_object(k, q); end if;
    end loop;
  end if;
  if p_status = 'no' then p_other := ''; end if;

  -- réponses aux questions : uniquement les questions de l'événement
  if jsonb_typeof(p_answers) = 'object' then
    for k, v in select * from jsonb_each_text(p_answers) loop
      if exists (select 1 from jsonb_array_elements(coalesce(ev->'questions', '[]'::jsonb)) qq where qq->>'id' = k)
         and length(trim(v)) > 0 then
        clean_answers := clean_answers || jsonb_build_object(k, left(trim(v), 200));
      end if;
    end loop;
  end if;

  select * into existing from responses where event_id = p_event_id and device_hash = dev_hash;

  if p_update then
    if existing.id is null then raise exception 'NOT_FOUND'; end if;
  else
    if existing.id is not null then raise exception 'ALREADY_ANSWERED'; end if;
    -- limite : 15 réponses / 10 min depuis une même connexion
    ip := public.leone_client_ip_hash();
    if ip is not null and (select count(*) from responses
        where ip_hash = ip and created_at > now() - interval '10 minutes') >= 15 then
      raise exception 'RATE_LIMIT';
    end if;
  end if;

  -- prénom déjà utilisé par quelqu'un d'autre
  if exists (select 1 from responses where event_id = p_event_id and name_key = nkey
             and (existing.id is null or id <> existing.id)) then
    raise exception 'NAME_TAKEN';
  end if;

  -- places max
  cap := coalesce(nullif(ev->>'capacity', '')::int, 0);
  if cap > 0 and p_status = 'yes' then
    select coalesce(sum(1 + guests), 0) into taken from responses
      where event_id = p_event_id and status = 'yes' and (existing.id is null or id <> existing.id);
    if taken + 1 + g > cap then raise exception 'FULL'; end if;
  end if;

  if p_update then
    update responses set name = p_name, name_key = nkey, show_name = false,
      status = p_status, guests = g, items = clean_items, other = p_other, answers = clean_answers,
      message = p_message, lang = p_lang, updated_at = now()
    where id = existing.id
    returning id into rid;
  else
    insert into responses (event_id, name, name_key, show_name, status, guests, items, other,
                           answers, message, lang, device_hash, ip_hash)
    values (p_event_id, p_name, nkey, false, p_status, g, clean_items, p_other,
            clean_answers, p_message, p_lang, dev_hash, ip)
    returning id into rid;
  end if;

  return jsonb_build_object('id', rid);
exception
  when unique_violation then
    -- course entre deux envois simultanés
    raise exception 'ALREADY_ANSWERED';
end;
$$;

-- ---------- Droits ----------
revoke all on function public.public_event_stats(text) from public;
revoke all on function public.my_response(text, text) from public;
revoke all on function public.submit_response(text, text, text, boolean, text, int, jsonb, text, jsonb, text, text, boolean) from public;
revoke all on function public.leone_client_ip_hash() from public;
grant execute on function public.public_event_stats(text) to anon, authenticated;
grant execute on function public.my_response(text, text) to anon, authenticated;
grant execute on function public.submit_response(text, text, text, boolean, text, int, jsonb, text, jsonb, text, text, boolean) to anon, authenticated;
grant execute on function public.is_admin() to anon, authenticated;

-- =============================================================
-- PROPOSITIONS D'ÉVÉNEMENTS (envoyées par les résidents)
-- Visibles uniquement par les organisateurs.
-- =============================================================
create table if not exists public.proposals (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (length(title) between 3 and 80),
  description  text not null default '' check (length(description) <= 1000),
  when_text    text not null default '' check (length(when_text) <= 80),
  needs        text not null default '' check (length(needs) <= 300),
  name         text not null default '' check (length(name) <= 40),
  lang         text not null default 'fr' check (lang in ('fr', 'en')),
  status       text not null default 'new' check (status in ('new', 'accepted', 'rejected')),
  device_hash  text not null,
  ip_hash      text,
  created_at   timestamptz not null default now()
);
create index if not exists proposals_device_idx on public.proposals(device_hash, created_at);
-- 💬 Boîte à idées : réponse des organisateurs, visible par tous
alter table public.proposals add column if not exists reply text check (reply is null or length(reply) <= 400);
alter table public.proposals add column if not exists replied_at timestamptz;
alter table public.proposals enable row level security;
drop policy if exists "proposals admin" on public.proposals;
create policy "proposals admin" on public.proposals for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.proposals from anon;

-- Erreurs : INVALID, RATE_LIMIT
create or replace function public.submit_proposal(
  p_device text, p_title text, p_description text, p_when text, p_needs text, p_name text, p_lang text
) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  dev_hash text;
  ip text;
  rid uuid;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  dev_hash := public.leone_hash(p_device);
  p_title := trim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g'));
  if length(p_title) not between 3 and 80 then raise exception 'INVALID'; end if;
  -- 3 propositions / 24 h par appareil, 10 / heure par connexion
  if (select count(*) from proposals where device_hash = dev_hash and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'RATE_LIMIT';
  end if;
  ip := public.leone_client_ip_hash();
  if ip is not null and (select count(*) from proposals where ip_hash = ip and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'RATE_LIMIT';
  end if;
  insert into proposals (title, description, when_text, needs, name, lang, device_hash, ip_hash)
  values (p_title,
          left(trim(coalesce(p_description, '')), 1000),
          left(trim(coalesce(p_when, '')), 80),
          left(trim(coalesce(p_needs, '')), 300),
          left(trim(coalesce(p_name, '')), 40),
          case when p_lang = 'en' then 'en' else 'fr' end,
          dev_hash, ip)
  returning id into rid;
  return jsonb_build_object('id', rid);
end;
$$;
-- ---------- Votes 👍 / 👎 sur les idées ----------
-- Un vote par appareil et par idée (empreinte du secret de l'appareil, comme pour les réponses).
create table if not exists public.proposal_votes (
  proposal_id  uuid not null references public.proposals(id) on delete cascade,
  device_hash  text not null,
  value        smallint not null check (value in (-1, 1)),
  ip_hash      text,
  created_at   timestamptz not null default now(),
  primary key (proposal_id, device_hash)
);
create index if not exists proposal_votes_ip_idx on public.proposal_votes(ip_hash, created_at);
-- Qui a voté (visible par les organisateurs seulement) : type d'appareil et adresse IP.
-- L'IP en clair est effacée au bout de 30 jours (l'empreinte anti-abus reste).
alter table public.proposal_votes add column if not exists ip text;
alter table public.proposal_votes add column if not exists device_label text;
alter table public.proposal_votes drop constraint if exists proposal_votes_label_ok;
alter table public.proposal_votes add constraint proposal_votes_label_ok
  check ((ip is null or length(ip) <= 45) and (device_label is null or length(device_label) <= 80));
alter table public.proposal_votes enable row level security;
drop policy if exists "proposal votes admin" on public.proposal_votes;
create policy "proposal votes admin" on public.proposal_votes for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.proposal_votes from anon;

-- Liste publique des idées déjà proposées (sans prénom ni besoins), avec les votes.
-- Les propositions refusées ou supprimées par un organisateur disparaissent.
drop function if exists public.public_proposals();
drop function if exists public.public_proposals(text);
create function public.public_proposals(p_device text default null)
returns table (id uuid, title text, description text, status text, created_at timestamptz,
               likes int, dislikes int, my_vote int, reply text, replied_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.title, left(p.description, 200), p.status, p.created_at,
    (select count(*) from proposal_votes v where v.proposal_id = p.id and v.value = 1)::int,
    (select count(*) from proposal_votes v where v.proposal_id = p.id and v.value = -1)::int,
    coalesce((select v.value from proposal_votes v where v.proposal_id = p.id
              and p_device ~ '^[0-9a-f]{32,128}$' and v.device_hash = public.leone_hash(p_device)), 0)::int,
    p.reply, p.replied_at
  from proposals p
  where p.status in ('new', 'accepted')
  order by (p.status = 'accepted') desc,
    ((select coalesce(sum(v.value), 0) from proposal_votes v where v.proposal_id = p.id)) desc,
    p.created_at desc
  limit 60;
$$;
revoke all on function public.public_proposals(text) from public;
grant execute on function public.public_proposals(text) to anon, authenticated;

-- Adresse IP en clair de la requête (pour les votes, visible par les organisateurs seulement).
create or replace function public.leone_client_ip() returns text
language plpgsql stable as $$
declare
  h json;
  ip text;
begin
  begin
    h := current_setting('request.headers', true)::json;
  exception when others then
    return null;
  end;
  ip := trim(split_part(coalesce(h->>'x-forwarded-for', h->>'x-real-ip', ''), ',', 1));
  if ip = '' or ip !~ '^[0-9A-Fa-f:.]{2,45}$' then return null; end if;
  return ip;
end;
$$;
revoke all on function public.leone_client_ip() from public;

-- Voter : 1 = 👍, -1 = 👎, 0 = retirer son vote. Erreurs : INVALID, NOT_FOUND, RATE_LIMIT
-- p_label : type d'appareil calculé par le navigateur (ex. « iPhone · iOS 18 · Safari »).
drop function if exists public.vote_proposal(uuid, text, int);
create or replace function public.vote_proposal(p_id uuid, p_device text, p_value int, p_label text default null)
returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  dev_hash text;
  ip_h text;
  label text;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or p_value not in (-1, 0, 1) then
    raise exception 'INVALID';
  end if;
  if not exists (select 1 from proposals where id = p_id and status in ('new', 'accepted')) then
    raise exception 'NOT_FOUND';
  end if;
  dev_hash := public.leone_hash(p_device);
  label := nullif(left(trim(regexp_replace(coalesce(p_label, ''), '[^[:alnum:][:space:]·._()/+,-]', '', 'g')), 80), '');
  -- l'IP en clair n'est gardée que 30 jours
  update proposal_votes set ip = null where ip is not null and created_at < now() - interval '30 days';
  -- limite : 120 votes / 10 min depuis une même connexion
  ip_h := public.leone_client_ip_hash();
  if ip_h is not null and (select count(*) from proposal_votes
      where ip_hash = ip_h and created_at > now() - interval '10 minutes') >= 120 then
    raise exception 'RATE_LIMIT';
  end if;
  if p_value = 0 then
    delete from proposal_votes where proposal_id = p_id and device_hash = dev_hash;
  else
    insert into proposal_votes (proposal_id, device_hash, value, ip_hash, ip, device_label)
    values (p_id, dev_hash, p_value, ip_h, public.leone_client_ip(), label)
    on conflict (proposal_id, device_hash) do update set value = excluded.value, created_at = now(),
      ip_hash = excluded.ip_hash, ip = excluded.ip, device_label = coalesce(excluded.device_label, proposal_votes.device_label);
  end if;
  return jsonb_build_object(
    'likes', (select count(*) from proposal_votes where proposal_id = p_id and value = 1),
    'dislikes', (select count(*) from proposal_votes where proposal_id = p_id and value = -1),
    'my_vote', p_value);
end;
$$;
revoke all on function public.vote_proposal(uuid, text, int, text) from public;
grant execute on function public.vote_proposal(uuid, text, int, text) to anon, authenticated;

revoke all on function public.submit_proposal(text, text, text, text, text, text, text) from public;
grant execute on function public.submit_proposal(text, text, text, text, text, text, text) to anon, authenticated;

-- =============================================================
-- POT COMMUN
-- Le site n'encaisse rien lui-même : il renvoie vers la cagnotte
-- (HelloAsso, Lydia…) et affiche une comptabilité transparente
-- tenue par les organisateurs (entrées / dépenses, sans nom de donateur).
-- =============================================================
create table if not exists public.settings (
  key         text primary key,
  data        jsonb not null default '{}'::jsonb,
  updated_at  timestamptz not null default now(),
  -- lien de cagnotte : vide ou https:// uniquement
  constraint settings_pot_url check (
    key <> 'pot' or coalesce(data->>'url', '') = '' or (data->>'url') ~ '^https://[^\s"<>]+$'
  )
);
alter table public.settings enable row level security;
drop policy if exists "settings read"  on public.settings;
drop policy if exists "settings admin" on public.settings;
-- « hub_links » (adresses du hub) : organisateurs seulement, grâce à la règle « settings admin »
create policy "settings read"  on public.settings for select using (key <> 'hub_links');
create policy "settings admin" on public.settings for all using (public.is_admin()) with check (public.is_admin());
insert into public.settings (key, data)
values ('pot', '{"url": "https://revolut.me/kvin7qt5u", "goal": 0, "description": "", "description_en": ""}'::jsonb)
on conflict (key) do nothing;

create table if not exists public.pot_entries (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('in', 'out')),
  amount_cents  int  not null check (amount_cents > 0 and amount_cents <= 10000000),
  label         text not null check (length(label) between 1 and 120),
  label_en      text not null default '' check (length(label_en) <= 120),
  entry_date    date not null default current_date,
  event_id      text references public.events(id) on delete set null,
  created_at    timestamptz not null default now()
);
alter table public.pot_entries enable row level security;
drop policy if exists "pot read"  on public.pot_entries;
drop policy if exists "pot admin" on public.pot_entries;
create policy "pot read"  on public.pot_entries for select using (true);
create policy "pot admin" on public.pot_entries for all using (public.is_admin()) with check (public.is_admin());

-- Lien de cagnotte par défaut (Revolut de l'organisateur), seulement s'il n'y en a pas déjà un
update public.settings
   set data = jsonb_set(data, '{url}', '"https://revolut.me/kvin7qt5u"')
 where key = 'pot' and coalesce(data->>'url', '') = '';

-- =============================================================
-- TICKETS DE CAISSE (preuves d'achat)
-- Photos stockées dans le bucket public "receipts" (Supabase Storage).
-- Lecture publique (transparence), envoi / suppression : organisateurs.
-- Le site ré-encode les photos en JPEG avant l'envoi (métadonnées GPS supprimées).
-- =============================================================
alter table public.pot_entries add column if not exists receipt_path text;
alter table public.pot_entries drop constraint if exists pot_entries_receipt_path_check;
alter table public.pot_entries add constraint pot_entries_receipt_path_check
  check (receipt_path is null or receipt_path ~ '^[0-9]{4}/[0-9a-f-]{36}\.jpg$');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('receipts', 'receipts', true, 3145728, array['image/jpeg'])
on conflict (id) do update
  set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];

drop policy if exists "receipts admin insert" on storage.objects;
drop policy if exists "receipts admin update" on storage.objects;
drop policy if exists "receipts admin delete" on storage.objects;
create policy "receipts admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'receipts' and public.is_admin());
create policy "receipts admin update" on storage.objects for update to authenticated
  using (bucket_id = 'receipts' and public.is_admin());
create policy "receipts admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'receipts' and public.is_admin());

-- =============================================================
-- INVENTAIRE (frigo, tiroir, lave-vaisselle…)
-- Lecture publique, modification réservée aux organisateurs.
-- =============================================================
create table if not exists public.inventory_groups (
  id          text primary key check (id ~ '^[a-z0-9-]{1,40}$'),
  name        text not null check (length(name) between 1 and 40),
  name_en     text not null default '' check (length(name_en) <= 40),
  emoji       text not null default '📦' check (length(emoji) <= 8),
  sort        int  not null default 0,
  created_at  timestamptz not null default now()
);
create table if not exists public.inventory_items (
  id          uuid primary key default gen_random_uuid(),
  group_id    text not null references public.inventory_groups(id) on delete cascade,
  name        text not null check (length(name) between 1 and 60),
  name_en     text not null default '' check (length(name_en) <= 60),
  qty         int  not null default 1 check (qty between 0 and 999),
  updated_at  timestamptz not null default now()
);
create index if not exists inventory_items_group_idx on public.inventory_items(group_id);
alter table public.inventory_groups enable row level security;
alter table public.inventory_items  enable row level security;
drop policy if exists "inventory groups read"  on public.inventory_groups;
drop policy if exists "inventory groups admin" on public.inventory_groups;
drop policy if exists "inventory items read"   on public.inventory_items;
drop policy if exists "inventory items admin"  on public.inventory_items;
create policy "inventory groups read"  on public.inventory_groups for select using (true);
create policy "inventory groups admin" on public.inventory_groups for all using (public.is_admin()) with check (public.is_admin());
create policy "inventory items read"   on public.inventory_items  for select using (true);
create policy "inventory items admin"  on public.inventory_items  for all using (public.is_admin()) with check (public.is_admin());

insert into public.inventory_groups (id, name, name_en, emoji, sort) values
  ('frigo', 'Frigo', 'Fridge', '🧊', 1),
  ('tiroir', 'Tiroir', 'Drawer', '🗄️', 2),
  ('lave-vaisselle', 'Lave-vaisselle', 'Dishwasher', '🍽️', 3)
on conflict (id) do nothing;

-- =============================================================
-- INFORMATIONS (messages permanents et pop-up pour les résidents)
-- Le public ne voit que les messages en cours (début passé, fin non atteinte).
-- =============================================================
create table if not exists public.announcements (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null default 'permanent' check (kind in ('permanent', 'popup')),
  important   boolean not null default false,
  title       text not null check (length(title) between 1 and 100),
  title_en    text not null default '' check (length(title_en) <= 100),
  body        text not null default '' check (length(body) <= 2000),
  body_en     text not null default '' check (length(body_en) <= 2000),
  starts_at   timestamptz not null default now(),
  ends_at     timestamptz,
  created_at  timestamptz not null default now(),
  constraint announcements_dates check (ends_at is null or ends_at > starts_at)
);
alter table public.announcements enable row level security;
drop policy if exists "announcements read"  on public.announcements;
drop policy if exists "announcements admin" on public.announcements;
create policy "announcements read" on public.announcements for select
  using (starts_at <= now() and (ends_at is null or ends_at > now()));
create policy "announcements admin" on public.announcements for all using (public.is_admin()) with check (public.is_admin());


-- =============================================================
-- MODE D'EMPLOI (articles rédigés par les organisateurs, avec photos)
-- Lecture publique des articles publiés ; écriture réservée aux organisateurs.
-- =============================================================
-- photos : liste de {path, caption, caption_en} ; path = image du site (img/guide/…)
-- ou photo envoyée dans le stockage « guide » (AAAA/uuid.jpg)
create or replace function public.leone_valid_photos(p jsonb) returns boolean
language sql immutable as $$
  select jsonb_typeof(p) = 'array' and jsonb_array_length(p) <= 12 and coalesce((
    select bool_and(
      jsonb_typeof(e) = 'object'
      and (e->>'path') ~ '^(img/guide/[a-z0-9._-]+|[0-9]{4}/[0-9a-f-]{36}\.jpg)$'
      and length(coalesce(e->>'caption', '')) <= 200
      and length(coalesce(e->>'caption_en', '')) <= 200)
    from jsonb_array_elements(p) e), true);
$$;

create table if not exists public.guide_articles (
  id          uuid primary key default gen_random_uuid(),
  emoji       text not null default '📘' check (length(emoji) <= 8),
  title       text not null check (length(title) between 1 and 100),
  title_en    text not null default '' check (length(title_en) <= 100),
  body        text not null default '' check (length(body) <= 10000),
  body_en     text not null default '' check (length(body_en) <= 10000),
  photos      jsonb not null default '[]'::jsonb check (public.leone_valid_photos(photos)),
  sort        int  not null default 0,
  published   boolean not null default true,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.guide_articles enable row level security;
drop policy if exists "guide read"  on public.guide_articles;
drop policy if exists "guide admin" on public.guide_articles;
create policy "guide read"  on public.guide_articles for select using (published);
create policy "guide admin" on public.guide_articles for all using (public.is_admin()) with check (public.is_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('guide', 'guide', true, 3145728, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];
drop policy if exists "guide photos admin insert" on storage.objects;
drop policy if exists "guide photos admin update" on storage.objects;
drop policy if exists "guide photos admin delete" on storage.objects;
create policy "guide photos admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'guide' and public.is_admin());
create policy "guide photos admin update" on storage.objects for update to authenticated
  using (bucket_id = 'guide' and public.is_admin());
create policy "guide photos admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'guide' and public.is_admin());

-- Premier article : le chauffage au sol (créé une seule fois, modifiable ensuite dans Organiser)
insert into public.guide_articles (id, emoji, title, title_en, body, body_en, photos, sort)
values ('9e1f0c2a-6b1d-4c55-9a51-0c1e5e0a7a01', '🌡️', 'Chauffage au sol : le thermostat', 'Underfloor heating: the thermostat',
  $g$Le chauffage au sol de la résidence est activé. La température se règle avec le **thermostat de ton logement**.

## La règle d'or : laisse la molette sur AUTO
En position **AUTO**, le thermostat chauffe tout seul : **confort** la journée, **économie** la nuit. Tu n'as rien d'autre à faire.

## Régler ta température de confort
1. Tourne la molette sur **☀ (Confort)**.
2. Règle la température avec les touches **+** et **−** (de 10 à 30 °C, 19 °C par défaut), puis valide.
3. Remets la molette sur **AUTO**.

## Les positions de la molette
[photo 1]
- **AUTO** : suit le programme (position normale)
- **☀ Soleil** : confort en continu
- **☾ Lune** : économie en continu
- **❄ Flocon** : hors-gel (7 °C)
- **⏻ Arrêt** : chauffage coupé (été)
- **🕓 PROG** : heure et programme réglés par le gestionnaire, **n'y touche pas**

## Lire l'écran
[photo 2]
1. **Heure**
2. **☀ Soleil** : période confort en cours. **☾ Lune** : période économie.
3. **Petite flamme** (ou « ON ») : le chauffage tourne. Éteinte ? C'est normal, la température demandée est atteinte.
4. **Barre du bas** : le programme de la journée, de 0 h à 24 h.
5. **Chiffres 1 à 7** : le jour de la semaine (1 = lundi).
6. **Boutons** : 🧳 mode absence · ⏳ température temporaire (de 30 min à 72 h) · bouton HEAT/COOL, ne pas toucher · **i** pour passer de la température de la pièce à la température demandée.

## Bon à savoir
> Le chauffage collectif est réglé à **19 °C maximum**, comme l'impose la réglementation. Mettre le thermostat plus haut ne chauffe ni plus vite ni plus fort.

Après la mise en route, la température met un peu de temps à s'installer. Si au bout de **48 heures** la température de ton logement n'a pas changé, contacte le gestionnaire de la résidence.$g$,
  $g$Underfloor heating is now on in the residence. You set the temperature with the **thermostat in your apartment**.

## The golden rule: leave the dial on AUTO
On **AUTO**, the thermostat does everything by itself: **comfort** during the day, **eco** at night. You don't need to do anything else.

## Set your comfort temperature
1. Turn the dial to **☀ (Comfort)**.
2. Set the temperature with the **+** and **−** buttons (10 to 30 °C, 19 °C by default), then confirm.
3. Turn the dial back to **AUTO**.

## Dial positions
[photo 1]
- **AUTO**: follows the schedule (normal position)
- **☀ Sun**: comfort all the time
- **☾ Moon**: eco all the time
- **❄ Snowflake**: frost protection (7 °C)
- **⏻ Off**: heating off (summer)
- **🕓 PROG**: clock and schedule set by the building manager, **please don't change**

## Reading the screen
[photo 2]
1. **Clock**
2. **☀ Sun**: comfort period. **☾ Moon**: eco period.
3. **Small flame** (or “ON”): the heating is running. Off? That's normal, the requested temperature has been reached.
4. **Bottom bar**: today's schedule, from 0 h to 24 h.
5. **Numbers 1 to 7**: day of the week (1 = Monday).
6. **Buttons**: 🧳 away mode · ⏳ temporary temperature (30 min to 72 h) · HEAT/COOL button, don't touch · **i** to switch between room temperature and requested temperature.

## Good to know
> The central heating supply is capped at **19 °C**, the maximum allowed by French regulations. Setting the thermostat higher won't heat faster or warmer.

After start-up, the temperature takes a little while to settle. If after **48 hours** your apartment's temperature hasn't changed, contact the building manager.$g$,
  $g$[{"path": "img/guide/thermostat-molette.jpg", "caption": "La molette du thermostat", "caption_en": "The thermostat dial"}, {"path": "img/guide/thermostat-ecran.jpg", "caption": "L'écran du thermostat (repères 1 à 6)", "caption_en": "The thermostat screen (markers 1 to 6)"}]$g$::jsonb, 1)
on conflict (id) do nothing;

-- =============================================================
-- ENVOIS DE PHOTOS PAR LES RÉSIDENTS (galerie, signalements, annonces)
-- Stockage public « uploads » : JPEG ré-encodé par le site, 3 Mo max,
-- noms aléatoires imprévisibles, plafond global d'envois par heure.
-- Une photo n'apparaît sur le site qu'une fois rattachée par une fonction contrôlée
-- (et, pour la galerie, validée par un organisateur).
-- =============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('uploads', 'uploads', true, 3145728, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 3145728, allowed_mime_types = array['image/jpeg'];

create or replace function public.leone_upload_allowed(p_name text) returns boolean
language sql stable security definer set search_path = public, storage as $$
  select coalesce(p_name, '') ~ '^(gallery|reports|ads)/[0-9]{4}/[0-9a-f-]{36}\.jpg$'
     and (select count(*) from storage.objects
          where bucket_id = 'uploads' and created_at > now() - interval '1 hour') < 80;
$$;
create or replace function public.leone_upload_exists(p_name text) returns boolean
language sql stable security definer set search_path = public, storage as $$
  select exists (select 1 from storage.objects where bucket_id = 'uploads' and name = p_name);
$$;
drop policy if exists "uploads public insert" on storage.objects;
drop policy if exists "uploads admin delete" on storage.objects;
create policy "uploads public insert" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'uploads' and public.leone_upload_allowed(name));
create policy "uploads admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'uploads' and public.is_admin());

-- =============================================================
-- GALERIE PHOTOS DES ÉVÉNEMENTS (validées par un organisateur)
-- =============================================================
create table if not exists public.event_photos (
  id          uuid primary key default gen_random_uuid(),
  event_id    text not null references public.events(id) on delete cascade,
  path        text not null unique check (path ~ '^gallery/[0-9]{4}/[0-9a-f-]{36}\.jpg$'),
  caption     text not null default '' check (length(caption) <= 140),
  status      text not null default 'pending' check (status in ('pending', 'approved')),
  device_hash text not null,
  ip_hash     text,
  created_at  timestamptz not null default now()
);
create index if not exists event_photos_event_idx on public.event_photos(event_id, status);
alter table public.event_photos enable row level security;
drop policy if exists "event photos admin" on public.event_photos;
create policy "event photos admin" on public.event_photos for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.event_photos from anon;

create or replace function public.public_photos(p_event_id text)
returns table (id uuid, path text, caption text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.path, p.caption, p.created_at from event_photos p
  where p.event_id = p_event_id and p.status = 'approved' order by p.created_at;
$$;

-- Erreurs : INVALID, EVENT_NOT_FOUND, NOT_STARTED, RATE_LIMIT
create or replace function public.submit_photo(p_event_id text, p_device text, p_path text, p_caption text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; ev jsonb; rid uuid;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  if coalesce(p_path, '') !~ '^gallery/[0-9]{4}/[0-9a-f-]{36}\.jpg$' or not public.leone_upload_exists(p_path) then raise exception 'INVALID'; end if;
  select data into ev from events where id = p_event_id;
  if ev is null then raise exception 'EVENT_NOT_FOUND'; end if;
  if ((ev->>'start')::timestamp at time zone 'Europe/Paris') > now() then raise exception 'NOT_STARTED'; end if;
  dev := public.leone_hash(p_device);
  if (select count(*) from event_photos where device_hash = dev and created_at > now() - interval '24 hours') >= 15 then
    raise exception 'RATE_LIMIT';
  end if;
  insert into event_photos (event_id, path, caption, device_hash, ip_hash)
  values (p_event_id, p_path, left(trim(coalesce(p_caption, '')), 140), dev, public.leone_client_ip_hash())
  returning id into rid;
  return jsonb_build_object('id', rid);
end;
$$;

-- =============================================================
-- PETITES ANNONCES ENTRE VOISINS (publiées tout de suite, 30 jours)
-- L'auteur peut retirer son annonce depuis son appareil ; les organisateurs peuvent tout supprimer.
-- =============================================================
create table if not exists public.classifieds (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('lend', 'give', 'seek', 'help', 'ride', 'parcel', 'talent', 'thanks', 'food', 'study', 'outing', 'deal', 'cook', 'job', 'survey')),
  title       text not null check (length(title) between 3 and 80),
  body        text not null default '' check (length(body) <= 600),
  contact     text not null default '' check (length(contact) <= 80),
  name        text not null default '' check (length(name) <= 40),
  photo_path  text check (photo_path is null or photo_path ~ '^ads/[0-9]{4}/[0-9a-f-]{36}\.jpg$'),
  device_hash text not null,
  ip_hash     text,
  created_at  timestamptz not null default now(),
  expires_at  timestamptz not null default now() + interval '30 days'
);
alter table public.classifieds enable row level security;
-- 🚗 trajets & courses groupées, 📦 colis récupéré pour un voisin, 🔁 prêt d'objets suivi (emprunté par…)
alter table public.classifieds drop constraint if exists classifieds_kind_check;
alter table public.classifieds add constraint classifieds_kind_check check (kind in ('lend', 'give', 'seek', 'help', 'ride', 'parcel', 'talent', 'thanks', 'food', 'study', 'outing', 'deal', 'cook', 'job', 'survey'));
alter table public.classifieds add column if not exists when_at timestamptz;
alter table public.classifieds add column if not exists lent_to text check (lent_to is null or length(lent_to) <= 40);
alter table public.classifieds add column if not exists lent_at timestamptz;
-- 🙌 talents, 💛 mercis, 🥕 anti-gaspi, 📚 révisions, 🎟️ sorties, 💸 bons plans : lien facultatif (https)
alter table public.classifieds add column if not exists link text check (link is null or (length(link) <= 300 and link ~ '^https://'));
create table if not exists public.classified_joins (
  ad_id       uuid not null references public.classifieds(id) on delete cascade,
  device_hash text not null,
  created_at  timestamptz not null default now(),
  primary key (ad_id, device_hash)
);
alter table public.classified_joins enable row level security;
revoke all on public.classified_joins from anon, authenticated;
drop policy if exists "classifieds admin" on public.classifieds;
create policy "classifieds admin" on public.classifieds for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.classifieds from anon;

drop function if exists public.public_classifieds(text);
create function public.public_classifieds(p_device text default null)
returns table (id uuid, kind text, title text, body text, contact text, name text, photo_path text,
               created_at timestamptz, expires_at timestamptz, is_mine boolean,
               when_at timestamptz, lent_to text, lent_at timestamptz, joins int, joined boolean, link text)
language sql stable security definer set search_path = public as $$
  select c.id, c.kind, c.title, c.body, c.contact, c.name, c.photo_path, c.created_at, c.expires_at,
         (coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and c.device_hash = public.leone_hash(p_device)),
         c.when_at, c.lent_to, c.lent_at,
         (select count(*)::int from classified_joins j where j.ad_id = c.id),
         (coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and exists (select 1 from classified_joins j where j.ad_id = c.id and j.device_hash = public.leone_hash(p_device))),
         c.link
  from classifieds c where c.expires_at > now() order by c.created_at desc limit 200;
$$;

drop function if exists public.post_classified(text, text, text, text, text, text, text);
drop function if exists public.post_classified(text, text, text, text, text, text, text, timestamptz);
create or replace function public.post_classified(p_device text, p_kind text, p_title text, p_body text,
                                                  p_contact text, p_name text, p_photo text, p_when timestamptz default null,
                                                  p_link text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; ip text; rid uuid; v_exp timestamptz := now() + interval '30 days';
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  if p_kind not in ('lend', 'give', 'seek', 'help', 'ride', 'parcel', 'talent', 'thanks', 'food', 'study', 'outing', 'deal', 'cook', 'job', 'survey') then raise exception 'INVALID'; end if;
  if p_kind not in ('ride', 'study', 'outing', 'food', 'cook') or p_when < now() - interval '1 hour' or p_when > now() + interval '90 days' then p_when := null; end if;
  if p_kind = 'parcel' then v_exp := now() + interval '7 days'; end if;
  if p_kind = 'food' then v_exp := now() + interval '3 days'; end if;
  if p_kind = 'talent' then v_exp := now() + interval '180 days'; end if;
  if p_kind in ('deal', 'job') then v_exp := now() + interval '60 days'; end if;
  p_link := nullif(trim(coalesce(p_link, '')), '');
  if p_link is not null and (length(p_link) > 300 or p_link !~ '^https://[^[:space:]<>"]+$') then raise exception 'INVALID'; end if;
  if p_when is not null then v_exp := least(v_exp, p_when + interval '1 day'); end if;
  p_title := trim(regexp_replace(coalesce(p_title, ''), '\s+', ' ', 'g'));
  if length(p_title) not between 3 and 80 then raise exception 'INVALID'; end if;
  if p_photo is not null and p_photo <> '' and (p_photo !~ '^ads/[0-9]{4}/[0-9a-f-]{36}\.jpg$' or not public.leone_upload_exists(p_photo)) then
    raise exception 'INVALID';
  end if;
  dev := public.leone_hash(p_device);
  if (select count(*) from classifieds where device_hash = dev and created_at > now() - interval '24 hours') >= 3 then
    raise exception 'RATE_LIMIT';
  end if;
  ip := public.leone_client_ip_hash();
  if ip is not null and (select count(*) from classifieds where ip_hash = ip and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'RATE_LIMIT';
  end if;
  insert into classifieds (kind, title, body, contact, name, photo_path, device_hash, ip_hash, when_at, expires_at, link)
  values (p_kind, p_title, left(trim(coalesce(p_body, '')), 600), left(trim(coalesce(p_contact, '')), 80),
          left(trim(coalesce(p_name, '')), 40), nullif(p_photo, ''), dev, ip, p_when, v_exp, p_link)
  returning id into rid;
  return jsonb_build_object('id', rid);
end;
$$;

-- 🔁 Prêt d'objets : l'auteur indique à qui il l'a prêté (pseudo) ou qu'il est rendu (p_to vide)
create or replace function public.classified_lend(p_id uuid, p_device text, p_to text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  p_to := nullif(left(trim(regexp_replace(coalesce(p_to, ''), '\s+', ' ', 'g')), 40), '');
  update classifieds set lent_to = p_to, lent_at = case when p_to is null then null else now() end
   where id = p_id and kind = 'lend' and (device_hash = public.leone_hash(p_device) or public.is_admin());
  if not found then raise exception 'NOT_FOUND'; end if;
  return true;
end;
$$;

-- 🙋 « Je viens » sur un trajet / des courses groupées (un par appareil, recliquer retire)
create or replace function public.classified_join(p_id uuid, p_device text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; v_on boolean;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  if not exists (select 1 from classifieds where id = p_id and kind in ('ride', 'thanks', 'food', 'study', 'outing', 'talent', 'deal', 'cook', 'job', 'survey') and expires_at > now()) then raise exception 'NOT_FOUND'; end if;
  dev := public.leone_hash(p_device);
  delete from classified_joins where ad_id = p_id and device_hash = dev;
  v_on := not found;
  if v_on then
    if (select count(*) from classified_joins where ad_id = p_id) >= 50 then raise exception 'FULL'; end if;
    insert into classified_joins (ad_id, device_hash) values (p_id, dev);
  end if;
  return jsonb_build_object('joined', v_on, 'joins', (select count(*) from classified_joins where ad_id = p_id));
end;
$$;

create or replace function public.remove_classified(p_id uuid, p_device text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  delete from classifieds where id = p_id and device_hash = public.leone_hash(p_device);
  if not found then raise exception 'NOT_FOUND'; end if;
  return true;
end;
$$;

-- =============================================================
-- SIGNALEMENTS DE PROBLÈMES (suivi public, sans nom)
-- =============================================================
create table if not exists public.reports (
  id          uuid primary key default gen_random_uuid(),
  category    text not null check (category in ('electricity', 'water', 'heating', 'elevator', 'cleanliness', 'security', 'other')),
  location    text not null default '' check (length(location) <= 80),
  body        text not null check (length(body) between 5 and 800),
  name        text not null default '' check (length(name) <= 40),
  photo_path  text check (photo_path is null or photo_path ~ '^reports/[0-9]{4}/[0-9a-f-]{36}\.jpg$'),
  status      text not null default 'new' check (status in ('new', 'forwarded', 'fixed')),
  admin_note  text not null default '' check (length(admin_note) <= 300),
  hidden      boolean not null default false,
  device_hash text not null,
  ip_hash     text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.reports enable row level security;
drop policy if exists "reports admin" on public.reports;
create policy "reports admin" on public.reports for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.reports from anon;

-- Liste publique : ni nom ni empreinte ; les problèmes réparés restent visibles 14 jours
create or replace function public.public_reports()
returns table (id uuid, category text, location text, body text, photo_path text, status text,
               admin_note text, created_at timestamptz, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select r.id, r.category, r.location, r.body, r.photo_path, r.status, r.admin_note, r.created_at, r.updated_at
  from reports r
  where not r.hidden and (r.status <> 'fixed' or r.updated_at > now() - interval '14 days')
  order by (r.status = 'fixed'), r.created_at desc limit 100;
$$;

create or replace function public.submit_report(p_device text, p_category text, p_location text, p_body text,
                                                p_name text, p_photo text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; ip text; rid uuid;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  if p_category not in ('electricity', 'water', 'heating', 'elevator', 'cleanliness', 'security', 'other') then raise exception 'INVALID'; end if;
  p_body := trim(coalesce(p_body, ''));
  if length(p_body) not between 5 and 800 then raise exception 'INVALID'; end if;
  if p_photo is not null and p_photo <> '' and (p_photo !~ '^reports/[0-9]{4}/[0-9a-f-]{36}\.jpg$' or not public.leone_upload_exists(p_photo)) then
    raise exception 'INVALID';
  end if;
  dev := public.leone_hash(p_device);
  if (select count(*) from reports where device_hash = dev and created_at > now() - interval '24 hours') >= 5 then
    raise exception 'RATE_LIMIT';
  end if;
  ip := public.leone_client_ip_hash();
  if ip is not null and (select count(*) from reports where ip_hash = ip and created_at > now() - interval '1 hour') >= 15 then
    raise exception 'RATE_LIMIT';
  end if;
  insert into reports (category, location, body, name, photo_path, device_hash, ip_hash)
  values (p_category, left(trim(coalesce(p_location, '')), 80), p_body, left(trim(coalesce(p_name, '')), 40), nullif(p_photo, ''), dev, ip)
  returning id into rid;
  return jsonb_build_object('id', rid);
end;
$$;

-- =============================================================
-- SONDAGES (créés par les organisateurs, un vote par appareil)
-- =============================================================
create or replace function public.leone_valid_poll_options(p jsonb) returns boolean
language sql immutable as $$
  select jsonb_typeof(p) = 'array' and jsonb_array_length(p) between 2 and 8 and coalesce((
    select bool_and(jsonb_typeof(e) = 'object' and (e->>'id') ~ '^[a-z0-9]{1,12}$'
                    and length(coalesce(e->>'label', '')) between 1 and 80 and length(coalesce(e->>'label_en', '')) <= 80)
    from jsonb_array_elements(p) e), false);
$$;
create table if not exists public.polls (
  id          uuid primary key default gen_random_uuid(),
  question    text not null check (length(question) between 3 and 160),
  question_en text not null default '' check (length(question_en) <= 160),
  options     jsonb not null check (public.leone_valid_poll_options(options)),
  ends_at     timestamptz,
  published   boolean not null default true,
  created_at  timestamptz not null default now()
);
create table if not exists public.poll_votes (
  poll_id     uuid not null references public.polls(id) on delete cascade,
  device_hash text not null,
  option_id   text not null,
  ip_hash     text,
  created_at  timestamptz not null default now(),
  primary key (poll_id, device_hash)
);
create index if not exists poll_votes_ip_idx on public.poll_votes(ip_hash, created_at);
alter table public.polls enable row level security;
alter table public.poll_votes enable row level security;
drop policy if exists "polls admin" on public.polls;
drop policy if exists "poll votes admin" on public.poll_votes;
create policy "polls admin" on public.polls for all using (public.is_admin()) with check (public.is_admin());
create policy "poll votes admin" on public.poll_votes for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.polls from anon;
revoke all on public.poll_votes from anon;

create or replace function public.public_polls(p_device text default null)
returns table (id uuid, question text, question_en text, options jsonb, ends_at timestamptz, created_at timestamptz,
               counts jsonb, total int, my_choice text)
language sql stable security definer set search_path = public as $$
  select p.id, p.question, p.question_en, p.options, p.ends_at, p.created_at,
    coalesce((select jsonb_object_agg(option_id, n) from (select option_id, count(*) n from poll_votes v where v.poll_id = p.id group by option_id) s), '{}'::jsonb),
    (select count(*) from poll_votes v where v.poll_id = p.id)::int,
    (select v.option_id from poll_votes v where v.poll_id = p.id
       and coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and v.device_hash = public.leone_hash(p_device))
  from polls p where p.published
  order by (p.ends_at is not null and p.ends_at < now()), p.created_at desc limit 30;
$$;

-- Voter (p_option vide = retirer son vote). Erreurs : INVALID, NOT_FOUND, CLOSED, RATE_LIMIT
create or replace function public.vote_poll(p_id uuid, p_device text, p_option text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare pl polls%rowtype; dev text; ip text;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  select * into pl from polls where id = p_id and published;
  if pl.id is null then raise exception 'NOT_FOUND'; end if;
  if pl.ends_at is not null and pl.ends_at < now() then raise exception 'CLOSED'; end if;
  dev := public.leone_hash(p_device);
  if coalesce(p_option, '') = '' then
    delete from poll_votes where poll_id = p_id and device_hash = dev;
  else
    if not exists (select 1 from jsonb_array_elements(pl.options) e where e->>'id' = p_option) then raise exception 'INVALID'; end if;
    ip := public.leone_client_ip_hash();
    if ip is not null and (select count(*) from poll_votes where ip_hash = ip and created_at > now() - interval '10 minutes') >= 120 then
      raise exception 'RATE_LIMIT';
    end if;
    insert into poll_votes (poll_id, device_hash, option_id, ip_hash) values (p_id, dev, p_option, ip)
    on conflict (poll_id, device_hash) do update set option_id = excluded.option_id, created_at = now();
  end if;
  return jsonb_build_object('ok', true);
end;
$$;

-- =============================================================
-- NOTIFICATIONS (appli installée sur Android / iPhone)
-- Abonnements enregistrés par le site ; envoi par la fonction Supabase « notify »
-- (supabase/functions/notify), réservée aux organisateurs.
-- =============================================================
create table if not exists public.push_subscriptions (
  endpoint    text primary key,
  p256dh      text not null check (length(p256dh) between 20 and 200),
  auth        text not null check (length(auth) between 8 and 100),
  lang        text not null default 'fr' check (length(lang) <= 10),
  device_hash text not null,
  created_at  timestamptz not null default now()
);
-- adresse d'abonnement : https uniquement, 800 caractères max
alter table public.push_subscriptions drop constraint if exists push_subscriptions_endpoint_check;
alter table public.push_subscriptions add constraint push_subscriptions_endpoint_check
  check (endpoint ~ '^https://[^\s"<>]+$' and length(endpoint) between 20 and 800);
alter table public.push_subscriptions enable row level security;
drop policy if exists "push admin" on public.push_subscriptions;
create policy "push admin" on public.push_subscriptions for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.push_subscriptions from anon;

create or replace function public.push_subscribe(p_device text, p_endpoint text, p_p256dh text, p_auth text, p_lang text)
returns boolean language plpgsql security definer set search_path = public as $$
declare dev text;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  if (select count(*) from push_subscriptions where device_hash = dev) >= 5 then
    delete from push_subscriptions where endpoint in (select endpoint from push_subscriptions where device_hash = dev order by created_at limit 1);
  end if;
  insert into push_subscriptions (endpoint, p256dh, auth, lang, device_hash)
  values (p_endpoint, p_p256dh, p_auth, left(coalesce(p_lang, 'fr'), 10), dev)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang, device_hash = excluded.device_hash;
  return true;
end;
$$;
create or replace function public.push_unsubscribe(p_endpoint text)
returns boolean language sql security definer set search_path = public as $$
  delete from push_subscriptions where endpoint = p_endpoint returning true;
$$;

-- clé publique des notifications (générée dans Organiser → Tableau de bord)
insert into public.settings (key, data) values ('push', '{"vapidPublic": ""}'::jsonb) on conflict (key) do nothing;
-- 🏡 Vivre ensemble : « où est quoi » et contacts de la résidence (listes modifiables dans la page par les organisateurs)
insert into public.settings (key, data) values ('places', 'null'::jsonb), ('contacts', '[]'::jsonb) on conflict (key) do nothing;
-- 🗺️ chasse au trésor (indices chiffrés, voir js/hunt.js)
insert into public.settings (key, data) values ('hunt', 'null'::jsonb) on conflict (key) do nothing;
-- 📚 ludothèque et 👟 objectif hebdo du défi de pas (modifiables par les organisateurs)
insert into public.settings (key, data) values ('ludo', '[]'::jsonb), ('steps_goal', '500000'::jsonb) on conflict (key) do nothing;
-- 🏙️ Saint-Ouen & études : lieux et liens utiles (null = valeurs par défaut du site, voir js/ville.js)
insert into public.settings (key, data) values ('ville', 'null'::jsonb) on conflict (key) do nothing;
-- 🗂️ Organiser (js/orga.js) : liens du hub (cachés au public) et démarches de la page Bienvenue (null = liste d'origine)
insert into public.settings (key, data) values ('hub_links', '[]'::jsonb), ('demarches', 'null'::jsonb) on conflict (key) do nothing;
-- 🏃 coupe des étages et escape game grandeur nature (js/terrain.js)
insert into public.settings (key, data) values ('etages', 'null'::jsonb), ('escape', 'null'::jsonb) on conflict (key) do nothing;

-- NB : Supabase interdit les UPDATE / DELETE sans clause WHERE (extension « safeupdate »),
-- même dans les fonctions : chaque mise à jour ci-dessous a donc toujours un WHERE.
-- =============================================================
-- SECRET SANTA
-- Inscription libre (prénom + idée de cadeau), tirage lancé par un organisateur.
-- Chaque participant ne voit QUE la personne à qui il offre (depuis son appareil,
-- ou avec son code secret) ; les organisateurs ne voient jamais les paires.
-- =============================================================
create table if not exists public.santa_state (
  id        boolean primary key default true check (id),
  status    text not null default 'open' check (status in ('open', 'drawn')),
  budget    int  not null default 15 check (budget between 1 and 500),
  drawn_at  timestamptz
);
insert into public.santa_state (id) values (true) on conflict (id) do nothing;

create table if not exists public.santa_participants (
  id          uuid primary key default gen_random_uuid(),
  name        text not null check (length(name) between 1 and 40),
  name_key    text not null unique,
  wish        text not null default '' check (length(wish) <= 200),
  device_hash text not null unique,
  code_hash   text not null unique,
  target_id   uuid references public.santa_participants(id) on delete set null,
  ip_hash     text,
  created_at  timestamptz not null default now()
);
alter table public.santa_state enable row level security;
alter table public.santa_participants enable row level security;
-- aucune règle d'accès direct : tout passe par les fonctions ci-dessous (même pour les organisateurs)
revoke all on public.santa_state from anon, authenticated;
revoke all on public.santa_participants from anon, authenticated;

-- vue d'un participant (lui-même + la personne à qui il offre, si le tirage a eu lieu)
create or replace function public.leone_santa_view(p public.santa_participants)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'status', s.status, 'budget', s.budget, 'drawnAt', s.drawn_at,
    'count', (select count(*) from santa_participants)::int,
    'me', case when p.id is null then null else jsonb_build_object('name', p.name, 'wish', p.wish) end,
    'target', case when s.status = 'drawn' and p.target_id is not null then
      (select jsonb_build_object('name', t.name, 'wish', t.wish) from santa_participants t where t.id = p.target_id) end)
  from santa_state s;
$$;
revoke all on function public.leone_santa_view(public.santa_participants) from public, anon, authenticated;

create or replace function public.santa_public(p_device text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare p santa_participants;
begin
  if p_device ~ '^[0-9a-f]{32,128}$' then
    select * into p from santa_participants where device_hash = public.leone_hash(p_device);
  end if;
  return public.leone_santa_view(p);
end;
$$;

-- Erreurs : INVALID, SANTA_CLOSED, SANTA_JOINED, SANTA_NAME, RATE_LIMIT
create or replace function public.santa_join(p_device text, p_name text, p_wish text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
        wi text := left(trim(coalesce(p_wish, '')), 200);
        dev text; code text; iph text := public.leone_client_ip_hash();
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or length(nm) not between 1 and 40
     or public.leone_name_key(nm) = '' then raise exception 'INVALID'; end if;
  if (select status from santa_state) <> 'open' then raise exception 'SANTA_CLOSED'; end if;
  dev := public.leone_hash(p_device);
  if exists (select 1 from santa_participants where device_hash = dev) then raise exception 'SANTA_JOINED'; end if;
  if exists (select 1 from santa_participants where name_key = public.leone_name_key(nm)) then raise exception 'SANTA_NAME'; end if;
  if iph is not null and (select count(*) from santa_participants where ip_hash = iph and created_at > now() - interval '1 hour') >= 15 then
    raise exception 'RATE_LIMIT';
  end if;
  code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  insert into santa_participants (name, name_key, wish, device_hash, code_hash, ip_hash)
  values (nm, public.leone_name_key(nm), wi, dev, public.leone_hash('santa:' || code), iph);
  return jsonb_build_object('code', code);
end;
$$;

-- se désinscrire (avant le tirage seulement)
create or replace function public.santa_leave(p_device text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  if (select status from santa_state) <> 'open' then raise exception 'SANTA_CLOSED'; end if;
  delete from santa_participants where device_hash = public.leone_hash(p_device);
  return found;
end;
$$;

-- modifier son idée de cadeau (possible aussi après le tirage : ton Secret Santa la voit à jour)
create or replace function public.santa_set_wish(p_device text, p_wish text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  update santa_participants set wish = left(trim(coalesce(p_wish, '')), 200)
   where device_hash = public.leone_hash(p_device);
  return found;
end;
$$;

-- retrouver son inscription / son résultat depuis un autre appareil, avec le code secret
create or replace function public.santa_lookup(p_code text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare p santa_participants; c text := upper(regexp_replace(coalesce(p_code, ''), '[^0-9A-Fa-f]', '', 'g'));
begin
  if length(c) <> 10 then raise exception 'SANTA_CODE'; end if;
  select * into p from santa_participants where code_hash = public.leone_hash('santa:' || c);
  if p.id is null then raise exception 'SANTA_CODE'; end if;
  return public.leone_santa_view(p);
end;
$$;

-- ---------- Organisateurs ----------
-- liste des inscrits (prénoms seulement : jamais les paires)
create or replace function public.santa_admin_list()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  return jsonb_build_object(
    'status', (select status from santa_state), 'budget', (select budget from santa_state),
    'drawnAt', (select drawn_at from santa_state),
    'participants', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'name', name, 'createdAt', created_at) order by created_at)
                              from santa_participants), '[]'::jsonb));
end;
$$;

-- tirage : un seul grand cercle au hasard (personne ne se tire soi-même, pas de paires fermées)
create or replace function public.santa_admin_draw()
returns jsonb language plpgsql security definer set search_path = public as $$
declare ids uuid[]; n int; i int;
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  perform 1 from santa_state for update;
  if (select status from santa_state) <> 'open' then raise exception 'SANTA_CLOSED'; end if;
  select array_agg(id order by gen_random_uuid()) into ids from santa_participants;
  n := coalesce(array_length(ids, 1), 0);
  if n < 3 then raise exception 'TOO_FEW'; end if;
  for i in 1..n loop
    update santa_participants set target_id = ids[(i % n) + 1] where id = ids[i];
  end loop;
  update santa_state set status = 'drawn', drawn_at = now() where id;
  return jsonb_build_object('count', n);
end;
$$;

-- annuler le tirage (les inscriptions rouvrent, les résultats sont effacés)
create or replace function public.santa_admin_reset()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  update santa_participants set target_id = null where target_id is not null;
  update santa_state set status = 'open', drawn_at = null where id;
  return true;
end;
$$;

-- retirer un inscrit (avant le tirage)
create or replace function public.santa_admin_remove(p_id uuid)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  if (select status from santa_state) <> 'open' then raise exception 'SANTA_CLOSED'; end if;
  delete from santa_participants where id = p_id;
  return found;
end;
$$;

-- nouveau code pour un inscrit qui a perdu le sien (l'ancien ne marche plus).
-- Les codes ne sont gardés que sous forme d'empreinte : impossible de retrouver l'ancien.
create or replace function public.santa_admin_new_code(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public as $$
declare code text;
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  code := upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 10));
  update santa_participants set code_hash = public.leone_hash('santa:' || code) where id = p_id;
  if not found then raise exception 'NOT_FOUND'; end if;
  return jsonb_build_object('code', code);
end;
$$;
revoke all on function public.santa_admin_new_code(uuid) from public;
grant execute on function public.santa_admin_new_code(uuid) to authenticated;

-- tout effacer (nouvelle édition)
create or replace function public.santa_admin_clear()
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  update santa_participants set target_id = null where target_id is not null;
  delete from santa_participants where true;
  update santa_state set status = 'open', drawn_at = null where id;
  return true;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['santa_public(text)', 'santa_join(text, text, text)', 'santa_leave(text)',
                           'santa_set_wish(text, text)', 'santa_lookup(text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
  foreach f in array array['santa_admin_list()', 'santa_admin_draw()', 'santa_admin_reset()',
                           'santa_admin_remove(uuid)', 'santa_admin_clear()'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- =============================================================
-- LOUP GAROU : tirage des cartes (chacun sur son téléphone)
-- Une partie = un code de 4 lettres. L'hôte crée la partie, les joueurs la rejoignent,
-- l'hôte distribue : chaque joueur ne voit QUE sa carte. En mode « avec narrateur »,
-- l'hôte est le narrateur : il ne reçoit pas de carte et voit la carte de chacun.
-- Les parties sont effacées au bout de 2 jours.
-- =============================================================
create table if not exists public.ww_games (
  code        text primary key check (code ~ '^[A-Z]{4}$'),
  host_hash   text not null,
  mode        text not null check (mode in ('auto', 'narrator')),
  status      text not null default 'lobby' check (status in ('lobby', 'dealt')),
  roles       jsonb,
  ip_hash     text,
  created_at  timestamptz not null default now()
);
create table if not exists public.ww_players (
  id          uuid primary key default gen_random_uuid(),
  game_code   text not null references public.ww_games(code) on delete cascade,
  name        text not null check (length(name) between 1 and 30),
  name_key    text not null,
  device_hash text not null,
  role        text,
  joined_at   timestamptz not null default now(),
  unique (game_code, device_hash),
  unique (game_code, name_key)
);
alter table public.ww_games enable row level security;
alter table public.ww_players enable row level security;
revoke all on public.ww_games from anon, authenticated;
revoke all on public.ww_players from anon, authenticated;

create or replace function public.leone_ww_valid_roles(r jsonb) returns boolean
language sql immutable as $$
  select jsonb_typeof(r) = 'object'
     and not exists (select 1 from jsonb_each(r) e
                     where e.key not in ('loup', 'voyante', 'sorciere', 'chasseur', 'cupidon', 'petitefille', 'villageois')
                        or jsonb_typeof(e.value) <> 'number' or (e.value)::int not between 0 and 30)
     and coalesce((r->>'loup')::int, 0) >= 1;
$$;

-- Erreurs : INVALID, RATE_LIMIT
create or replace function public.ww_create(p_device text, p_mode text, p_name text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare c text; alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ'; i int; dev text; iph text := public.leone_client_ip_hash();
        nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or p_mode not in ('auto', 'narrator') then raise exception 'INVALID'; end if;
  if p_mode = 'auto' and (length(nm) not between 1 and 30 or public.leone_name_key(nm) = '') then raise exception 'INVALID'; end if;
  delete from ww_games where created_at < now() - interval '2 days';
  if iph is not null and (select count(*) from ww_games where ip_hash = iph and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'RATE_LIMIT';
  end if;
  dev := public.leone_hash(p_device);
  loop
    c := '';
    for i in 1..4 loop c := c || substr(alpha, 1 + floor(random() * 23)::int, 1); end loop;
    exit when not exists (select 1 from ww_games where code = c);
  end loop;
  insert into ww_games (code, host_hash, mode, ip_hash) values (c, dev, p_mode, iph);
  if p_mode = 'auto' then
    insert into ww_players (game_code, name, name_key, device_hash) values (c, nm, public.leone_name_key(nm), dev);
  end if;
  return jsonb_build_object('code', c);
end;
$$;

-- Erreurs : INVALID, WW_NOT_FOUND, WW_STARTED, WW_FULL, WW_NAME
create or replace function public.ww_join(p_code text, p_device text, p_name text)
returns boolean language plpgsql security definer set search_path = public as $$
declare g ww_games; dev text; nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or length(nm) not between 1 and 30 or public.leone_name_key(nm) = '' then
    raise exception 'INVALID';
  end if;
  select * into g from ww_games where code = upper(trim(coalesce(p_code, ''))) for update;
  if g.code is null then raise exception 'WW_NOT_FOUND'; end if;
  dev := public.leone_hash(p_device);
  if g.host_hash = dev and g.mode = 'narrator' then raise exception 'INVALID'; end if;
  if exists (select 1 from ww_players where game_code = g.code and device_hash = dev) then
    update ww_players set name = nm, name_key = public.leone_name_key(nm)
     where game_code = g.code and device_hash = dev and g.status = 'lobby'
       and not exists (select 1 from ww_players o where o.game_code = g.code and o.name_key = public.leone_name_key(nm) and o.device_hash <> dev);
    return true;
  end if;
  if g.status <> 'lobby' then raise exception 'WW_STARTED'; end if;
  if (select count(*) from ww_players where game_code = g.code) >= 30 then raise exception 'WW_FULL'; end if;
  if exists (select 1 from ww_players where game_code = g.code and name_key = public.leone_name_key(nm)) then raise exception 'WW_NAME'; end if;
  insert into ww_players (game_code, name, name_key, device_hash) values (g.code, nm, public.leone_name_key(nm), dev);
  return true;
end;
$$;

-- état de la partie vu par ce téléphone (sa carte seulement ; toutes les cartes pour le narrateur)
create or replace function public.ww_state(p_code text, p_device text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare g ww_games; dev text; host boolean;
begin
  select * into g from ww_games where code = upper(trim(coalesce(p_code, '')));
  if g.code is null then raise exception 'WW_NOT_FOUND'; end if;
  dev := case when p_device ~ '^[0-9a-f]{32,128}$' then public.leone_hash(p_device) else '' end;
  host := g.host_hash = dev;
  return jsonb_build_object(
    'code', g.code, 'mode', g.mode, 'status', g.status, 'host', host, 'roles', g.roles,
    'players', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'me', p.device_hash = dev) order by p.joined_at)
                         from ww_players p where p.game_code = g.code), '[]'::jsonb),
    'me', (select jsonb_build_object('name', p.name, 'role', case when g.status = 'dealt' then p.role end)
             from ww_players p where p.game_code = g.code and p.device_hash = dev),
    'table', case when host and g.mode = 'narrator' and g.status = 'dealt' then
               (select jsonb_agg(jsonb_build_object('name', p.name, 'role', p.role) order by p.joined_at) from ww_players p where p.game_code = g.code) end);
end;
$$;

-- distribution des cartes (hôte) : le paquet doit contenir exactement une carte par joueur
-- Erreurs : AUTH, WW_NOT_FOUND, WW_COUNT, INVALID
create or replace function public.ww_deal(p_code text, p_device text, p_roles jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare g ww_games; deck text[]; ids uuid[]; i int; n int;
begin
  select * into g from ww_games where code = upper(trim(coalesce(p_code, ''))) for update;
  if g.code is null then raise exception 'WW_NOT_FOUND'; end if;
  if p_device is null or g.host_hash <> public.leone_hash(p_device) then raise exception 'AUTH'; end if;
  if not public.leone_ww_valid_roles(p_roles) then raise exception 'INVALID'; end if;
  select array_agg(id order by gen_random_uuid()) into ids from ww_players where game_code = g.code;
  n := coalesce(array_length(ids, 1), 0);
  select array_agg(e.key) into deck from jsonb_each(p_roles) e, generate_series(1, (e.value)::int);
  if n < 4 or coalesce(array_length(deck, 1), 0) <> n then raise exception 'WW_COUNT'; end if;
  select array_agg(x order by gen_random_uuid()) into deck from unnest(deck) x;
  for i in 1..n loop update ww_players set role = deck[i] where id = ids[i]; end loop;
  update ww_games set status = 'dealt', roles = p_roles where code = g.code;
  return true;
end;
$$;

-- nouvelle manche avec les mêmes joueurs (hôte)
create or replace function public.ww_reset(p_code text, p_device text)
returns boolean language plpgsql security definer set search_path = public as $$
declare g ww_games;
begin
  select * into g from ww_games where code = upper(trim(coalesce(p_code, '')));
  if g.code is null then raise exception 'WW_NOT_FOUND'; end if;
  if p_device is null or g.host_hash <> public.leone_hash(p_device) then raise exception 'AUTH'; end if;
  update ww_players set role = null where game_code = g.code;
  update ww_games set status = 'lobby', roles = null where code = g.code;
  return true;
end;
$$;

-- quitter (joueur) ou retirer un joueur (hôte), avant la distribution
create or replace function public.ww_leave(p_code text, p_device text, p_player uuid default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare g ww_games; dev text;
begin
  select * into g from ww_games where code = upper(trim(coalesce(p_code, '')));
  if g.code is null then raise exception 'WW_NOT_FOUND'; end if;
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  if g.status <> 'lobby' then raise exception 'WW_STARTED'; end if;
  if p_player is null then
    delete from ww_players where game_code = g.code and device_hash = dev;
  elsif g.host_hash = dev then
    delete from ww_players where game_code = g.code and id = p_player;
  else raise exception 'AUTH'; end if;
  return found;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['ww_create(text, text, text)', 'ww_join(text, text, text)', 'ww_state(text, text)',
                           'ww_deal(text, text, jsonb)', 'ww_reset(text, text)', 'ww_leave(text, text, uuid)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- =============================================================
-- L'IMPOSTEUR (Boîte à Jeux) : partie en ligne, chacun son téléphone
-- Une partie = un code de 4 lettres. Le serveur tire le mot (table imp_words) : personne,
-- pas même l'hôte, ne le connaît à l'avance. Chaque téléphone ne reçoit que SON mot.
-- Variantes : classic (l'imposteur n'a pas de mot), undercover (il a un mot proche et ne le sait pas),
-- white (undercover + Mr White sans mot), questions (question différente), + option chaos
-- (nombre d'imposteurs secret, peut-être zéro). Parties effacées au bout de 2 jours.
-- =============================================================
create table if not exists public.imp_words (
  id serial primary key, cat text not null, emoji text not null default '', cat_fr text not null, cat_en text not null,
  fr_a text not null, fr_b text not null, en_a text not null, en_b text not null
);
create table if not exists public.imp_questions (
  id serial primary key, fr_a text not null, fr_b text not null, en_a text not null, en_b text not null
);
alter table public.imp_questions add column if not exists adult boolean not null default false;
alter table public.imp_words enable row level security;
alter table public.imp_questions enable row level security;
revoke all on public.imp_words from anon, authenticated;
revoke all on public.imp_questions from anon, authenticated;

-- imp_words:début (généré par tools/imposter-sql.js : ne pas modifier à la main)
delete from public.imp_words;
insert into public.imp_words (cat, emoji, cat_fr, cat_en, fr_a, fr_b, en_a, en_b) values
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Prout', 'Rot', 'Fart', 'Burp'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Caca', 'Pipi', 'Poo', 'Pee'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Crotte de nez', 'Morve', 'Bogey', 'Snot'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Papier toilette', 'Lingette', 'Toilet paper', 'Wet wipe'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Ronflement', 'Bave', 'Snoring', 'Drool'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Mauvaise haleine', 'Pieds qui puent', 'Bad breath', 'Smelly feet'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Hoquet', 'Éternuement', 'Hiccups', 'Sneeze'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Fesses', 'Ventre', 'Bum', 'Belly'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Raie des fesses', 'Nombril', 'Bum crack', 'Belly button'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Double menton', 'Bouée', 'Double chin', 'Love handles'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Poil au nez', 'Poil aux oreilles', 'Nose hair', 'Ear hair'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Monosourcil', 'Moustache', 'Monobrow', 'Moustache'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Aisselle', 'Orteil', 'Armpit', 'Toe'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Diarrhée', 'Vomi', 'Diarrhoea', 'Vomit'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Constipation', 'Indigestion', 'Constipation', 'Indigestion'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Couche', 'Pot de bébé', 'Nappy', 'Potty'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Toilettes bouchées', 'Toilettes sèches', 'Blocked toilet', 'Compost toilet'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Brosse à WC', 'Ventouse', 'Toilet brush', 'Plunger'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Bouton sur le nez', 'Verrue', 'Spot on the nose', 'Wart'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Coup de soleil', 'Bronzage', 'Sunburn', 'Suntan'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Chatouilles', 'Guili-guili', 'Tickles', 'Raspberry on the belly'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Dentier', 'Appareil dentaire', 'False teeth', 'Braces'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Poux', 'Puces', 'Lice', 'Fleas'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Transpiration', 'Auréole', 'Sweat', 'Sweat patch'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Grimace', 'Clin d''œil', 'Funny face', 'Wink'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Gros mot', 'Insulte', 'Swear word', 'Insult'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Cérumen', 'Pellicules', 'Earwax', 'Dandruff'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Suppositoire', 'Thermomètre', 'Suppository', 'Thermometer'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Coussin péteur', 'Boule puante', 'Whoopee cushion', 'Stink bomb'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Fuite urinaire', 'Envie pressante', 'Little leak', 'Desperate for the loo'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Chauve', 'Perruque', 'Bald', 'Wig'),
('body', '💩', 'Corps & petits bruits', 'Body & funny noises', 'Coupe au bol', 'Coupe mulet', 'Bowl cut', 'Mullet'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Braguette ouverte', 'Pantalon craqué', 'Open fly', 'Split trousers'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Râteau', 'Rupture par SMS', 'Getting rejected', 'Breakup by text'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Message au mauvais groupe', 'Appel involontaire', 'Text to the wrong chat', 'Pocket call'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Ex', 'Crush', 'Ex', 'Crush'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Belle-mère', 'Ex jaloux', 'Mother-in-law', 'Jealous ex'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Glisser sur une banane', 'Rater une marche', 'Slipping on a banana', 'Missing a step'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Persil entre les dents', 'Rouge à lèvres sur les dents', 'Spinach in your teeth', 'Lipstick on your teeth'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Étiquette qui dépasse', 'T-shirt à l''envers', 'Label sticking out', 'Inside-out T-shirt'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Chaussette trouée', 'Collant filé', 'Holey sock', 'Laddered tights'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Porte vitrée', 'Poteau', 'Glass door', 'Lamppost'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Selfie raté', 'Photo d''identité', 'Failed selfie', 'Passport photo'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Oublier un prénom', 'Se tromper de prénom', 'Forgetting a name', 'Saying the wrong name'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Rire à un enterrement', 'Pleurer à un mariage', 'Laughing at a funeral', 'Crying at a wedding'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'S''endormir au cinéma', 'S''endormir en cours', 'Falling asleep at the cinema', 'Falling asleep in class'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Tomber de sa chaise', 'Tomber du lit', 'Falling off your chair', 'Falling out of bed'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Parler tout seul', 'Chanter sous la douche', 'Talking to yourself', 'Singing in the shower'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Fausse excuse', 'Mensonge', 'Fake excuse', 'Lie'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Premier baiser', 'Premier rendez-vous', 'First kiss', 'First date'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Lapin (rendez-vous raté)', 'Retard', 'Being stood up', 'Being late'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Danse de tonton', 'Karaoké faux', 'Dad dancing', 'Out-of-tune karaoke'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Historique internet', 'Galerie photo', 'Browser history', 'Photo gallery'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Stalker son ex', 'Espionner ses voisins', 'Stalking your ex', 'Spying on the neighbours'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Vieux pseudo', 'Vieille photo de profil', 'Old username', 'Old profile picture'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Toilettes sans papier', 'Toilettes sans verrou', 'Toilet without paper', 'Toilet without a lock'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Faire semblant de travailler', 'Faire semblant de dormir', 'Pretending to work', 'Pretending to sleep'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Radin', 'Pique-assiette', 'Cheapskate', 'Freeloader'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Carte refusée', 'Portefeuille oublié', 'Card declined', 'Forgotten wallet'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Cadeau pourri', 'Cadeau recyclé', 'Rubbish present', 'Regifted present'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Tatouage raté', 'Coupe de cheveux ratée', 'Bad tattoo', 'Bad haircut'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Faute de frappe', 'Correcteur automatique', 'Typo', 'Autocorrect'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Dragueur lourd', 'Pot de colle', 'Sleazy flirt', 'Clingy person'),
('shame', '🙈', 'Moments gênants', 'Awkward moments', 'Câlin gênant', 'Bise ratée', 'Awkward hug', 'Missed cheek kiss'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Gueule de bois', 'Trou noir', 'Hangover', 'Blackout'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Shot', 'Cocktail', 'Shot', 'Cocktail'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Tequila', 'Vodka', 'Tequila', 'Vodka'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Bière tiède', 'Vin en brique', 'Warm beer', 'Boxed wine'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Bière-pong', 'Jeu à boire', 'Beer pong', 'Drinking game'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Chenille', 'Macarena', 'Conga line', 'Macarena'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Kebab de 4 h du matin', 'Pizza froide', '4 a.m. kebab', 'Cold pizza'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Videur', 'Barman', 'Bouncer', 'Bartender'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Boîte de nuit', 'Boum', 'Nightclub', 'School disco'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Boule disco', 'Machine à fumée', 'Disco ball', 'Smoke machine'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Dernier métro', 'Uber hors de prix', 'Last train', 'Overpriced Uber'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Voisin en colère', 'Police', 'Angry neighbour', 'Police'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Ami bourré', 'Ami qui pleure', 'Drunk friend', 'Crying friend'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Texto bourré', 'Vocal de 5 minutes', 'Drunk text', 'Five-minute voice note'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Dormir sur le canapé', 'Dormir par terre', 'Sleeping on the sofa', 'Sleeping on the floor'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Doliprane', 'Grand verre d''eau', 'Paracetamol', 'Big glass of water'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Soirée pyjama', 'Soirée déguisée', 'Pyjama party', 'Fancy dress party'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Enterrement de vie de garçon', 'Mariage', 'Stag do', 'Wedding'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Témoin de mariage', 'DJ de mariage', 'Best man', 'Wedding DJ'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Slow', 'Rock', 'Slow dance', 'Jive'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Twerk', 'Danse du ventre', 'Twerking', 'Belly dancing'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Chips molles', 'Cacahuètes du bar', 'Stale crisps', 'Bar peanuts'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Glaçon', 'Paille', 'Ice cube', 'Straw'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Limbo', 'Chaises musicales', 'Limbo', 'Musical chairs'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Action ou vérité', 'Je n''ai jamais', 'Truth or dare', 'Never have I ever'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Tournée générale', 'Addition', 'Round of drinks', 'Bill'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Bob (qui conduit)', 'Taxi', 'Designated driver', 'Taxi'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Playlist pourrie', 'Enceinte trop forte', 'Awful playlist', 'Speaker too loud'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Toilettes du bar', 'Toilettes de chantier', 'Bar toilets', 'Portable toilets'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Gobelet', 'Canette', 'Plastic cup', 'Can'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Ami relou', 'Tonton bourré', 'Annoying friend', 'Drunk uncle'),
('party', '🥳', 'Soirée & gueule de bois', 'Party & hangover', 'Danser sur la table', 'Dormir sur la table', 'Dancing on the table', 'Sleeping on the table'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Slip', 'Couche-culotte', 'Underpants', 'Nappy pants'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Claquettes-chaussettes', 'Crocs', 'Socks and sliders', 'Crocs'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Banane (sac)', 'Sac plastique', 'Bumbag', 'Plastic bag'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Nain de jardin', 'Flamant en plastique', 'Garden gnome', 'Plastic flamingo'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Canard en plastique', 'Bouée licorne', 'Rubber duck', 'Unicorn float'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Poulet en plastique', 'Fausse moustache', 'Rubber chicken', 'Fake moustache'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Tapette à mouches', 'Raquette électrique', 'Fly swatter', 'Electric swatter'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Concombre', 'Cornichon', 'Cucumber', 'Gherkin'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Pizza ananas', 'Pizza Nutella', 'Pineapple pizza', 'Nutella pizza'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Camembert', 'Roquefort', 'Camembert', 'Blue cheese'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Escargots à l''ail', 'Cuisses de grenouille', 'Garlic snails', 'Frogs'' legs'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Zombie', 'Vampire', 'Zombie', 'Vampire'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Extraterrestre', 'Fantôme', 'Alien', 'Ghost'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Sirène', 'Licorne', 'Mermaid', 'Unicorn'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Petite souris', 'Père Noël', 'Tooth fairy', 'Father Christmas'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Pigeon', 'Rat', 'Pigeon', 'Rat'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Cafard', 'Moustique', 'Cockroach', 'Mosquito'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Chat obèse', 'Chihuahua', 'Fat cat', 'Chihuahua'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Mamie', 'Papi', 'Grandma', 'Grandpa'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Mamie gangster', 'Papi motard', 'Gangster grandma', 'Biker grandpa'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Bébé qui hurle', 'Chien qui aboie', 'Screaming baby', 'Barking dog'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Trampoline', 'Château gonflable', 'Trampoline', 'Bouncy castle'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Toboggan', 'Balançoire', 'Slide', 'Swing'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Autotamponneuses', 'Grand huit', 'Bumper cars', 'Roller coaster'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Trottinette', 'Déambulateur', 'Scooter', 'Walking frame'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Caddie', 'Brouette', 'Shopping trolley', 'Wheelbarrow'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Tractopelle', 'Tondeuse', 'Digger', 'Lawnmower'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Karaté', 'Danse classique', 'Karate', 'Ballet'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Bagarre de polochons', 'Bataille d''eau', 'Pillow fight', 'Water fight'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Tarte à la crème', 'Peau de banane', 'Custard pie', 'Banana skin'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Télé-réalité', 'Télé-achat', 'Reality TV', 'Teleshopping'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Horoscope', 'Voyante', 'Horoscope', 'Fortune teller'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Slip de bain', 'Short de bain', 'Swimming trunks', 'Board shorts'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Bob Ricard', 'Casquette à hélice', 'Bucket hat', 'Propeller cap'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Nudiste', 'Exhibitionniste', 'Nudist', 'Streaker'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Superman', 'Homme en collants', 'Superman', 'Man in tights'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Perroquet', 'Belle-mère bavarde', 'Parrot', 'Chatty mother-in-law'),
('silly', '🤪', 'N''importe quoi', 'Pure nonsense', 'Aspirateur', 'Trompette', 'Vacuum cleaner', 'Trumpet'),
('food', '🍕', 'Bouffe', 'Food', 'Pizza', 'Tarte flambée', 'Pizza', 'Flatbread'),
('food', '🍕', 'Bouffe', 'Food', 'Sushi', 'Maki', 'Sushi', 'Poke bowl'),
('food', '🍕', 'Bouffe', 'Food', 'Crêpe', 'Gaufre', 'Pancake', 'Waffle'),
('food', '🍕', 'Bouffe', 'Food', 'Tacos', 'Burrito', 'Taco', 'Burrito'),
('food', '🍕', 'Bouffe', 'Food', 'Raclette', 'Fondue', 'Raclette', 'Fondue'),
('food', '🍕', 'Bouffe', 'Food', 'Burger', 'Hot-dog', 'Burger', 'Hot dog'),
('food', '🍕', 'Bouffe', 'Food', 'Croissant', 'Pain au chocolat', 'Croissant', 'Brioche'),
('food', '🍕', 'Bouffe', 'Food', 'Spaghetti', 'Lasagnes', 'Spaghetti', 'Lasagna'),
('food', '🍕', 'Bouffe', 'Food', 'Glace', 'Sorbet', 'Ice cream', 'Sorbet'),
('food', '🍕', 'Bouffe', 'Food', 'Frites', 'Chips', 'Fries', 'Crisps'),
('food', '🍕', 'Bouffe', 'Food', 'Couscous', 'Tajine', 'Couscous', 'Tagine'),
('food', '🍕', 'Bouffe', 'Food', 'Kebab', 'Shawarma', 'Kebab', 'Shawarma'),
('food', '🍕', 'Bouffe', 'Food', 'Pop-corn', 'Chips', 'Popcorn', 'Nachos'),
('food', '🍕', 'Bouffe', 'Food', 'Chocolat chaud', 'Café', 'Hot chocolate', 'Coffee'),
('food', '🍕', 'Bouffe', 'Food', 'Baguette', 'Pain de mie', 'Baguette', 'Sliced bread'),
('food', '🍕', 'Bouffe', 'Food', 'Omelette', 'Œuf au plat', 'Omelette', 'Fried egg'),
('food', '🍕', 'Bouffe', 'Food', 'Paella', 'Risotto', 'Paella', 'Risotto'),
('food', '🍕', 'Bouffe', 'Food', 'Nutella', 'Confiture', 'Nutella', 'Jam'),
('food', '🍕', 'Bouffe', 'Food', 'Barbe à papa', 'Chamallow', 'Cotton candy', 'Marshmallow'),
('food', '🍕', 'Bouffe', 'Food', 'Fromage', 'Yaourt', 'Cheese', 'Yogurt'),
('food', '🍕', 'Bouffe', 'Food', 'Banane', 'Mangue', 'Banana', 'Mango'),
('food', '🍕', 'Bouffe', 'Food', 'Fraise', 'Framboise', 'Strawberry', 'Raspberry'),
('food', '🍕', 'Bouffe', 'Food', 'Citron', 'Orange', 'Lemon', 'Orange'),
('food', '🍕', 'Bouffe', 'Food', 'Quiche', 'Tarte salée', 'Quiche', 'Savoury pie'),
('food', '🍕', 'Bouffe', 'Food', 'Croque-monsieur', 'Panini', 'Toastie', 'Panini'),
('food', '🍕', 'Bouffe', 'Food', 'Bière', 'Cidre', 'Beer', 'Cider'),
('food', '🍕', 'Bouffe', 'Food', 'Vin rouge', 'Vin blanc', 'Red wine', 'White wine'),
('food', '🍕', 'Bouffe', 'Food', 'Thé', 'Tisane', 'Tea', 'Herbal tea'),
('food', '🍕', 'Bouffe', 'Food', 'Limonade', 'Eau gazeuse', 'Lemonade', 'Sparkling water'),
('food', '🍕', 'Bouffe', 'Food', 'Jus d''orange', 'Smoothie', 'Orange juice', 'Smoothie'),
('food', '🍕', 'Bouffe', 'Food', 'Lait', 'Crème', 'Milk', 'Cream'),
('food', '🍕', 'Bouffe', 'Food', 'Beurre', 'Margarine', 'Butter', 'Margarine'),
('food', '🍕', 'Bouffe', 'Food', 'Riz', 'Semoule', 'Rice', 'Couscous'),
('food', '🍕', 'Bouffe', 'Food', 'Purée', 'Gratin dauphinois', 'Mashed potato', 'Potato gratin'),
('food', '🍕', 'Bouffe', 'Food', 'Tomate', 'Poivron', 'Tomato', 'Pepper'),
('food', '🍕', 'Bouffe', 'Food', 'Concombre', 'Courgette', 'Cucumber', 'Courgette'),
('food', '🍕', 'Bouffe', 'Food', 'Oignon', 'Ail', 'Onion', 'Garlic'),
('food', '🍕', 'Bouffe', 'Food', 'Salade', 'Épinards', 'Lettuce', 'Spinach'),
('food', '🍕', 'Bouffe', 'Food', 'Brocoli', 'Chou-fleur', 'Broccoli', 'Cauliflower'),
('food', '🍕', 'Bouffe', 'Food', 'Petits pois', 'Haricots verts', 'Peas', 'Green beans'),
('food', '🍕', 'Bouffe', 'Food', 'Lentilles', 'Pois chiches', 'Lentils', 'Chickpeas'),
('food', '🍕', 'Bouffe', 'Food', 'Champignon', 'Truffe', 'Mushroom', 'Truffle'),
('food', '🍕', 'Bouffe', 'Food', 'Pomme', 'Poire', 'Apple', 'Pear'),
('food', '🍕', 'Bouffe', 'Food', 'Pêche', 'Abricot', 'Peach', 'Apricot'),
('food', '🍕', 'Bouffe', 'Food', 'Cerise', 'Raisin', 'Cherry', 'Grape'),
('food', '🍕', 'Bouffe', 'Food', 'Pastèque', 'Melon', 'Watermelon', 'Melon'),
('food', '🍕', 'Bouffe', 'Food', 'Ananas', 'Noix de coco', 'Pineapple', 'Coconut'),
('food', '🍕', 'Bouffe', 'Food', 'Kiwi', 'Fruit de la passion', 'Kiwi', 'Passion fruit'),
('food', '🍕', 'Bouffe', 'Food', 'Avocat (le fruit)', 'Olive', 'Avocado', 'Olive'),
('food', '🍕', 'Bouffe', 'Food', 'Noisette', 'Amande', 'Hazelnut', 'Almond'),
('food', '🍕', 'Bouffe', 'Food', 'Cacahuète', 'Noix de cajou', 'Peanut', 'Cashew'),
('food', '🍕', 'Bouffe', 'Food', 'Saucisse', 'Merguez', 'Sausage', 'Chorizo'),
('food', '🍕', 'Bouffe', 'Food', 'Jambon', 'Saucisson', 'Ham', 'Salami'),
('food', '🍕', 'Bouffe', 'Food', 'Poulet rôti', 'Nuggets', 'Roast chicken', 'Nuggets'),
('food', '🍕', 'Bouffe', 'Food', 'Steak', 'Côtelette', 'Steak', 'Chop'),
('food', '🍕', 'Bouffe', 'Food', 'Saumon', 'Thon', 'Salmon', 'Tuna'),
('food', '🍕', 'Bouffe', 'Food', 'Crevette', 'Homard', 'Prawn', 'Lobster'),
('food', '🍕', 'Bouffe', 'Food', 'Moules', 'Huîtres', 'Mussels', 'Oysters'),
('food', '🍕', 'Bouffe', 'Food', 'Soupe', 'Velouté', 'Soup', 'Broth'),
('food', '🍕', 'Bouffe', 'Food', 'Ketchup', 'Mayonnaise', 'Ketchup', 'Mayonnaise'),
('food', '🍕', 'Bouffe', 'Food', 'Sel', 'Poivre', 'Salt', 'Pepper'),
('food', '🍕', 'Bouffe', 'Food', 'Sucre', 'Miel', 'Sugar', 'Honey'),
('food', '🍕', 'Bouffe', 'Food', 'Vinaigre', 'Huile d''olive', 'Vinegar', 'Olive oil'),
('food', '🍕', 'Bouffe', 'Food', 'Cookie', 'Brownie', 'Cookie', 'Brownie'),
('food', '🍕', 'Bouffe', 'Food', 'Donut', 'Beignet', 'Doughnut', 'Churro'),
('food', '🍕', 'Bouffe', 'Food', 'Macaron', 'Meringue', 'Macaron', 'Meringue'),
('food', '🍕', 'Bouffe', 'Food', 'Éclair', 'Chou à la crème', 'Éclair', 'Cream puff'),
('food', '🍕', 'Bouffe', 'Food', 'Tiramisu', 'Cheesecake', 'Tiramisu', 'Cheesecake'),
('food', '🍕', 'Bouffe', 'Food', 'Mousse au chocolat', 'Crème brûlée', 'Chocolate mousse', 'Crème brûlée'),
('food', '🍕', 'Bouffe', 'Food', 'Bonbon', 'Chewing-gum', 'Sweet', 'Chewing gum'),
('food', '🍕', 'Bouffe', 'Food', 'Sucette', 'Caramel', 'Lollipop', 'Caramel'),
('food', '🍕', 'Bouffe', 'Food', 'Céréales', 'Muesli', 'Cereal', 'Granola'),
('food', '🍕', 'Bouffe', 'Food', 'Nems', 'Rouleaux de printemps', 'Fried spring rolls', 'Fresh spring rolls'),
('food', '🍕', 'Bouffe', 'Food', 'Curry', 'Chili con carne', 'Curry', 'Chilli con carne'),
('food', '🍕', 'Bouffe', 'Food', 'Falafel', 'Houmous', 'Falafel', 'Hummus'),
('food', '🍕', 'Bouffe', 'Food', 'Bubble tea', 'Milkshake', 'Bubble tea', 'Milkshake'),
('food', '🍕', 'Bouffe', 'Food', 'Choucroute', 'Cassoulet', 'Sauerkraut', 'Bean stew'),
('places', '📍', 'Lieux', 'Places', 'Plage', 'Piscine', 'Beach', 'Swimming pool'),
('places', '📍', 'Lieux', 'Places', 'Cinéma', 'Théâtre', 'Cinema', 'Theatre'),
('places', '📍', 'Lieux', 'Places', 'Hôpital', 'Pharmacie', 'Hospital', 'Pharmacy'),
('places', '📍', 'Lieux', 'Places', 'Aéroport', 'Gare', 'Airport', 'Train station'),
('places', '📍', 'Lieux', 'Places', 'Bibliothèque', 'Librairie', 'Library', 'Bookshop'),
('places', '📍', 'Lieux', 'Places', 'Supermarché', 'Marché', 'Supermarket', 'Market'),
('places', '📍', 'Lieux', 'Places', 'Prison', 'Commissariat', 'Prison', 'Police station'),
('places', '📍', 'Lieux', 'Places', 'Château', 'Palais', 'Castle', 'Palace'),
('places', '📍', 'Lieux', 'Places', 'Zoo', 'Ferme', 'Zoo', 'Farm'),
('places', '📍', 'Lieux', 'Places', 'Stade', 'Gymnase', 'Stadium', 'Gym'),
('places', '📍', 'Lieux', 'Places', 'Boulangerie', 'Pâtisserie', 'Bakery', 'Cake shop'),
('places', '📍', 'Lieux', 'Places', 'Fête foraine', 'Parc d''attractions', 'Funfair', 'Theme park'),
('places', '📍', 'Lieux', 'Places', 'Désert', 'Savane', 'Desert', 'Savanna'),
('places', '📍', 'Lieux', 'Places', 'Volcan', 'Montagne', 'Volcano', 'Mountain'),
('places', '📍', 'Lieux', 'Places', 'Igloo', 'Chalet', 'Igloo', 'Chalet'),
('places', '📍', 'Lieux', 'Places', 'Station de ski', 'Patinoire', 'Ski resort', 'Ice rink'),
('places', '📍', 'Lieux', 'Places', 'Camping', 'Auberge de jeunesse', 'Campsite', 'Hostel'),
('places', '📍', 'Lieux', 'Places', 'Discothèque', 'Bar', 'Nightclub', 'Bar'),
('places', '📍', 'Lieux', 'Places', 'Laverie', 'Pressing', 'Laundromat', 'Dry cleaner'),
('places', '📍', 'Lieux', 'Places', 'Bureau', 'Salle de classe', 'Office', 'Classroom'),
('places', '📍', 'Lieux', 'Places', 'Église', 'Cathédrale', 'Church', 'Cathedral'),
('places', '📍', 'Lieux', 'Places', 'Restaurant', 'Cantine', 'Restaurant', 'Canteen'),
('places', '📍', 'Lieux', 'Places', 'Parc', 'Jardin botanique', 'Park', 'Botanical garden'),
('places', '📍', 'Lieux', 'Places', 'Forêt', 'Jungle', 'Forest', 'Jungle'),
('places', '📍', 'Lieux', 'Places', 'Rivière', 'Canal', 'River', 'Canal'),
('places', '📍', 'Lieux', 'Places', 'Océan', 'Mer', 'Ocean', 'Sea'),
('places', '📍', 'Lieux', 'Places', 'Grotte', 'Tunnel', 'Cave', 'Tunnel'),
('places', '📍', 'Lieux', 'Places', 'Phare', 'Tour de contrôle', 'Lighthouse', 'Control tower'),
('places', '📍', 'Lieux', 'Places', 'Métro', 'Tramway', 'Underground', 'Tram'),
('places', '📍', 'Lieux', 'Places', 'Arrêt de bus', 'Station de taxis', 'Bus stop', 'Taxi rank'),
('places', '📍', 'Lieux', 'Places', 'Autoroute', 'Périphérique', 'Motorway', 'Ring road'),
('places', '📍', 'Lieux', 'Places', 'Station-service', 'Garage', 'Petrol station', 'Garage'),
('places', '📍', 'Lieux', 'Places', 'Banque', 'Bureau de poste', 'Bank', 'Post office'),
('places', '📍', 'Lieux', 'Places', 'École', 'Collège', 'Primary school', 'Secondary school'),
('places', '📍', 'Lieux', 'Places', 'Université', 'Lycée', 'University', 'Sixth form'),
('places', '📍', 'Lieux', 'Places', 'Crèche', 'École maternelle', 'Nursery', 'Preschool'),
('places', '📍', 'Lieux', 'Places', 'Cour de récré', 'Aire de jeux', 'Schoolyard', 'Playground'),
('places', '📍', 'Lieux', 'Places', 'Maison hantée', 'Manoir', 'Haunted house', 'Manor'),
('places', '📍', 'Lieux', 'Places', 'Hôtel', 'Airbnb', 'Hotel', 'Airbnb'),
('places', '📍', 'Lieux', 'Places', 'Spa', 'Hammam', 'Spa', 'Sauna'),
('places', '📍', 'Lieux', 'Places', 'Salle de concert', 'Opéra', 'Concert hall', 'Opera house'),
('places', '📍', 'Lieux', 'Places', 'Casino', 'Salle d''arcade', 'Casino', 'Arcade'),
('places', '📍', 'Lieux', 'Places', 'Karting', 'Circuit automobile', 'Go-kart track', 'Racetrack'),
('places', '📍', 'Lieux', 'Places', 'Bowling', 'Laser game', 'Bowling alley', 'Laser tag arena'),
('places', '📍', 'Lieux', 'Places', 'Cirque', 'Zoo', 'Circus', 'Zoo'),
('places', '📍', 'Lieux', 'Places', 'Aquarium', 'Parc aquatique', 'Aquarium', 'Water park'),
('places', '📍', 'Lieux', 'Places', 'Lune', 'Mars', 'Moon', 'Mars'),
('places', '📍', 'Lieux', 'Places', 'Usine', 'Entrepôt', 'Factory', 'Warehouse'),
('places', '📍', 'Lieux', 'Places', 'Cuisine', 'Salle à manger', 'Kitchen', 'Dining room'),
('places', '📍', 'Lieux', 'Places', 'Salon', 'Chambre', 'Living room', 'Bedroom'),
('places', '📍', 'Lieux', 'Places', 'Salle de bain', 'Toilettes', 'Bathroom', 'Toilet'),
('places', '📍', 'Lieux', 'Places', 'Cave', 'Grenier', 'Basement', 'Attic'),
('places', '📍', 'Lieux', 'Places', 'Balcon', 'Terrasse', 'Balcony', 'Terrace'),
('places', '📍', 'Lieux', 'Places', 'Toit', 'Cheminée', 'Roof', 'Chimney'),
('places', '📍', 'Lieux', 'Places', 'Couloir', 'Hall d''entrée', 'Corridor', 'Lobby'),
('places', '📍', 'Lieux', 'Places', 'Studio', 'Loft', 'Studio flat', 'Loft'),
('places', '📍', 'Lieux', 'Places', 'Gratte-ciel', 'Tour Eiffel', 'Skyscraper', 'Eiffel Tower'),
('places', '📍', 'Lieux', 'Places', 'Banlieue', 'Centre-ville', 'Suburb', 'City centre'),
('places', '📍', 'Lieux', 'Places', 'Café', 'Salon de thé', 'Café', 'Tea room'),
('places', '📍', 'Lieux', 'Places', 'Fast-food', 'Food truck', 'Fast-food place', 'Food truck'),
('places', '📍', 'Lieux', 'Places', 'Boucherie', 'Poissonnerie', 'Butcher''s', 'Fishmonger''s'),
('places', '📍', 'Lieux', 'Places', 'Friperie', 'Brocante', 'Vintage shop', 'Flea market'),
('places', '📍', 'Lieux', 'Places', 'Centre commercial', 'Grand magasin', 'Shopping centre', 'Department store'),
('places', '📍', 'Lieux', 'Places', 'Salle d''attente', 'File d''attente', 'Waiting room', 'Queue'),
('places', '📍', 'Lieux', 'Places', 'Piste de danse', 'Scène', 'Dance floor', 'Stage'),
('places', '📍', 'Lieux', 'Places', 'Vestiaire', 'Cabine d''essayage', 'Changing room', 'Fitting room'),
('places', '📍', 'Lieux', 'Places', 'Mosquée', 'Temple', 'Mosque', 'Temple'),
('places', '📍', 'Lieux', 'Places', 'Pôle Nord', 'Pôle Sud', 'North Pole', 'South Pole'),
('objects', '🎒', 'Objets', 'Objects', 'Parapluie', 'Imperméable', 'Umbrella', 'Raincoat'),
('objects', '🎒', 'Objets', 'Objects', 'Brosse à dents', 'Dentifrice', 'Toothbrush', 'Toothpaste'),
('objects', '🎒', 'Objets', 'Objects', 'Télécommande', 'Manette', 'Remote control', 'Game controller'),
('objects', '🎒', 'Objets', 'Objects', 'Trottinette', 'Vélo', 'Scooter', 'Bike'),
('objects', '🎒', 'Objets', 'Objects', 'Casque audio', 'Écouteurs', 'Headphones', 'Earbuds'),
('objects', '🎒', 'Objets', 'Objects', 'Bougie', 'Lampe', 'Candle', 'Lamp'),
('objects', '🎒', 'Objets', 'Objects', 'Valise', 'Sac à dos', 'Suitcase', 'Backpack'),
('objects', '🎒', 'Objets', 'Objects', 'Miroir', 'Fenêtre', 'Mirror', 'Window'),
('objects', '🎒', 'Objets', 'Objects', 'Aspirateur', 'Balai', 'Vacuum cleaner', 'Broom'),
('objects', '🎒', 'Objets', 'Objects', 'Ventilateur', 'Climatiseur', 'Fan', 'Air conditioner'),
('objects', '🎒', 'Objets', 'Objects', 'Montre', 'Réveil', 'Watch', 'Alarm clock'),
('objects', '🎒', 'Objets', 'Objects', 'Chargeur', 'Batterie externe', 'Charger', 'Power bank'),
('objects', '🎒', 'Objets', 'Objects', 'Oreiller', 'Couverture', 'Pillow', 'Blanket'),
('objects', '🎒', 'Objets', 'Objects', 'Sèche-cheveux', 'Lisseur', 'Hair dryer', 'Straightener'),
('objects', '🎒', 'Objets', 'Objects', 'Clé USB', 'Disque dur', 'USB stick', 'Hard drive'),
('objects', '🎒', 'Objets', 'Objects', 'Cadenas', 'Clé', 'Padlock', 'Key'),
('objects', '🎒', 'Objets', 'Objects', 'Tente', 'Sac de couchage', 'Tent', 'Sleeping bag'),
('objects', '🎒', 'Objets', 'Objects', 'Stylo', 'Crayon', 'Pen', 'Pencil'),
('objects', '🎒', 'Objets', 'Objects', 'Ciseaux', 'Couteau', 'Scissors', 'Knife'),
('objects', '🎒', 'Objets', 'Objects', 'Lunettes', 'Lentilles', 'Glasses', 'Contact lenses'),
('objects', '🎒', 'Objets', 'Objects', 'Téléphone', 'Tablette', 'Phone', 'Tablet'),
('objects', '🎒', 'Objets', 'Objects', 'Frigo', 'Congélateur', 'Fridge', 'Freezer'),
('objects', '🎒', 'Objets', 'Objects', 'Canapé', 'Fauteuil', 'Sofa', 'Armchair'),
('objects', '🎒', 'Objets', 'Objects', 'Douche', 'Baignoire', 'Shower', 'Bathtub'),
('objects', '🎒', 'Objets', 'Objects', 'Fourchette', 'Cuillère', 'Fork', 'Spoon'),
('objects', '🎒', 'Objets', 'Objects', 'Assiette', 'Bol', 'Plate', 'Bowl'),
('objects', '🎒', 'Objets', 'Objects', 'Verre', 'Tasse', 'Glass', 'Mug'),
('objects', '🎒', 'Objets', 'Objects', 'Casserole', 'Poêle', 'Saucepan', 'Frying pan'),
('objects', '🎒', 'Objets', 'Objects', 'Four', 'Micro-ondes', 'Oven', 'Microwave'),
('objects', '🎒', 'Objets', 'Objects', 'Grille-pain', 'Appareil à raclette', 'Toaster', 'Sandwich maker'),
('objects', '🎒', 'Objets', 'Objects', 'Bouilloire', 'Cafetière', 'Kettle', 'Coffee machine'),
('objects', '🎒', 'Objets', 'Objects', 'Tire-bouchon', 'Décapsuleur', 'Corkscrew', 'Bottle opener'),
('objects', '🎒', 'Objets', 'Objects', 'Lave-vaisselle', 'Lave-linge', 'Dishwasher', 'Washing machine'),
('objects', '🎒', 'Objets', 'Objects', 'Cintre', 'Porte-manteau', 'Hanger', 'Coat rack'),
('objects', '🎒', 'Objets', 'Objects', 'Lit', 'Hamac', 'Bed', 'Hammock'),
('objects', '🎒', 'Objets', 'Objects', 'Table', 'Bureau', 'Table', 'Desk'),
('objects', '🎒', 'Objets', 'Objects', 'Chaise', 'Tabouret', 'Chair', 'Stool'),
('objects', '🎒', 'Objets', 'Objects', 'Armoire', 'Commode', 'Wardrobe', 'Chest of drawers'),
('objects', '🎒', 'Objets', 'Objects', 'Étagère', 'Bibliothèque (meuble)', 'Shelf', 'Bookcase'),
('objects', '🎒', 'Objets', 'Objects', 'Tapis', 'Paillasson', 'Rug', 'Doormat'),
('objects', '🎒', 'Objets', 'Objects', 'Rideau', 'Store', 'Curtain', 'Blind'),
('objects', '🎒', 'Objets', 'Objects', 'Vase', 'Pot de fleurs', 'Vase', 'Flower pot'),
('objects', '🎒', 'Objets', 'Objects', 'Tableau', 'Affiche', 'Painting', 'Poster'),
('objects', '🎒', 'Objets', 'Objects', 'Cadre photo', 'Album photo', 'Picture frame', 'Photo album'),
('objects', '🎒', 'Objets', 'Objects', 'Calendrier', 'Agenda', 'Calendar', 'Diary'),
('objects', '🎒', 'Objets', 'Objects', 'Livre', 'Magazine', 'Book', 'Magazine'),
('objects', '🎒', 'Objets', 'Objects', 'Bande dessinée', 'Manga', 'Comic book', 'Manga'),
('objects', '🎒', 'Objets', 'Objects', 'Cahier', 'Bloc-notes', 'Exercise book', 'Notepad'),
('objects', '🎒', 'Objets', 'Objects', 'Gomme', 'Correcteur', 'Rubber', 'Correction fluid'),
('objects', '🎒', 'Objets', 'Objects', 'Colle', 'Scotch', 'Glue', 'Sticky tape'),
('objects', '🎒', 'Objets', 'Objects', 'Marteau', 'Tournevis', 'Hammer', 'Screwdriver'),
('objects', '🎒', 'Objets', 'Objects', 'Perceuse', 'Scie', 'Drill', 'Saw'),
('objects', '🎒', 'Objets', 'Objects', 'Clou', 'Vis', 'Nail', 'Screw'),
('objects', '🎒', 'Objets', 'Objects', 'Échelle', 'Escabeau', 'Ladder', 'Stepladder'),
('objects', '🎒', 'Objets', 'Objects', 'Corde', 'Chaîne', 'Rope', 'Chain'),
('objects', '🎒', 'Objets', 'Objects', 'Lampe de poche', 'Lampe frontale', 'Torch', 'Headlamp'),
('objects', '🎒', 'Objets', 'Objects', 'Briquet', 'Allumette', 'Lighter', 'Match'),
('objects', '🎒', 'Objets', 'Objects', 'Boussole', 'GPS', 'Compass', 'GPS'),
('objects', '🎒', 'Objets', 'Objects', 'Ordinateur portable', 'Ordinateur fixe', 'Laptop', 'Desktop computer'),
('objects', '🎒', 'Objets', 'Objects', 'Clavier', 'Souris', 'Keyboard', 'Mouse'),
('objects', '🎒', 'Objets', 'Objects', 'Webcam', 'Appareil photo', 'Webcam', 'Camera'),
('objects', '🎒', 'Objets', 'Objects', 'Micro', 'Enceinte', 'Microphone', 'Speaker'),
('objects', '🎒', 'Objets', 'Objects', 'Drone', 'Cerf-volant', 'Drone', 'Kite'),
('objects', '🎒', 'Objets', 'Objects', 'Portefeuille', 'Porte-monnaie', 'Wallet', 'Purse'),
('objects', '🎒', 'Objets', 'Objects', 'Carte bancaire', 'Billet de banque', 'Bank card', 'Banknote'),
('objects', '🎒', 'Objets', 'Objects', 'Passeport', 'Carte d''identité', 'Passport', 'ID card'),
('objects', '🎒', 'Objets', 'Objects', 'Savon', 'Shampoing', 'Soap', 'Shampoo'),
('objects', '🎒', 'Objets', 'Objects', 'Rasoir', 'Pince à épiler', 'Razor', 'Tweezers'),
('objects', '🎒', 'Objets', 'Objects', 'Peigne', 'Brosse à cheveux', 'Comb', 'Hairbrush'),
('objects', '🎒', 'Objets', 'Objects', 'Parfum', 'Déodorant', 'Perfume', 'Deodorant'),
('objects', '🎒', 'Objets', 'Objects', 'Rouge à lèvres', 'Vernis à ongles', 'Lipstick', 'Nail polish'),
('objects', '🎒', 'Objets', 'Objects', 'Mouchoir', 'Papier toilette', 'Tissue', 'Toilet paper'),
('objects', '🎒', 'Objets', 'Objects', 'Pansement', 'Bandage', 'Plaster', 'Bandage'),
('objects', '🎒', 'Objets', 'Objects', 'Thermomètre', 'Balance', 'Thermometer', 'Scales'),
('objects', '🎒', 'Objets', 'Objects', 'Peluche', 'Poupée', 'Teddy bear', 'Doll'),
('objects', '🎒', 'Objets', 'Objects', 'Ballon', 'Bulle de savon', 'Balloon', 'Soap bubble'),
('objects', '🎒', 'Objets', 'Objects', 'Puzzle', 'Rubik''s Cube', 'Jigsaw', 'Rubik''s Cube'),
('objects', '🎒', 'Objets', 'Objects', 'Dé', 'Jeton', 'Dice', 'Token'),
('animals', '🐾', 'Animaux', 'Animals', 'Chat', 'Lion', 'Cat', 'Lion'),
('animals', '🐾', 'Animaux', 'Animals', 'Chien', 'Loup', 'Dog', 'Wolf'),
('animals', '🐾', 'Animaux', 'Animals', 'Dauphin', 'Requin', 'Dolphin', 'Shark'),
('animals', '🐾', 'Animaux', 'Animals', 'Aigle', 'Faucon', 'Eagle', 'Falcon'),
('animals', '🐾', 'Animaux', 'Animals', 'Grenouille', 'Crapaud', 'Frog', 'Toad'),
('animals', '🐾', 'Animaux', 'Animals', 'Abeille', 'Guêpe', 'Bee', 'Wasp'),
('animals', '🐾', 'Animaux', 'Animals', 'Cheval', 'Âne', 'Horse', 'Donkey'),
('animals', '🐾', 'Animaux', 'Animals', 'Tortue', 'Escargot', 'Turtle', 'Snail'),
('animals', '🐾', 'Animaux', 'Animals', 'Lapin', 'Hamster', 'Rabbit', 'Hamster'),
('animals', '🐾', 'Animaux', 'Animals', 'Papillon', 'Libellule', 'Butterfly', 'Dragonfly'),
('animals', '🐾', 'Animaux', 'Animals', 'Singe', 'Gorille', 'Monkey', 'Gorilla'),
('animals', '🐾', 'Animaux', 'Animals', 'Vache', 'Chèvre', 'Cow', 'Goat'),
('animals', '🐾', 'Animaux', 'Animals', 'Éléphant', 'Rhinocéros', 'Elephant', 'Rhino'),
('animals', '🐾', 'Animaux', 'Animals', 'Girafe', 'Zèbre', 'Giraffe', 'Zebra'),
('animals', '🐾', 'Animaux', 'Animals', 'Serpent', 'Lézard', 'Snake', 'Lizard'),
('animals', '🐾', 'Animaux', 'Animals', 'Poule', 'Canard', 'Chicken', 'Duck'),
('animals', '🐾', 'Animaux', 'Animals', 'Ours', 'Panda', 'Bear', 'Panda'),
('animals', '🐾', 'Animaux', 'Animals', 'Souris', 'Rat', 'Mouse', 'Rat'),
('animals', '🐾', 'Animaux', 'Animals', 'Tigre', 'Léopard', 'Tiger', 'Leopard'),
('animals', '🐾', 'Animaux', 'Animals', 'Baleine', 'Orque', 'Whale', 'Killer whale'),
('animals', '🐾', 'Animaux', 'Animals', 'Pieuvre', 'Méduse', 'Octopus', 'Jellyfish'),
('animals', '🐾', 'Animaux', 'Animals', 'Hippocampe', 'Étoile de mer', 'Seahorse', 'Starfish'),
('animals', '🐾', 'Animaux', 'Animals', 'Poisson rouge', 'Poisson-clown', 'Goldfish', 'Clownfish'),
('animals', '🐾', 'Animaux', 'Animals', 'Mouton', 'Lama', 'Sheep', 'Llama'),
('animals', '🐾', 'Animaux', 'Animals', 'Cochon', 'Sanglier', 'Pig', 'Wild boar'),
('animals', '🐾', 'Animaux', 'Animals', 'Cerf', 'Élan', 'Deer', 'Moose'),
('animals', '🐾', 'Animaux', 'Animals', 'Bison', 'Taureau', 'Bison', 'Bull'),
('animals', '🐾', 'Animaux', 'Animals', 'Kangourou', 'Koala', 'Kangaroo', 'Koala'),
('animals', '🐾', 'Animaux', 'Animals', 'Hérisson', 'Porc-épic', 'Hedgehog', 'Porcupine'),
('animals', '🐾', 'Animaux', 'Animals', 'Taupe', 'Marmotte', 'Mole', 'Groundhog'),
('animals', '🐾', 'Animaux', 'Animals', 'Loutre', 'Castor', 'Otter', 'Beaver'),
('animals', '🐾', 'Animaux', 'Animals', 'Blaireau', 'Raton laveur', 'Badger', 'Raccoon'),
('animals', '🐾', 'Animaux', 'Animals', 'Chauve-souris', 'Corbeau', 'Vampire bat', 'Raven'),
('animals', '🐾', 'Animaux', 'Animals', 'Pigeon', 'Mouette', 'Pigeon', 'Seagull'),
('animals', '🐾', 'Animaux', 'Animals', 'Perroquet', 'Toucan', 'Parrot', 'Toucan'),
('animals', '🐾', 'Animaux', 'Animals', 'Flamant rose', 'Autruche', 'Flamingo', 'Ostrich'),
('animals', '🐾', 'Animaux', 'Animals', 'Paon', 'Dinde', 'Peacock', 'Turkey'),
('animals', '🐾', 'Animaux', 'Animals', 'Cygne', 'Oie', 'Swan', 'Goose'),
('animals', '🐾', 'Animaux', 'Animals', 'Mouche', 'Moustique', 'Fly', 'Mosquito'),
('animals', '🐾', 'Animaux', 'Animals', 'Araignée', 'Scorpion', 'Spider', 'Scorpion'),
('animals', '🐾', 'Animaux', 'Animals', 'Coccinelle', 'Scarabée', 'Ladybird', 'Beetle'),
('animals', '🐾', 'Animaux', 'Animals', 'Mille-pattes', 'Chenille', 'Centipede', 'Caterpillar'),
('animals', '🐾', 'Animaux', 'Animals', 'Ver de terre', 'Limace', 'Earthworm', 'Slug'),
('animals', '🐾', 'Animaux', 'Animals', 'Tyrannosaure', 'Diplodocus', 'T. rex', 'Diplodocus'),
('animals', '🐾', 'Animaux', 'Animals', 'Mammouth', 'Tigre à dents de sabre', 'Mammoth', 'Sabre-toothed tiger'),
('animals', '🐾', 'Animaux', 'Animals', 'Licorne', 'Pégase', 'Unicorn', 'Pegasus'),
('animals', '🐾', 'Animaux', 'Animals', 'Dragon', 'Phénix', 'Dragon', 'Phoenix'),
('jobs', '💼', 'Métiers', 'Jobs', 'Médecin', 'Infirmier', 'Doctor', 'Nurse'),
('jobs', '💼', 'Métiers', 'Jobs', 'Pompier', 'Policier', 'Firefighter', 'Police officer'),
('jobs', '💼', 'Métiers', 'Jobs', 'Boulanger', 'Pâtissier', 'Baker', 'Pastry chef'),
('jobs', '💼', 'Métiers', 'Jobs', 'Pilote', 'Hôtesse de l''air', 'Pilot', 'Flight attendant'),
('jobs', '💼', 'Métiers', 'Jobs', 'Professeur', 'Directeur d''école', 'Teacher', 'Head teacher'),
('jobs', '💼', 'Métiers', 'Jobs', 'Cuisinier', 'Serveur', 'Chef', 'Waiter'),
('jobs', '💼', 'Métiers', 'Jobs', 'Avocat', 'Juge', 'Lawyer', 'Judge'),
('jobs', '💼', 'Métiers', 'Jobs', 'Coiffeur', 'Barbier', 'Hairdresser', 'Barber'),
('jobs', '💼', 'Métiers', 'Jobs', 'Plombier', 'Électricien', 'Plumber', 'Electrician'),
('jobs', '💼', 'Métiers', 'Jobs', 'Astronaute', 'Pilote de chasse', 'Astronaut', 'Fighter pilot'),
('jobs', '💼', 'Métiers', 'Jobs', 'Acteur', 'Chanteur', 'Actor', 'Singer'),
('jobs', '💼', 'Métiers', 'Jobs', 'Dentiste', 'Opticien', 'Dentist', 'Optician'),
('jobs', '💼', 'Métiers', 'Jobs', 'Journaliste', 'Écrivain', 'Journalist', 'Writer'),
('jobs', '💼', 'Métiers', 'Jobs', 'Facteur', 'Livreur', 'Postman', 'Delivery driver'),
('jobs', '💼', 'Métiers', 'Jobs', 'Vétérinaire', 'Éleveur', 'Vet', 'Farmer'),
('jobs', '💼', 'Métiers', 'Jobs', 'Footballeur', 'Arbitre', 'Footballer', 'Referee'),
('jobs', '💼', 'Métiers', 'Jobs', 'Architecte', 'Maçon', 'Architect', 'Builder'),
('jobs', '💼', 'Métiers', 'Jobs', 'Influenceur', 'Youtubeur', 'Influencer', 'YouTuber'),
('jobs', '💼', 'Métiers', 'Jobs', 'Psychologue', 'Coach de vie', 'Psychologist', 'Life coach'),
('jobs', '💼', 'Métiers', 'Jobs', 'Ambulancier', 'Secouriste', 'Paramedic', 'First-aider'),
('jobs', '💼', 'Métiers', 'Jobs', 'Détective', 'Espion', 'Detective', 'Spy'),
('jobs', '💼', 'Métiers', 'Jobs', 'Militaire', 'Gendarme', 'Soldier', 'Military policeman'),
('jobs', '💼', 'Métiers', 'Jobs', 'Garde du corps', 'Videur', 'Bodyguard', 'Bouncer'),
('jobs', '💼', 'Métiers', 'Jobs', 'Gardien de prison', 'Agent de sécurité', 'Prison guard', 'Security guard'),
('jobs', '💼', 'Métiers', 'Jobs', 'Agent immobilier', 'Vendeur de voitures', 'Estate agent', 'Car salesman'),
('jobs', '💼', 'Métiers', 'Jobs', 'Caissier', 'Vendeur', 'Cashier', 'Shop assistant'),
('jobs', '💼', 'Métiers', 'Jobs', 'Fleuriste', 'Jardinier', 'Florist', 'Gardener'),
('jobs', '💼', 'Métiers', 'Jobs', 'Boucher', 'Poissonnier', 'Butcher', 'Fishmonger'),
('jobs', '💼', 'Métiers', 'Jobs', 'Pizzaïolo', 'Crêpier', 'Pizza maker', 'Pancake maker'),
('jobs', '💼', 'Métiers', 'Jobs', 'Chauffeur de taxi', 'Chauffeur de bus', 'Taxi driver', 'Bus driver'),
('jobs', '💼', 'Métiers', 'Jobs', 'Conducteur de train', 'Contrôleur', 'Train driver', 'Ticket inspector'),
('jobs', '💼', 'Métiers', 'Jobs', 'Routier', 'Déménageur', 'Lorry driver', 'Removal man'),
('jobs', '💼', 'Métiers', 'Jobs', 'Capitaine de bateau', 'Pirate', 'Ship''s captain', 'Pirate'),
('jobs', '💼', 'Métiers', 'Jobs', 'Pêcheur', 'Chasseur', 'Fisherman', 'Hunter'),
('jobs', '💼', 'Métiers', 'Jobs', 'Agriculteur', 'Vigneron', 'Farmer', 'Winemaker'),
('jobs', '💼', 'Métiers', 'Jobs', 'Mécanicien', 'Garagiste', 'Mechanic', 'Garage owner'),
('jobs', '💼', 'Métiers', 'Jobs', 'Éboueur', 'Balayeur', 'Dustman', 'Street sweeper'),
('jobs', '💼', 'Métiers', 'Jobs', 'Développeur', 'Hacker', 'Developer', 'Hacker'),
('jobs', '💼', 'Métiers', 'Jobs', 'Photographe', 'Caméraman', 'Photographer', 'Cameraman'),
('jobs', '💼', 'Métiers', 'Jobs', 'Cascadeur', 'Acrobate', 'Stuntman', 'Acrobat'),
('jobs', '💼', 'Métiers', 'Jobs', 'Clown', 'Mime', 'Clown', 'Mime'),
('jobs', '💼', 'Métiers', 'Jobs', 'Magicien', 'Hypnotiseur', 'Magician', 'Hypnotist'),
('jobs', '💼', 'Métiers', 'Jobs', 'Humoriste', 'Animateur télé', 'Comedian', 'TV host'),
('jobs', '💼', 'Métiers', 'Jobs', 'DJ', 'Rappeur', 'DJ', 'Rapper'),
('jobs', '💼', 'Métiers', 'Jobs', 'Musicien', 'Chef d''orchestre', 'Musician', 'Conductor'),
('jobs', '💼', 'Métiers', 'Jobs', 'Peintre', 'Sculpteur', 'Painter', 'Sculptor'),
('jobs', '💼', 'Métiers', 'Jobs', 'Mannequin', 'Styliste', 'Model', 'Fashion designer'),
('jobs', '💼', 'Métiers', 'Jobs', 'Maquilleur', 'Tatoueur', 'Make-up artist', 'Tattoo artist'),
('jobs', '💼', 'Métiers', 'Jobs', 'Scientifique', 'Inventeur', 'Scientist', 'Inventor'),
('jobs', '💼', 'Métiers', 'Jobs', 'Maître-nageur', 'Moniteur de ski', 'Lifeguard', 'Ski instructor'),
('jobs', '💼', 'Métiers', 'Jobs', 'Entraîneur', 'Prof de sport', 'Coach', 'PE teacher'),
('jobs', '💼', 'Métiers', 'Jobs', 'Président', 'Ministre', 'President', 'Minister'),
('jobs', '💼', 'Métiers', 'Jobs', 'Prêtre', 'Moine', 'Priest', 'Monk'),
('jobs', '💼', 'Métiers', 'Jobs', 'Concierge', 'Femme de ménage', 'Caretaker', 'Cleaner'),
('jobs', '💼', 'Métiers', 'Jobs', 'Baby-sitter', 'Animateur de colo', 'Babysitter', 'Camp counsellor'),
('jobs', '💼', 'Métiers', 'Jobs', 'Stagiaire', 'Apprenti', 'Intern', 'Apprentice'),
('jobs', '💼', 'Métiers', 'Jobs', 'Patron', 'Secrétaire', 'Boss', 'Secretary'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Football', 'Rugby', 'Football', 'Rugby'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Tennis', 'Badminton', 'Tennis', 'Badminton'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Basket', 'Handball', 'Basketball', 'Handball'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Natation', 'Plongée', 'Swimming', 'Diving'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Ski', 'Snowboard', 'Skiing', 'Snowboarding'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Boxe', 'Judo', 'Boxing', 'Judo'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Yoga', 'Pilates', 'Yoga', 'Pilates'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Vélo', 'Course à pied', 'Cycling', 'Running'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Échecs', 'Dames', 'Chess', 'Checkers'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Bowling', 'Billard', 'Bowling', 'Pool'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Karaoké', 'Blind-test', 'Karaoke', 'Music quiz'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Surf', 'Skate', 'Surfing', 'Skateboarding'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Escalade', 'Randonnée', 'Climbing', 'Hiking'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Danse', 'Zumba', 'Dancing', 'Zumba'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Jeux vidéo', 'Jeux de société', 'Video games', 'Board games'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Golf', 'Mini-golf', 'Golf', 'Mini golf'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Ping-pong', 'Baby-foot', 'Table tennis', 'Table football'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Volley', 'Beach-volley', 'Volleyball', 'Beach volleyball'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Lutte', 'Sumo', 'Wrestling', 'Sumo'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Escrime', 'Tir à l''arc', 'Fencing', 'Archery'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Marathon', 'Sprint', 'Marathon', 'Sprint'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Gymnastique', 'Trampoline', 'Gymnastics', 'Trampolining'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Patinage artistique', 'Danse classique', 'Figure skating', 'Ballet'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Roller', 'Trottinette freestyle', 'Rollerblading', 'Freestyle scooter'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Parachute', 'Parapente', 'Skydiving', 'Paragliding'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Saut à l''élastique', 'Accrobranche', 'Bungee jumping', 'Treetop adventure'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Ski de fond', 'Raquettes', 'Cross-country skiing', 'Snowshoeing'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Luge', 'Bobsleigh', 'Luge', 'Bobsleigh'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Formule 1', 'Rallye', 'Formula 1', 'Rally'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Moto', 'Karting', 'Motorcycling', 'Go-karting'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'VTT', 'BMX', 'Mountain biking', 'BMX'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Musculation', 'CrossFit', 'Weightlifting', 'CrossFit'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Pêche', 'Chasse', 'Fishing', 'Hunting'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Jardinage', 'Bricolage', 'Gardening', 'DIY'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Cuisine', 'Pâtisserie', 'Cooking', 'Baking'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Tricot', 'Couture', 'Knitting', 'Sewing'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Peinture', 'Dessin', 'Painting', 'Drawing'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Poterie', 'Sculpture', 'Pottery', 'Sculpting'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Photo', 'Vidéo', 'Photography', 'Filmmaking'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Lecture', 'Écriture', 'Reading', 'Writing'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Théâtre', 'Improvisation', 'Acting', 'Improv'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Magie', 'Jonglage', 'Magic', 'Juggling'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Chorale', 'Karaoké', 'Choir', 'Karaoke'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Poker', 'Belote', 'Poker', 'Bridge'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Monopoly', 'Risk', 'Monopoly', 'Risk'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Uno', 'Bataille', 'Uno', 'Snap'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Scrabble', 'Mots croisés', 'Scrabble', 'Crosswords'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Sudoku', 'Puzzle', 'Sudoku', 'Jigsaw puzzle'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Cluedo', 'Escape game', 'Cluedo', 'Escape room'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Loup-garou', 'Imposteur', 'Werewolf', 'Imposter'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Cache-cache', 'Chat perché', 'Hide-and-seek', 'Tag'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Marelle', 'Corde à sauter', 'Hopscotch', 'Skipping'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Paintball', 'Airsoft', 'Paintball', 'Airsoft'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Méditation', 'Sieste', 'Meditation', 'Napping'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Shopping', 'Lèche-vitrines', 'Shopping', 'Window shopping'),
('sports', '⚽', 'Sports & loisirs', 'Sports & hobbies', 'Voyage', 'Road trip', 'Travelling', 'Road trip'),
('residence', '🏠', 'La résidence', 'Residence life', 'Salle cinéma', 'Salle commune', 'Cinema room', 'Common room'),
('residence', '🏠', 'La résidence', 'Residence life', 'Laverie', 'Séchoir', 'Laundry room', 'Drying rack'),
('residence', '🏠', 'La résidence', 'Residence life', 'Ascenseur', 'Escalier', 'Lift', 'Stairs'),
('residence', '🏠', 'La résidence', 'Residence life', 'Colocataire', 'Voisin', 'Flatmate', 'Neighbour'),
('residence', '🏠', 'La résidence', 'Residence life', 'Soirée pizza', 'Apéro', 'Pizza night', 'Drinks party'),
('residence', '🏠', 'La résidence', 'Residence life', 'Wi-Fi', 'Box internet', 'Wi-Fi', 'Router'),
('residence', '🏠', 'La résidence', 'Residence life', 'Boîte aux lettres', 'Colis', 'Letterbox', 'Parcel'),
('residence', '🏠', 'La résidence', 'Residence life', 'Badge', 'Clé', 'Key fob', 'Key'),
('residence', '🏠', 'La résidence', 'Residence life', 'Projecteur', 'Télévision', 'Projector', 'TV'),
('residence', '🏠', 'La résidence', 'Residence life', 'Imprimante', 'Scanner', 'Printer', 'Scanner'),
('residence', '🏠', 'La résidence', 'Residence life', 'Poubelle', 'Tri sélectif', 'Bin', 'Recycling'),
('residence', '🏠', 'La résidence', 'Residence life', 'Parking', 'Garage à vélos', 'Car park', 'Bike shed'),
('residence', '🏠', 'La résidence', 'Residence life', 'Sapin de Noël', 'Guirlande', 'Christmas tree', 'Fairy lights'),
('residence', '🏠', 'La résidence', 'Residence life', 'Secret Santa', 'Calendrier de l''Avent', 'Secret Santa', 'Advent calendar'),
('residence', '🏠', 'La résidence', 'Residence life', 'Gardien', 'Propriétaire', 'Caretaker', 'Landlord'),
('residence', '🏠', 'La résidence', 'Residence life', 'Studio', 'Chambre', 'Studio flat', 'Bedroom'),
('residence', '🏠', 'La résidence', 'Residence life', 'Digicode', 'Interphone', 'Door code', 'Intercom'),
('residence', '🏠', 'La résidence', 'Residence life', 'Clé perdue', 'Porte claquée', 'Lost key', 'Locked out'),
('residence', '🏠', 'La résidence', 'Residence life', 'Machine à laver', 'Sèche-linge', 'Washing machine', 'Tumble dryer'),
('residence', '🏠', 'La résidence', 'Residence life', 'Lessive', 'Adoucissant', 'Detergent', 'Fabric softener'),
('residence', '🏠', 'La résidence', 'Residence life', 'Linge oublié', 'Chaussette perdue', 'Forgotten laundry', 'Lost sock'),
('residence', '🏠', 'La résidence', 'Residence life', 'Alarme incendie', 'Sonnette', 'Fire alarm', 'Doorbell'),
('residence', '🏠', 'La résidence', 'Residence life', 'Extincteur', 'Détecteur de fumée', 'Fire extinguisher', 'Smoke detector'),
('residence', '🏠', 'La résidence', 'Residence life', 'Panne d''ascenseur', 'Coupure d''électricité', 'Broken lift', 'Power cut'),
('residence', '🏠', 'La résidence', 'Residence life', 'Fuite d''eau', 'Lavabo bouché', 'Water leak', 'Blocked sink'),
('residence', '🏠', 'La résidence', 'Residence life', 'Eau chaude', 'Eau froide', 'Hot water', 'Cold water'),
('residence', '🏠', 'La résidence', 'Residence life', 'Déménagement', 'Emménagement', 'Moving out', 'Moving in'),
('residence', '🏠', 'La résidence', 'Residence life', 'Voisin bruyant', 'Voisin fêtard', 'Noisy neighbour', 'Party-loving neighbour'),
('residence', '🏠', 'La résidence', 'Residence life', 'Musique trop forte', 'Perceuse du dimanche', 'Loud music', 'Sunday drilling'),
('residence', '🏠', 'La résidence', 'Residence life', 'Odeur de cuisine', 'Odeur de poubelle', 'Cooking smell', 'Bin smell'),
('residence', '🏠', 'La résidence', 'Residence life', 'Vaisselle sale', 'Évier plein', 'Dirty dishes', 'Full sink'),
('residence', '🏠', 'La résidence', 'Residence life', 'Tour de ménage', 'Tour de vaisselle', 'Cleaning rota', 'Washing-up rota'),
('residence', '🏠', 'La résidence', 'Residence life', 'Livreur perdu', 'Facteur', 'Lost delivery driver', 'Postman'),
('residence', '🏠', 'La résidence', 'Residence life', 'Colis volé', 'Colis en retard', 'Stolen parcel', 'Late parcel'),
('residence', '🏠', 'La résidence', 'Residence life', 'Réception', 'Bureau du gardien', 'Reception', 'Caretaker''s office'),
('residence', '🏠', 'La résidence', 'Residence life', 'Tableau d''affichage', 'Groupe WhatsApp', 'Notice board', 'WhatsApp group'),
('residence', '🏠', 'La résidence', 'Residence life', 'Règlement intérieur', 'Mot dans le hall', 'House rules', 'Note in the lobby'),
('residence', '🏠', 'La résidence', 'Residence life', 'Salle de sport', 'Salle d''étude', 'Gym', 'Study room'),
('residence', '🏠', 'La résidence', 'Residence life', 'Jardin partagé', 'Terrasse commune', 'Shared garden', 'Shared terrace'),
('residence', '🏠', 'La résidence', 'Residence life', 'Barbecue', 'Pique-nique', 'Barbecue', 'Picnic'),
('residence', '🏠', 'La résidence', 'Residence life', 'Crémaillère', 'Fête des voisins', 'Housewarming', 'Neighbours'' day'),
('residence', '🏠', 'La résidence', 'Residence life', 'Soirée jeux', 'Soirée film', 'Game night', 'Film night'),
('residence', '🏠', 'La résidence', 'Residence life', 'Soirée karaoké', 'Blind test', 'Karaoke night', 'Music quiz'),
('residence', '🏠', 'La résidence', 'Residence life', 'Tournoi de FIFA', 'Tournoi de ping-pong', 'FIFA tournament', 'Table tennis tournament'),
('residence', '🏠', 'La résidence', 'Residence life', 'Atelier cuisine', 'Repas partagé', 'Cooking class', 'Shared meal'),
('residence', '🏠', 'La résidence', 'Residence life', 'Boîte à dons', 'Troc', 'Giveaway box', 'Swap'),
('residence', '🏠', 'La résidence', 'Residence life', 'Boîte à livres', 'Bibliothèque', 'Book box', 'Library'),
('residence', '🏠', 'La résidence', 'Residence life', 'Prêt de sel', 'Prêt d''œufs', 'Borrowing salt', 'Borrowing eggs'),
('residence', '🏠', 'La résidence', 'Residence life', 'Aspirateur partagé', 'Outils partagés', 'Shared vacuum', 'Shared tools'),
('residence', '🏠', 'La résidence', 'Residence life', 'Local poubelles', 'Local à vélos', 'Bin room', 'Bike room'),
('residence', '🏠', 'La résidence', 'Residence life', 'Caméra de surveillance', 'Vigile', 'Security camera', 'Security guard'),
('residence', '🏠', 'La résidence', 'Residence life', 'Double des clés', 'Serrure', 'Spare key', 'Lock'),
('residence', '🏠', 'La résidence', 'Residence life', 'Paillasson', 'Porte d''entrée', 'Doormat', 'Front door'),
('residence', '🏠', 'La résidence', 'Residence life', 'Lit superposé', 'Canapé-lit', 'Bunk bed', 'Sofa bed'),
('residence', '🏠', 'La résidence', 'Residence life', 'Plaque de cuisson', 'Micro-ondes', 'Hob', 'Microwave'),
('residence', '🏠', 'La résidence', 'Residence life', 'Mini-frigo', 'Glacière', 'Mini fridge', 'Cool box'),
('residence', '🏠', 'La résidence', 'Residence life', 'Multiprise', 'Rallonge', 'Power strip', 'Extension lead'),
('residence', '🏠', 'La résidence', 'Residence life', 'Étudiant étranger', 'Touriste', 'International student', 'Tourist'),
('residence', '🏠', 'La résidence', 'Residence life', 'Colocation', 'Résidence étudiante', 'Flat-share', 'Student residence'),
('residence', '🏠', 'La résidence', 'Residence life', 'Chat du quartier', 'Pigeon du balcon', 'Local cat', 'Balcony pigeon'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Titanic', 'Avatar', 'Titanic', 'Avatar'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Harry Potter', 'Le Seigneur des anneaux', 'Harry Potter', 'The Lord of the Rings'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Star Wars', 'Star Trek', 'Star Wars', 'Star Trek'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Le Roi Lion', 'Le Livre de la jungle', 'The Lion King', 'The Jungle Book'),
('movies', '🎬', 'Films & séries', 'Films & series', 'La Reine des neiges', 'Raiponce', 'Frozen', 'Tangled'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Batman', 'Spider-Man', 'Batman', 'Spider-Man'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Friends', 'How I Met Your Mother', 'Friends', 'How I Met Your Mother'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Stranger Things', 'Mercredi', 'Stranger Things', 'Wednesday'),
('movies', '🎬', 'Films & séries', 'Films & series', 'La Casa de Papel', 'Lupin', 'Money Heist', 'Lupin'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Shrek', 'L''Âge de glace', 'Shrek', 'Ice Age'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Les Simpson', 'Les Griffin', 'The Simpsons', 'Family Guy'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Toy Story', 'Cars', 'Toy Story', 'Cars'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Jurassic Park', 'King Kong', 'Jurassic Park', 'King Kong'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Pirates des Caraïbes', 'Indiana Jones', 'Pirates of the Caribbean', 'Indiana Jones'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Le Loup-Garou (émission)', 'Koh-Lanta', 'Werewolf (TV show)', 'Survivor'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Barbie', 'Oppenheimer', 'Barbie', 'Oppenheimer'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Le Parrain', 'Scarface', 'The Godfather', 'Scarface'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Matrix', 'Inception', 'The Matrix', 'Inception'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Terminator', 'RoboCop', 'Terminator', 'RoboCop'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Alien', 'Predator', 'Alien', 'Predator'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Retour vers le futur', 'SOS Fantômes', 'Back to the Future', 'Ghostbusters'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Forrest Gump', 'Seul au monde', 'Forrest Gump', 'Cast Away'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Rocky', 'Creed', 'Rocky', 'Creed'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Fast and Furious', 'Taxi (film)', 'Fast & Furious', 'Need for Speed'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Mission impossible', 'James Bond', 'Mission: Impossible', 'James Bond'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Avengers', 'Justice League', 'Avengers', 'Justice League'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Iron Man', 'Captain America', 'Iron Man', 'Captain America'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Superman', 'Wonder Woman', 'Superman', 'Wonder Woman'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Deadpool', 'Wolverine', 'Deadpool', 'Wolverine'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Black Panther', 'Thor', 'Black Panther', 'Thor'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Le Joker', 'Harley Quinn', 'Joker', 'Harley Quinn'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Twilight', 'Vampire Diaries', 'Twilight', 'The Vampire Diaries'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Dune', 'Interstellar', 'Dune', 'Interstellar'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Les Dents de la mer', 'Piranha', 'Jaws', 'Piranha'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Ça', 'Chucky', 'It', 'Chucky'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Scream', 'Halloween (film)', 'Scream', 'Halloween (film)'),
('movies', '🎬', 'Films & séries', 'Films & series', 'L''Exorciste', 'Conjuring', 'The Exorcist', 'The Conjuring'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Saw', 'Destination finale', 'Saw', 'Final Destination'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Maman, j''ai raté l''avion', 'Le Grinch', 'Home Alone', 'The Grinch'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Charlie et la chocolaterie', 'Alice au pays des merveilles', 'Charlie and the Chocolate Factory', 'Alice in Wonderland'),
('movies', '🎬', 'Films & séries', 'Films & series', 'La La Land', 'Grease', 'La La Land', 'Grease'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Intouchables', 'Bienvenue chez les Ch''tis', 'The Intouchables', 'Welcome to the Sticks'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Le Dîner de cons', 'Le Père Noël est une ordure', 'The Dinner Game', 'Santa Claus Is a Stinker'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Les Visiteurs', 'Astérix : Mission Cléopâtre', 'The Visitors', 'Asterix: Mission Cleopatra'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Amélie Poulain', 'Ratatouille', 'Amélie', 'Ratatouille'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Le Monde de Nemo', 'La Petite Sirène', 'Finding Nemo', 'The Little Mermaid'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Monstres et Cie', 'Vice-versa', 'Monsters, Inc.', 'Inside Out'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Là-haut', 'Wall-E', 'Up', 'WALL-E'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Aladdin', 'Hercule', 'Aladdin', 'Hercules'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Mulan', 'Pocahontas', 'Mulan', 'Pocahontas'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Cendrillon', 'Blanche-Neige', 'Cinderella', 'Snow White'),
('movies', '🎬', 'Films & séries', 'Films & series', 'La Belle et la Bête', 'La Belle au bois dormant', 'Beauty and the Beast', 'Sleeping Beauty'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Vaiana', 'Encanto', 'Moana', 'Encanto'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Madagascar', 'Kung Fu Panda', 'Madagascar', 'Kung Fu Panda'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Moi, moche et méchant', 'Les Minions', 'Despicable Me', 'Minions'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Le Voyage de Chihiro', 'Mon voisin Totoro', 'Spirited Away', 'My Neighbour Totoro'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Naruto', 'One Piece', 'Naruto', 'One Piece'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Pokémon', 'Digimon', 'Pokémon', 'Digimon'),
('movies', '🎬', 'Films & séries', 'Films & series', 'L''Attaque des titans', 'Demon Slayer', 'Attack on Titan', 'Demon Slayer'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Bob l''éponge', 'Les Totally Spies', 'SpongeBob', 'Totally Spies'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Tom et Jerry', 'Titi et Grosminet', 'Tom and Jerry', 'Tweety and Sylvester'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Scooby-Doo', 'La Famille Addams', 'Scooby-Doo', 'The Addams Family'),
('movies', '🎬', 'Films & séries', 'Films & series', 'The Walking Dead', 'The Last of Us', 'The Walking Dead', 'The Last of Us'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Grey''s Anatomy', 'Dr House', 'Grey''s Anatomy', 'House'),
('movies', '🎬', 'Films & séries', 'Films & series', 'The Office', 'Brooklyn Nine-Nine', 'The Office', 'Brooklyn Nine-Nine'),
('movies', '🎬', 'Films & séries', 'Films & series', 'The Big Bang Theory', 'Malcolm', 'The Big Bang Theory', 'Malcolm in the Middle'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Kaamelott', 'Vikings', 'Kaamelott', 'Vikings'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Gossip Girl', 'Emily in Paris', 'Gossip Girl', 'Emily in Paris'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Top Chef', 'Le Meilleur Pâtissier', 'Top Chef', 'Bake Off'),
('movies', '🎬', 'Films & séries', 'Films & series', 'The Voice', 'Star Academy', 'The Voice', 'Pop Idol'),
('movies', '🎬', 'Films & séries', 'Films & series', 'Les Marseillais', 'Secret Story', 'Love Island', 'Big Brother'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Père Noël', 'Lutin', 'Santa Claus', 'Elf'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Bûche', 'Galette des rois', 'Yule log', 'King cake'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Cadeau', 'Chaussette', 'Present', 'Stocking'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Renne', 'Traîneau', 'Reindeer', 'Sleigh'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Bonhomme de neige', 'Igloo', 'Snowman', 'Igloo'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Réveillon', 'Nouvel an', 'Christmas Eve', 'New Year''s Eve'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Champagne', 'Vin chaud', 'Champagne', 'Mulled wine'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Guirlande', 'Boule de Noël', 'Tinsel', 'Bauble'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Halloween', 'Carnaval', 'Halloween', 'Carnival'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Feu d''artifice', 'Pétard', 'Fireworks', 'Firecracker'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Pâques', 'Chasse aux œufs', 'Easter', 'Egg hunt'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Mère Noël', 'Grand-mère', 'Mrs Claus', 'Grandma'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Cheminée', 'Feu de bois', 'Fireplace', 'Log fire'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Pain d''épices', 'Biscuit de Noël', 'Gingerbread', 'Christmas biscuit'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Foie gras', 'Saumon fumé', 'Foie gras', 'Smoked salmon'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Marrons chauds', 'Pommes d''amour', 'Roasted chestnuts', 'Toffee apples'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Papillote', 'Chocolats de Noël', 'Christmas cracker', 'Christmas chocolates'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Marché de Noël', 'Vide-grenier', 'Christmas market', 'Car boot sale'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Chant de Noël', 'Berceuse', 'Christmas carol', 'Lullaby'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Étoile du sapin', 'Ange de Noël', 'Tree star', 'Christmas angel'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Crèche de Noël', 'Village miniature', 'Nativity scene', 'Miniature village'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Pull moche', 'Bonnet de Noël', 'Ugly jumper', 'Santa hat'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Papier cadeau', 'Ruban', 'Wrapping paper', 'Ribbon'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Lettre au Père Noël', 'Carte de vœux', 'Letter to Santa', 'Greetings card'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Liste de cadeaux', 'Liste de courses', 'Wish list', 'Shopping list'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Pôle Nord', 'Laponie', 'North Pole', 'Lapland'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Neige', 'Verglas', 'Snow', 'Black ice'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Boule de neige', 'Bataille d''oreillers', 'Snowball', 'Pillow fight'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Patin à glace', 'Luge', 'Ice skates', 'Sledge'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Film de Noël', 'Comédie romantique', 'Christmas film', 'Romantic comedy'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Compte à rebours', 'Douze coups de minuit', 'Countdown', 'Stroke of midnight'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Bonnes résolutions', 'Régime', 'New Year''s resolutions', 'Diet'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Confettis', 'Serpentins', 'Confetti', 'Streamers'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Cotillons', 'Déguisement', 'Party favours', 'Costume'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Citrouille', 'Toile d''araignée', 'Pumpkin', 'Cobweb'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Sorcière', 'Vampire', 'Witch', 'Vampire'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Fantôme', 'Zombie', 'Ghost', 'Zombie'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Squelette', 'Momie', 'Skeleton', 'Mummy'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Bonbons d''Halloween', 'Œufs en chocolat', 'Halloween sweets', 'Chocolate eggs'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Lapin de Pâques', 'Cloches de Pâques', 'Easter Bunny', 'Easter bells'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Saint-Valentin', 'Mariage', 'Valentine''s Day', 'Wedding'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Bouquet de fleurs', 'Boîte de chocolats', 'Bunch of flowers', 'Box of chocolates'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Bague', 'Alliance', 'Ring', 'Wedding ring'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Gâteau d''anniversaire', 'Pièce montée', 'Birthday cake', 'Wedding cake'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Bougies d''anniversaire', 'Cierge magique', 'Birthday candles', 'Sparkler'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Fête surprise', 'Enterrement de vie de célibataire', 'Surprise party', 'Hen or stag night'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Baptême', 'Baby shower', 'Christening', 'Baby shower'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Fête des mères', 'Fête des pères', 'Mother''s Day', 'Father''s Day'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Fête de la musique', 'Festival', 'World Music Day', 'Festival'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Chandeleur', 'Mardi gras', 'Pancake Day', 'Mardi Gras'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Poisson d''avril', 'Vendredi 13', 'April Fool''s Day', 'Friday the 13th'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Aïd', 'Ramadan', 'Eid', 'Ramadan'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Rentrée', 'Grandes vacances', 'Back to school', 'Summer holidays'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Remise de diplôme', 'Bal de promo', 'Graduation', 'Prom'),
('christmas', '🎄', 'Noël & fêtes', 'Christmas & holidays', 'Pendaison de crémaillère', 'Pot de départ', 'Housewarming', 'Leaving do'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Instagram', 'TikTok', 'Instagram', 'TikTok'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'WhatsApp', 'Messenger', 'WhatsApp', 'Messenger'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Netflix', 'Disney+', 'Netflix', 'Disney+'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'McDonald''s', 'Burger King', 'McDonald''s', 'Burger King'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Coca-Cola', 'Pepsi', 'Coca-Cola', 'Pepsi'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Nike', 'Adidas', 'Nike', 'Adidas'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Apple', 'Samsung', 'Apple', 'Samsung'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Google', 'Wikipédia', 'Google', 'Wikipedia'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Spotify', 'Deezer', 'Spotify', 'Apple Music'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Uber', 'Taxi', 'Uber', 'Taxi'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Amazon', 'Vinted', 'Amazon', 'eBay'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Lego', 'Playmobil', 'Lego', 'Playmobil'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'PlayStation', 'Xbox', 'PlayStation', 'Xbox'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'IKEA', 'Leroy Merlin', 'IKEA', 'B&Q'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Snapchat', 'BeReal', 'Snapchat', 'BeReal'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Facebook', 'LinkedIn', 'Facebook', 'LinkedIn'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'YouTube', 'Twitch', 'YouTube', 'Twitch'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Discord', 'Telegram', 'Discord', 'Telegram'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Zoom', 'Skype', 'Zoom', 'Skype'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Gmail', 'Outlook', 'Gmail', 'Outlook'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Google Maps', 'Waze', 'Google Maps', 'Waze'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Tinder', 'Bumble', 'Tinder', 'Bumble'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Prime Video', 'Canal+', 'Prime Video', 'Sky'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Leboncoin', 'eBay', 'Gumtree', 'Craigslist'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Shein', 'Temu', 'Shein', 'Temu'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Zara', 'H&M', 'Zara', 'H&M'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Uniqlo', 'Primark', 'Uniqlo', 'Primark'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Levi''s', 'Lacoste', 'Levi''s', 'Ralph Lauren'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Puma', 'Reebok', 'Puma', 'Reebok'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Converse', 'Vans', 'Converse', 'Vans'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Crocs', 'Birkenstock', 'Crocs', 'Birkenstock'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Louis Vuitton', 'Gucci', 'Louis Vuitton', 'Gucci'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Chanel', 'Dior', 'Chanel', 'Dior'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Rolex', 'Cartier', 'Rolex', 'Cartier'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Sephora', 'L''Oréal', 'Sephora', 'L''Oréal'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'KFC', 'Popeyes', 'KFC', 'Popeyes'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Subway', 'Domino''s', 'Subway', 'Domino''s'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Uber Eats', 'Deliveroo', 'Uber Eats', 'Deliveroo'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Red Bull', 'Monster', 'Red Bull', 'Monster'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Fanta', 'Orangina', 'Fanta', 'Sprite'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Oasis', 'Capri-Sun', 'Ribena', 'Capri-Sun'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Evian', 'Perrier', 'Evian', 'Perrier'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Haribo', 'Carambar', 'Haribo', 'Skittles'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Kinder', 'Milka', 'Kinder', 'Milka'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Oreo', 'Prince', 'Oreo', 'Digestive'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Mars', 'Snickers', 'Mars bar', 'Snickers'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Twix', 'KitKat', 'Twix', 'KitKat'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'M&M''s', 'Smarties', 'M&M''s', 'Smarties'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Pringles', 'Lay''s', 'Pringles', 'Doritos'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Danone', 'Yoplait', 'Danone', 'Yoplait'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Carrefour', 'Auchan', 'Tesco', 'Sainsbury''s'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Lidl', 'Aldi', 'Lidl', 'Aldi'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Monoprix', 'Franprix', 'Waitrose', 'Marks & Spencer'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Decathlon', 'Go Sport', 'Decathlon', 'Sports Direct'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Fnac', 'Darty', 'Waterstones', 'Currys'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Action', 'Gifi', 'Poundland', 'B&M'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Tesla', 'Ferrari', 'Tesla', 'Ferrari'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Renault', 'Peugeot', 'Ford', 'Vauxhall'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'BMW', 'Mercedes', 'BMW', 'Mercedes'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Porsche', 'Lamborghini', 'Porsche', 'Lamborghini'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'SNCF', 'RATP', 'National Rail', 'Transport for London'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Air France', 'Ryanair', 'British Airways', 'Ryanair'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Booking', 'Airbnb', 'Booking.com', 'Airbnb'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'BlaBlaCar', 'FlixBus', 'BlaBlaCar', 'FlixBus'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Nintendo Switch', 'Game Boy', 'Nintendo Switch', 'Game Boy'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'ChatGPT', 'Siri', 'ChatGPT', 'Siri'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'AirPods', 'JBL', 'AirPods', 'JBL'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'GoPro', 'Polaroid', 'GoPro', 'Polaroid'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Bic', 'Post-it', 'Bic', 'Post-it'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'Barbie', 'Polly Pocket', 'Barbie', 'Polly Pocket'),
('brands', '🏷️', 'Marques & apps', 'Brands & apps', 'PayPal', 'Lydia', 'PayPal', 'Revolut'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'France', 'Belgique', 'France', 'Belgium'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Espagne', 'Portugal', 'Spain', 'Portugal'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Italie', 'Grèce', 'Italy', 'Greece'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Allemagne', 'Autriche', 'Germany', 'Austria'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Pays-Bas', 'Danemark', 'Netherlands', 'Denmark'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Suède', 'Norvège', 'Sweden', 'Norway'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Angleterre', 'Écosse', 'England', 'Scotland'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Irlande', 'Pays de Galles', 'Ireland', 'Wales'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'États-Unis', 'Canada', 'United States', 'Canada'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Mexique', 'Colombie', 'Mexico', 'Colombia'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Brésil', 'Argentine', 'Brazil', 'Argentina'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Cuba', 'Jamaïque', 'Cuba', 'Jamaica'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Maroc', 'Algérie', 'Morocco', 'Algeria'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Tunisie', 'Égypte', 'Tunisia', 'Egypt'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Sénégal', 'Côte d''Ivoire', 'Senegal', 'Ivory Coast'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Chine', 'Japon', 'China', 'Japan'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Corée du Sud', 'Corée du Nord', 'South Korea', 'North Korea'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Thaïlande', 'Vietnam', 'Thailand', 'Vietnam'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Inde', 'Pakistan', 'India', 'Pakistan'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Australie', 'Nouvelle-Zélande', 'Australia', 'New Zealand'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Paris', 'Londres', 'Paris', 'London'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Marseille', 'Nice', 'Marseille', 'Nice'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Lyon', 'Bordeaux', 'Lyon', 'Bordeaux'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Lille', 'Strasbourg', 'Lille', 'Strasbourg'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Toulouse', 'Montpellier', 'Toulouse', 'Montpellier'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Nantes', 'Rennes', 'Nantes', 'Rennes'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Saint-Ouen', 'Montreuil', 'Saint-Ouen', 'Montreuil'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Bruxelles', 'Amsterdam', 'Brussels', 'Amsterdam'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Rome', 'Athènes', 'Rome', 'Athens'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Venise', 'Florence', 'Venice', 'Florence'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Barcelone', 'Madrid', 'Barcelona', 'Madrid'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Berlin', 'Vienne', 'Berlin', 'Vienna'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'New York', 'Chicago', 'New York', 'Chicago'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Los Angeles', 'Las Vegas', 'Los Angeles', 'Las Vegas'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Tokyo', 'Séoul', 'Tokyo', 'Seoul'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Dubaï', 'Doha', 'Dubai', 'Doha'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Marrakech', 'Casablanca', 'Marrakesh', 'Casablanca'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Rio de Janeiro', 'Buenos Aires', 'Rio de Janeiro', 'Buenos Aires'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Guadeloupe', 'Martinique', 'Guadeloupe', 'Martinique'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'La Réunion', 'Île Maurice', 'Réunion Island', 'Mauritius'),
('countries', '🌍', 'Pays & villes', 'Countries & cities', 'Bali', 'Hawaï', 'Bali', 'Hawaii'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Kylian Mbappé', 'Antoine Griezmann', 'Kylian Mbappé', 'Antoine Griezmann'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Lionel Messi', 'Cristiano Ronaldo', 'Lionel Messi', 'Cristiano Ronaldo'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Zinédine Zidane', 'Thierry Henry', 'Zinedine Zidane', 'Thierry Henry'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Pelé', 'Diego Maradona', 'Pelé', 'Diego Maradona'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'LeBron James', 'Michael Jordan', 'LeBron James', 'Michael Jordan'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Tony Parker', 'Victor Wembanyama', 'Tony Parker', 'Victor Wembanyama'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Rafael Nadal', 'Roger Federer', 'Rafael Nadal', 'Roger Federer'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Teddy Riner', 'Léon Marchand', 'Teddy Riner', 'Léon Marchand'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Mohamed Ali', 'Mike Tyson', 'Muhammad Ali', 'Mike Tyson'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Beyoncé', 'Rihanna', 'Beyoncé', 'Rihanna'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Taylor Swift', 'Ariana Grande', 'Taylor Swift', 'Ariana Grande'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Lady Gaga', 'Katy Perry', 'Lady Gaga', 'Katy Perry'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Michael Jackson', 'Prince', 'Michael Jackson', 'Prince'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Madonna', 'Britney Spears', 'Madonna', 'Britney Spears'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Elvis Presley', 'Johnny Hallyday', 'Elvis Presley', 'Johnny Cash'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Drake', 'Eminem', 'Drake', 'Eminem'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Jay-Z', 'Snoop Dogg', 'Jay-Z', 'Snoop Dogg'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Bruno Mars', 'The Weeknd', 'Bruno Mars', 'The Weeknd'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Justin Bieber', 'Harry Styles', 'Justin Bieber', 'Harry Styles'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Billie Eilish', 'Dua Lipa', 'Billie Eilish', 'Dua Lipa'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Aya Nakamura', 'Angèle', 'Aya Nakamura', 'Angèle'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Céline Dion', 'Édith Piaf', 'Céline Dion', 'Édith Piaf'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Stromae', 'Orelsan', 'Stromae', 'Orelsan'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Jul', 'Soprano', 'Jul', 'Soprano'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Booba', 'Kaaris', 'Booba', 'Kaaris'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Omar Sy', 'Jamel Debbouze', 'Omar Sy', 'Jamel Debbouze'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Gad Elmaleh', 'Kev Adams', 'Rowan Atkinson', 'Ricky Gervais'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Jean Dujardin', 'Vincent Cassel', 'Jean Dujardin', 'Vincent Cassel'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Louis de Funès', 'Charlie Chaplin', 'Louis de Funès', 'Charlie Chaplin'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Leonardo DiCaprio', 'Brad Pitt', 'Leonardo DiCaprio', 'Brad Pitt'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Tom Cruise', 'Keanu Reeves', 'Tom Cruise', 'Keanu Reeves'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Will Smith', 'Dwayne Johnson', 'Will Smith', 'Dwayne Johnson'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Angelina Jolie', 'Scarlett Johansson', 'Angelina Jolie', 'Scarlett Johansson'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Zendaya', 'Emma Watson', 'Zendaya', 'Emma Watson'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Squeezie', 'Cyprien', 'MrBeast', 'PewDiePie'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Steve Jobs', 'Bill Gates', 'Steve Jobs', 'Bill Gates'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Elon Musk', 'Jeff Bezos', 'Elon Musk', 'Jeff Bezos'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Napoléon', 'Louis XIV', 'Napoleon', 'Louis XIV'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Jeanne d''Arc', 'Cléopâtre', 'Joan of Arc', 'Cleopatra'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Léonard de Vinci', 'Michel-Ange', 'Leonardo da Vinci', 'Michelangelo'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Picasso', 'Van Gogh', 'Picasso', 'Van Gogh'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Victor Hugo', 'Molière', 'Victor Hugo', 'Shakespeare'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Nelson Mandela', 'Martin Luther King', 'Nelson Mandela', 'Martin Luther King'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Gandhi', 'Mère Teresa', 'Gandhi', 'Mother Teresa'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Charles de Gaulle', 'Winston Churchill', 'Charles de Gaulle', 'Winston Churchill'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Neil Armstrong', 'Thomas Pesquet', 'Neil Armstrong', 'Buzz Aldrin'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Mario', 'Sonic', 'Mario', 'Sonic'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Pikachu', 'Kirby', 'Pikachu', 'Kirby'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Lara Croft', 'Indiana Jones', 'Lara Croft', 'Indiana Jones'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Mickey', 'Donald', 'Mickey Mouse', 'Donald Duck'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Arsène Lupin', 'Robin des Bois', 'Arsène Lupin', 'Robin Hood'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Zorro', 'D''Artagnan', 'Zorro', 'D''Artagnan'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Dracula', 'Frankenstein', 'Dracula', 'Frankenstein'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Peter Pan', 'Pinocchio', 'Peter Pan', 'Pinocchio'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Dumbledore', 'Gandalf', 'Dumbledore', 'Gandalf'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Dark Vador', 'Voldemort', 'Darth Vader', 'Voldemort'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Zeus', 'Poséidon', 'Zeus', 'Poseidon'),
('stars', '⭐', 'Stars & personnages', 'Stars & characters', 'Thanos', 'Hulk', 'Thanos', 'Hulk'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Pluie', 'Grêle', 'Rain', 'Hail'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Orage', 'Tempête', 'Thunderstorm', 'Storm'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Éclair', 'Tonnerre', 'Lightning', 'Thunder'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Tornade', 'Ouragan', 'Tornado', 'Hurricane'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Brouillard', 'Nuage', 'Fog', 'Cloud'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Canicule', 'Sécheresse', 'Heatwave', 'Drought'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Arc-en-ciel', 'Aurore boréale', 'Rainbow', 'Northern lights'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Soleil', 'Lune', 'Sun', 'Moon'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Étoile', 'Planète', 'Star', 'Planet'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Lever du soleil', 'Coucher du soleil', 'Sunrise', 'Sunset'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Printemps', 'Été', 'Spring', 'Summer'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Automne', 'Hiver', 'Autumn', 'Winter'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Rose', 'Tulipe', 'Rose', 'Tulip'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Tournesol', 'Marguerite', 'Sunflower', 'Daisy'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Trèfle', 'Herbe', 'Clover', 'Grass'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Palmier', 'Cocotier', 'Palm tree', 'Coconut tree'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Feuille', 'Pétale', 'Leaf', 'Petal'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Fruit', 'Légume', 'Fruit', 'Vegetable'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Caillou', 'Rocher', 'Pebble', 'Rock'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Cristal', 'Diamant', 'Crystal', 'Diamond'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Or', 'Argent', 'Gold', 'Silver'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Lave', 'Feu', 'Lava', 'Fire'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Fumée', 'Vapeur', 'Smoke', 'Steam'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Vague', 'Marée', 'Wave', 'Tide'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Tsunami', 'Inondation', 'Tsunami', 'Flood'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Tremblement de terre', 'Avalanche', 'Earthquake', 'Avalanche'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Coquillage', 'Perle', 'Seashell', 'Pearl'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Toile d''araignée', 'Ruche', 'Spider''s web', 'Beehive'),
('nature', '🌦️', 'Nature & météo', 'Nature & weather', 'Fossile', 'Dinosaure', 'Fossil', 'Dinosaur'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'T-shirt', 'Débardeur', 'T-shirt', 'Tank top'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Chemise', 'Polo', 'Shirt', 'Polo shirt'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Pull', 'Sweat à capuche', 'Jumper', 'Hoodie'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Gilet', 'Veste', 'Cardigan', 'Jacket'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Manteau', 'Doudoune', 'Coat', 'Puffer jacket'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Blouson en cuir', 'Veste en jean', 'Leather jacket', 'Denim jacket'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Costume', 'Smoking', 'Suit', 'Tuxedo'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Robe', 'Jupe', 'Dress', 'Skirt'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Jean', 'Pantalon', 'Jeans', 'Trousers'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Legging', 'Collants', 'Leggings', 'Tights'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Jogging', 'Survêtement', 'Joggers', 'Tracksuit'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Short', 'Bermuda', 'Shorts', 'Cargo shorts'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Pyjama', 'Peignoir', 'Pyjamas', 'Dressing gown'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Maillot de bain', 'Combinaison de plongée', 'Swimsuit', 'Wetsuit'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Culotte', 'Caleçon', 'Knickers', 'Boxer shorts'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Chaussettes', 'Chaussons', 'Socks', 'Slippers'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Baskets', 'Chaussures de foot', 'Trainers', 'Football boots'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Bottes', 'Bottes de pluie', 'Boots', 'Wellies'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Talons aiguilles', 'Ballerines', 'Stilettos', 'Ballet flats'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Sandales', 'Tongs', 'Sandals', 'Flip-flops'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Bonnet', 'Cagoule', 'Beanie', 'Balaclava'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Casquette', 'Bob', 'Cap', 'Bucket hat'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Chapeau de paille', 'Sombrero', 'Straw hat', 'Sombrero'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Écharpe', 'Foulard', 'Scarf', 'Headscarf'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Gants', 'Moufles', 'Gloves', 'Mittens'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Cravate', 'Nœud papillon', 'Tie', 'Bow tie'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Ceinture', 'Bretelles', 'Belt', 'Braces'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Sac à main', 'Banane (sac)', 'Handbag', 'Bumbag'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Collier', 'Bracelet', 'Necklace', 'Bracelet'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Boucles d''oreilles', 'Piercing', 'Earrings', 'Piercing'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Bague', 'Montre', 'Ring', 'Watch'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Lunettes de soleil', 'Masque de ski', 'Sunglasses', 'Ski goggles'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Tatouage', 'Henné', 'Tattoo', 'Henna'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Maquillage', 'Masque de beauté', 'Make-up', 'Face mask'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Mascara', 'Eye-liner', 'Mascara', 'Eyeliner'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Perruque', 'Extensions', 'Wig', 'Hair extensions'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Tresses', 'Dreadlocks', 'Braids', 'Dreadlocks'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Barbe', 'Moustache', 'Beard', 'Moustache'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Crâne rasé', 'Calvitie', 'Shaved head', 'Baldness'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Bouton', 'Fermeture éclair', 'Button', 'Zip'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Poche', 'Capuche', 'Pocket', 'Hood'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Uniforme', 'Déguisement', 'Uniform', 'Costume'),
('clothes', '👕', 'Vêtements & mode', 'Clothes & fashion', 'Armure', 'Gilet pare-balles', 'Armour', 'Bulletproof vest'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Mathématiques', 'Physique', 'Maths', 'Physics'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Histoire', 'Géographie', 'History', 'Geography'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Français', 'Philosophie', 'French', 'Philosophy'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Anglais', 'Espagnol', 'English', 'Spanish'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Musique', 'Arts plastiques', 'Music', 'Art'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Devoirs', 'Révisions', 'Homework', 'Revision'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Contrôle surprise', 'Oral', 'Surprise test', 'Oral exam'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Bac', 'Brevet', 'A levels', 'GCSEs'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Examen', 'Concours', 'Exam', 'Competition'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Tableau noir', 'Tableau blanc', 'Blackboard', 'Whiteboard'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Cartable', 'Trousse', 'School bag', 'Pencil case'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Récréation', 'Pause café', 'Break time', 'Coffee break'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Délégué', 'Premier de la classe', 'Class rep', 'Top of the class'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Heure de colle', 'Punition', 'Detention', 'Punishment'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Sortie scolaire', 'Colonie de vacances', 'School trip', 'Summer camp'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Stage', 'Job d''été', 'Internship', 'Summer job'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'CV', 'Lettre de motivation', 'CV', 'Cover letter'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Entretien d''embauche', 'Premier rendez-vous', 'Job interview', 'First date'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Salaire', 'Pourboire', 'Salary', 'Tip'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Grève', 'Manifestation', 'Strike', 'Protest'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Télétravail', 'Visioconférence', 'Working from home', 'Video call'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Embouteillage', 'Accident', 'Traffic jam', 'Accident'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Permis de conduire', 'Code de la route', 'Driving licence', 'Highway code'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Avion', 'Hélicoptère', 'Plane', 'Helicopter'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Bateau', 'Sous-marin', 'Boat', 'Submarine'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Voiture', 'Camion', 'Car', 'Lorry'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Réveil', 'Grasse matinée', 'Waking up', 'Lie-in'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Sieste', 'Nuit blanche', 'Nap', 'All-nighter'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Rêve', 'Cauchemar', 'Dream', 'Nightmare'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Petit-déjeuner', 'Brunch', 'Breakfast', 'Brunch'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Déjeuner', 'Dîner', 'Lunch', 'Dinner'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Rhume', 'Grippe', 'Cold', 'Flu'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Mal de tête', 'Mal de ventre', 'Headache', 'Stomach ache'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Vaccin', 'Prise de sang', 'Vaccine', 'Blood test'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Appel', 'SMS', 'Phone call', 'Text message'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Message vocal', 'Appel vidéo', 'Voice note', 'Video chat'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Selfie', 'Photo de groupe', 'Selfie', 'Group photo'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Mot de passe', 'Code PIN', 'Password', 'PIN code'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Virus informatique', 'Bug', 'Computer virus', 'Bug'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Blague', 'Devinette', 'Joke', 'Riddle'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Secret', 'Mensonge', 'Secret', 'Lie'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Rumeur', 'Ragot', 'Rumour', 'Gossip'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Dispute', 'Bagarre', 'Argument', 'Fight'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Meilleur ami', 'Âme sœur', 'Best friend', 'Soulmate'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Frère', 'Cousin', 'Brother', 'Cousin'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Mère', 'Belle-mère', 'Mother', 'Mother-in-law'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Bisou', 'Câlin', 'Kiss', 'Hug'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Rupture', 'Divorce', 'Break-up', 'Divorce'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Coup de foudre', 'Amour secret', 'Love at first sight', 'Secret crush'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Peur', 'Stress', 'Fear', 'Stress'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Colère', 'Jalousie', 'Anger', 'Jealousy'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Joie', 'Fierté', 'Joy', 'Pride'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Fou rire', 'Larmes', 'Giggles', 'Tears'),
('school', '🎓', 'École & quotidien', 'School & everyday life', 'Loto', 'Tombola', 'Lottery', 'Raffle'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Préservatif', 'Pilule', 'Condom', 'The pill'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'String', 'Boxer', 'Thong', 'Boxers'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Porte-jarretelles', 'Bas résille', 'Suspenders', 'Fishnets'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Strip-tease', 'Pole dance', 'Striptease', 'Pole dancing'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Menottes', 'Fouet', 'Handcuffs', 'Whip'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Sextoy', 'Menottes en fourrure', 'Sex toy', 'Fluffy handcuffs'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Vibromasseur', 'Brosse à dents électrique', 'Vibrator', 'Electric toothbrush'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Lubrifiant', 'Huile de massage', 'Lube', 'Massage oil'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Kamasutra', 'Yoga', 'Kama Sutra', 'Yoga'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Levrette', 'Missionnaire', 'Doggy style', 'Missionary'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Coup d''un soir', 'Sexfriend', 'One-night stand', 'Friend with benefits'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Plan à trois', 'Échangisme', 'Threesome', 'Swinging'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Sexto', 'Nude', 'Sext', 'Nude'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Film porno', 'Film romantique', 'Porn film', 'Romantic film'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Orgasme', 'Fou rire', 'Orgasm', 'Giggling fit'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Simuler', 'Mentir', 'Faking it', 'Lying'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Gémissement', 'Cri', 'Moan', 'Scream'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Préliminaires', 'Apéro', 'Foreplay', 'Starters'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Éjaculation', 'Bouchon de champagne', 'Ejaculation', 'Champagne cork'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Érection', 'Tour Eiffel', 'Erection', 'Eiffel Tower'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Viagra', 'Café', 'Viagra', 'Coffee'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Suçon', 'Bleu', 'Love bite', 'Bruise'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Fessée', 'Claque', 'Spanking', 'Slap'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Sex-shop', 'Magasin de jouets', 'Sex shop', 'Toy shop'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Love hotel', 'Camping', 'Love hotel', 'Campsite'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Soutien-gorge', 'Nuisette', 'Bra', 'Nightie'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Amant dans le placard', 'Voisin indiscret', 'Lover in the wardrobe', 'Nosy neighbour'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Infidélité', 'Couple libre', 'Cheating', 'Open relationship'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Strip-poker', 'Action ou vérité', 'Strip poker', 'Truth or dare'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Bain de minuit', 'Plage nudiste', 'Skinny dipping', 'Nudist beach'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Jacuzzi à deux', 'Douche à deux', 'Hot tub for two', 'Shower for two'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Sexe dans la voiture', 'Sexe à la plage', 'Car sex', 'Beach sex'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Lit qui grince', 'Voisins bruyants', 'Creaky bed', 'Noisy neighbours'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Panne sexuelle', 'Panne de voiture', 'Bedroom breakdown', 'Car breakdown'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Test de grossesse', 'Test de dépistage', 'Pregnancy test', 'STI test'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Gynécologue', 'Dentiste', 'Gynaecologist', 'Dentist'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Seins', 'Fesses', 'Boobs', 'Bum'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Zizi', 'Zézette', 'Willy', 'Fanny'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Testicules', 'Noisettes', 'Testicles', 'Nuts'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Épilation du maillot', 'Épilation du torse', 'Bikini wax', 'Chest wax'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Tinder', 'Speed dating', 'Tinder', 'Speed dating'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Infirmière sexy', 'Pompier sexy', 'Sexy nurse', 'Sexy firefighter'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Chippendale', 'Danseuse de cabaret', 'Male stripper', 'Cabaret dancer'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Talons aiguilles', 'Cuissardes', 'Stilettos', 'Thigh-high boots'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Chantilly', 'Chocolat fondu', 'Whipped cream', 'Melted chocolate'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Bandeau sur les yeux', 'Cravate', 'Blindfold', 'Tie'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Jeu de rôle', 'Déguisement', 'Role play', 'Costume'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Walk of shame', 'Gueule de bois', 'Walk of shame', 'Hangover'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Abstinence', 'Régime', 'Abstinence', 'Diet'),
('adult', '🔞', 'Coquin (-18)', 'Naughty (18+)', 'Première fois', 'Premier baiser', 'First time', 'First kiss');
delete from public.imp_questions;
insert into public.imp_questions (fr_a, fr_b, en_a, en_b, adult) values
('Combien d''heures dors-tu par nuit ?', 'Combien d''heures passes-tu sur ton téléphone par jour ?', 'How many hours do you sleep a night?', 'How many hours a day do you spend on your phone?', false),
('Quel est ton plat préféré ?', 'Quel plat ne mangerais-tu jamais ?', 'What''s your favourite dish?', 'What dish would you never eat?', false),
('Dans quel pays rêves-tu de vivre ?', 'Dans quel pays as-tu déjà été en vacances ?', 'Which country would you love to live in?', 'Which country have you been to on holiday?', false),
('À quel âge as-tu eu ton premier téléphone ?', 'À quel âge aimerais-tu prendre ta retraite ?', 'How old were you when you got your first phone?', 'At what age would you like to retire?', false),
('Quel animal serais-tu ?', 'Quel animal te fait le plus peur ?', 'Which animal would you be?', 'Which animal scares you the most?', false),
('Combien de cafés bois-tu par jour ?', 'Combien de fois par semaine fais-tu du sport ?', 'How many coffees do you drink a day?', 'How many times a week do you exercise?', false),
('Quel super-pouvoir voudrais-tu ?', 'Quel métier rêvais-tu de faire enfant ?', 'Which superpower would you like?', 'What job did you dream of as a kid?', false),
('Quelle est ta saison préférée ?', 'À quelle saison es-tu né·e ?', 'What''s your favourite season?', 'Which season were you born in?', false),
('Quel film pourrais-tu revoir 10 fois ?', 'Quel est le dernier film que tu as vu ?', 'Which film could you watch 10 times?', 'What''s the last film you watched?', false),
('Quelle couleur porterais-tu toute ta vie ?', 'Quelle est la couleur de ta brosse à dents ?', 'Which colour would you wear all your life?', 'What colour is your toothbrush?', false),
('Combien de personnes inviterais-tu à ton anniversaire ?', 'Combien de contacts as-tu dans ton téléphone (en centaines) ?', 'How many people would you invite to your birthday?', 'How many contacts are in your phone (in hundreds)?', false),
('Quelle est ta chanson pour danser ?', 'Quelle chanson chantes-tu sous la douche ?', 'What''s your song to dance to?', 'What song do you sing in the shower?', false),
('Qu''emportes-tu sur une île déserte ?', 'Qu''oublies-tu toujours en partant de chez toi ?', 'What would you take to a desert island?', 'What do you always forget when you leave home?', false),
('À quelle heure te lèves-tu le week-end ?', 'À quelle heure manges-tu le soir ?', 'What time do you get up at weekends?', 'What time do you have dinner?', false),
('Quel est ton emoji préféré ?', 'Quel emoji utilises-tu pour te moquer ?', 'What''s your favourite emoji?', 'Which emoji do you use to tease people?', false),
('Note ta cuisine sur 10', 'Note ton chant sur 10', 'Rate your cooking out of 10', 'Rate your singing out of 10', false),
('Quel est le meilleur endroit de la résidence ?', 'Où ranges-tu tes clés ?', 'What''s the best spot in the residence?', 'Where do you keep your keys?', false),
('Quel prénom donnerais-tu à un chat ?', 'Quel est le prénom de ton premier amour ?', 'What name would you give a cat?', 'What was your first crush''s name?', false),
('Combien de temps tiens-tu sans sucre ?', 'Combien de temps tiens-tu sans parler ?', 'How long can you last without sugar?', 'How long can you last without talking?', false),
('Quel est ton jeu de société préféré ?', 'À quel jeu triches-tu le plus ?', 'What''s your favourite board game?', 'Which game do you cheat at the most?', false),
('Combien de paires de chaussures as-tu ?', 'Combien de fois as-tu déménagé ?', 'How many pairs of shoes do you own?', 'How many times have you moved house?', false),
('Combien de langues aimerais-tu parler ?', 'Combien d''enfants aimerais-tu avoir ?', 'How many languages would you like to speak?', 'How many children would you like to have?', false),
('Combien de temps passes-tu sous la douche ?', 'Combien de temps mets-tu à t''endormir ?', 'How long do you spend in the shower?', 'How long does it take you to fall asleep?', false),
('Combien de réveils mets-tu le matin ?', 'Combien de fois commandes-tu à manger par mois ?', 'How many alarms do you set in the morning?', 'How many times a month do you order food?', false),
('Combien d''onglets as-tu ouverts dans ton navigateur ?', 'Combien de photos prends-tu par semaine ?', 'How many browser tabs do you have open?', 'How many photos do you take a week?', false),
('À quelle heure te couches-tu ?', 'À quelle heure es-tu le plus en forme ?', 'What time do you go to bed?', 'What time of day are you at your best?', false),
('À quel âge as-tu appris à nager ?', 'À quel âge as-tu arrêté de croire au Père Noël ?', 'How old were you when you learned to swim?', 'How old were you when you stopped believing in Santa?', false),
('À quel âge est-on vraiment adulte ?', 'À quel âge aimerais-tu te marier ?', 'At what age are you really an adult?', 'At what age would you like to get married?', false),
('Combien paierais-tu pour un concert de rêve ?', 'Combien dépenses-tu en courses par semaine ?', 'How much would you pay for a dream concert?', 'How much do you spend on food a week?', false),
('Combien coûte ton objet le plus cher ?', 'Combien voudrais-tu gagner par mois ?', 'How much did your most expensive object cost?', 'How much would you like to earn a month?', false),
('Quel fruit préfères-tu ?', 'Quel fruit te représente le mieux ?', 'What''s your favourite fruit?', 'Which fruit is most like you?', false),
('Quel légume détestes-tu ?', 'Quel légume cuisines-tu le plus ?', 'Which vegetable do you hate?', 'Which vegetable do you cook most?', false),
('Quelle est ta boisson du matin ?', 'Quelle est ta boisson de soirée ?', 'What do you drink in the morning?', 'What do you drink at a party?', false),
('Que mets-tu sur ta pizza ?', 'Que mets-tu dans ton sandwich ?', 'What do you put on your pizza?', 'What do you put in your sandwich?', false),
('Quel est ton dessert préféré ?', 'Quel dessert sais-tu cuisiner ?', 'What''s your favourite dessert?', 'Which dessert can you make?', false),
('Que manges-tu quand tu es triste ?', 'Que manges-tu devant un film ?', 'What do you eat when you''re sad?', 'What do you eat while watching a film?', false),
('Quel aliment as-tu toujours dans ton frigo ?', 'Quel aliment emprunterais-tu à un voisin ?', 'What food is always in your fridge?', 'What food would you borrow from a neighbour?', false),
('Quelle ville aimerais-tu visiter ?', 'Dans quelle ville ne vivrais-tu jamais ?', 'Which city would you like to visit?', 'Which city would you never live in?', false),
('Quel moyen de transport préfères-tu ?', 'Quel moyen de transport te fait peur ?', 'What''s your favourite means of transport?', 'Which means of transport scares you?', false),
('Où passerais-tu des vacances de rêve ?', 'Où passerais-tu un premier rendez-vous ?', 'Where would you spend a dream holiday?', 'Where would you go on a first date?', false),
('Où vas-tu quand tu veux être tranquille ?', 'Où te cacherais-tu pendant un cache-cache ?', 'Where do you go for peace and quiet?', 'Where would you hide in a game of hide-and-seek?', false),
('Quel objet sauverais-tu d''un incendie ?', 'Quel objet perds-tu tout le temps ?', 'Which object would you save from a fire?', 'Which object do you lose all the time?', false),
('Quel objet de ta chambre préfères-tu ?', 'Quel objet de ta chambre jetterais-tu ?', 'What''s your favourite thing in your room?', 'What would you throw out of your room?', false),
('Quel cadeau aimerais-tu recevoir ?', 'Quel cadeau offrirais-tu à quelqu''un que tu n''aimes pas ?', 'What present would you like to get?', 'What present would you give someone you don''t like?', false),
('Quel est ton dernier achat ?', 'Quel achat regrettes-tu ?', 'What''s the last thing you bought?', 'Which purchase do you regret?', false),
('Quelle est ton appli préférée ?', 'Quelle appli devrais-tu supprimer ?', 'What''s your favourite app?', 'Which app should you delete?', false),
('Quel jeu vidéo préfères-tu ?', 'À quel jeu vidéo es-tu nul ?', 'What''s your favourite video game?', 'Which video game are you terrible at?', false),
('Quelle série conseilles-tu à tout le monde ?', 'Quelle série as-tu abandonnée ?', 'Which series do you recommend to everyone?', 'Which series did you give up on?', false),
('Quel film t''a fait pleurer ?', 'Quel film t''a fait peur ?', 'Which film made you cry?', 'Which film scared you?', false),
('Quel personnage de fiction aimerais-tu être ?', 'Quel personnage de fiction détestes-tu ?', 'Which fictional character would you like to be?', 'Which fictional character do you hate?', false),
('Avec quelle célébrité dînerais-tu ?', 'Quelle célébrité te ressemble ?', 'Which celebrity would you have dinner with?', 'Which celebrity do you look like?', false),
('Quel artiste irais-tu voir en concert ?', 'Quel artiste ne supportes-tu pas ?', 'Which artist would you go and see live?', 'Which artist can''t you stand?', false),
('Quel sport aimes-tu regarder ?', 'Quel sport ne feras-tu jamais ?', 'Which sport do you like watching?', 'Which sport will you never do?', false),
('Quel talent aimerais-tu avoir ?', 'Quel est ton talent caché ?', 'Which talent would you like to have?', 'What''s your hidden talent?', false),
('Quelle est ta plus grande peur ?', 'De quoi avais-tu peur enfant ?', 'What''s your biggest fear?', 'What were you afraid of as a child?', false),
('Quelle est ta pire habitude ?', 'Quelle habitude te dérange chez les autres ?', 'What''s your worst habit?', 'Which habit bothers you in other people?', false),
('Quelle qualité apprécies-tu chez un ami ?', 'Quelle qualité te manque ?', 'What quality do you value in a friend?', 'Which quality do you lack?', false),
('Décris-toi en un mot', 'Décris ton voisin de droite en un mot', 'Describe yourself in one word', 'Describe the person on your right in one word', false),
('Qui dans le groupe survivrait à une invasion de zombies ?', 'Qui dans le groupe finira célèbre ?', 'Who in the group would survive a zombie invasion?', 'Who in the group will end up famous?', false),
('Qui dans le groupe cuisine le mieux ?', 'Qui dans le groupe est toujours en retard ?', 'Who in the group is the best cook?', 'Who in the group is always late?', false),
('Quelle matière préférais-tu à l''école ?', 'En quelle matière étais-tu nul ?', 'What was your favourite school subject?', 'Which school subject were you terrible at?', false),
('Quel métier ne ferais-tu jamais ?', 'Quel métier ferais-tu si tu gagnais au loto ?', 'Which job would you never do?', 'Which job would you do if you won the lottery?', false),
('Quelle corvée détestes-tu ?', 'Quelle corvée as-tu faite en dernier ?', 'Which chore do you hate?', 'Which chore did you do last?', false),
('Quel jour de la semaine préfères-tu ?', 'Quel jour de la semaine fais-tu le ménage ?', 'What''s your favourite day of the week?', 'Which day do you do the cleaning?', false),
('Quel mois préfères-tu ?', 'Quel mois es-tu le plus fatigué·e ?', 'What''s your favourite month?', 'Which month are you most tired in?', false),
('Quelle fête préfères-tu dans l''année ?', 'Quelle fête supprimerais-tu ?', 'What''s your favourite celebration of the year?', 'Which celebration would you scrap?', false),
('Que fais-tu en premier le matin ?', 'Que fais-tu juste avant de dormir ?', 'What do you do first in the morning?', 'What do you do just before going to sleep?', false),
('Que ferais-tu avec un million d''euros ?', 'Que ferais-tu s''il te restait un jour à vivre ?', 'What would you do with a million euros?', 'What would you do if you had one day left to live?', false),
('Que ferais-tu si tu étais invisible ?', 'Que ferais-tu si tu étais président ?', 'What would you do if you were invisible?', 'What would you do if you were president?', false),
('Que dis-tu quand tu arrives en retard ?', 'Que dis-tu quand tu veux partir d''une soirée ?', 'What do you say when you''re late?', 'What do you say when you want to leave a party?', false),
('Quel mot dis-tu trop souvent ?', 'Quel est ton mot préféré ?', 'Which word do you say too often?', 'What''s your favourite word?', false),
('Quel animal voudrais-tu adopter ?', 'Quel animal vit sûrement dans la résidence ?', 'Which animal would you like to adopt?', 'Which animal surely lives in the residence?', false),
('Quel bruit te rend fou ?', 'Quel bruit t''aide à dormir ?', 'Which noise drives you mad?', 'Which noise helps you sleep?', false),
('Quelle odeur adores-tu ?', 'Quelle odeur y a-t-il chez toi en ce moment ?', 'Which smell do you love?', 'What does your place smell of right now?', false),
('Note ta journée sur 10', 'Note le rangement de ta chambre sur 10', 'Rate your day out of 10', 'Rate how tidy your room is out of 10', false),
('Note ton humour sur 10', 'Note ta patience sur 10', 'Rate your sense of humour out of 10', 'Rate your patience out of 10', false),
('Note ta danse sur 10', 'Note ton anglais sur 10', 'Rate your dancing out of 10', 'Rate your French out of 10', false),
('Quel vêtement portes-tu le plus ?', 'Quel vêtement n''as-tu jamais osé porter ?', 'What do you wear most often?', 'What have you never dared to wear?', false),
('À quelle époque aimerais-tu vivre ?', 'Quelle époque te semble la pire ?', 'Which era would you like to live in?', 'Which era seems the worst to you?', false),
('Quel est ton souvenir de vacances préféré ?', 'Quel est ton pire souvenir de voyage ?', 'What''s your favourite holiday memory?', 'What''s your worst travel memory?', false),
('Combien de minutes passes-tu aux toilettes ?', 'Combien de minutes dure ta douche ?', 'How many minutes do you spend on the toilet?', 'How many minutes does your shower last?', false),
('Quelle est ton excuse préférée pour ne pas sortir ?', 'Quelle est ton excuse préférée quand tu es en retard ?', 'What''s your favourite excuse for not going out?', 'What''s your favourite excuse when you''re late?', false),
('Que cries-tu quand tu te cognes l''orteil ?', 'Que cries-tu devant un match ?', 'What do you shout when you stub your toe?', 'What do you shout when watching a match?', false),
('Combien de jours peux-tu porter le même jean ?', 'Combien de jours tiendrais-tu sans te laver ?', 'How many days can you wear the same jeans?', 'How many days would you last without washing?', false),
('Que ferais-tu avec un clone de toi ?', 'Que ferais-tu avec un majordome ?', 'What would you do with a clone of yourself?', 'What would you do with a butler?', false),
('Quel serait ton nom de catcheur ?', 'Quel serait ton nom de DJ ?', 'What would your wrestler name be?', 'What would your DJ name be?', false),
('Que manges-tu en cachette ?', 'Que manges-tu à 4 h du matin ?', 'What do you eat in secret?', 'What do you eat at 4 a.m.?', false),
('Quel animal ronfle comme toi ?', 'Quel animal danse comme toi ?', 'Which animal snores like you?', 'Which animal dances like you?', false),
('Qui dans le groupe pète et accuse le chien ?', 'Qui dans le groupe finit la soirée sur la table ?', 'Who in the group farts and blames the dog?', 'Who in the group ends the night on the table?', false),
('Qui dans le groupe tiendrait le moins longtemps en prison ?', 'Qui dans le groupe se ferait virer de Koh-Lanta en premier ?', 'Who in the group would last the least time in prison?', 'Who in the group would be voted off Survivor first?', false),
('Note ton odeur après le sport sur 10', 'Note ton niveau de drague sur 10', 'Rate your smell after sport out of 10', 'Rate your flirting skills out of 10', false),
('Que dirait ton chat s''il parlait ?', 'Que dirait ton lit s''il parlait ?', 'What would your cat say if it could talk?', 'What would your bed say if it could talk?', false),
('Quel objet lancerais-tu sur ton voisin ?', 'Quel objet offrirais-tu à ton ex ?', 'What would you throw at your neighbour?', 'What would you give your ex?', false),
('Quel est ton pire achat après minuit ?', 'Quel est ton pire cadeau reçu ?', 'What''s your worst after-midnight purchase?', 'What''s the worst present you''ve received?', false),
('Que fais-tu quand personne ne te regarde ?', 'Que fais-tu dans un ascenseur vide ?', 'What do you do when nobody''s watching?', 'What do you do in an empty lift?', false),
('Quel mot décrit ta tête au réveil ?', 'Quel mot décrit ta tête en soirée ?', 'Which word describes your face when you wake up?', 'Which word describes your face at a party?', false),
('Combien de verres avant de danser ?', 'Combien de verres avant d''appeler ton ex ?', 'How many drinks before you dance?', 'How many drinks before you call your ex?', false),
('Quelle chanson as-tu honte d''aimer ?', 'Quelle chanson mets-tu pour faire partir les invités ?', 'Which song are you ashamed to love?', 'Which song do you play to make guests leave?', false),
('Où as-tu fait l''amour de plus insolite ?', 'Où as-tu dormi de plus insolite ?', 'Where''s the strangest place you''ve had sex?', 'Where''s the strangest place you''ve slept?', true),
('Combien de temps durent tes préliminaires ?', 'Combien de temps mets-tu à te préparer pour sortir ?', 'How long does your foreplay last?', 'How long do you take to get ready to go out?', true),
('Quelle partie du corps regardes-tu en premier ?', 'Quelle partie de ton corps préfères-tu ?', 'Which body part do you look at first?', 'Which part of your body do you like best?', true),
('Quelle tenue te fait craquer chez l''autre ?', 'Quelle tenue portes-tu pour dormir ?', 'Which outfit on someone else drives you wild?', 'What do you wear to sleep?', true),
('Note ton dernier coup d''un soir sur 10', 'Note ton dernier restaurant sur 10', 'Rate your last one-night stand out of 10', 'Rate your last restaurant out of 10', true),
('Que dis-tu juste après l''amour ?', 'Que dis-tu en sortant de table ?', 'What do you say right after sex?', 'What do you say when you leave the table?', true),
('Quel accessoire mettrais-tu dans la chambre ?', 'Quel accessoire emporterais-tu en vacances ?', 'Which accessory would you bring to the bedroom?', 'Which accessory would you take on holiday?', true),
('Quel métier te fait fantasmer ?', 'Quel métier te fait peur ?', 'Which job is your fantasy?', 'Which job scares you?', true),
('Quelle musique mets-tu pour une nuit torride ?', 'Quelle musique mets-tu pour faire le ménage ?', 'What music do you play for a steamy night?', 'What music do you play when cleaning?', true),
('Combien de rendez-vous avant de passer au lit ?', 'Combien de rendez-vous avant de présenter tes parents ?', 'How many dates before going to bed together?', 'How many dates before meeting the parents?', true),
('Qui dans le groupe a le tiroir le plus coquin ?', 'Qui dans le groupe a le frigo le plus vide ?', 'Who in the group has the naughtiest drawer?', 'Who in the group has the emptiest fridge?', true),
('Quel surnom donnes-tu au lit ?', 'Quel surnom te donnait ta mère ?', 'Which nickname do you use in bed?', 'Which nickname did your mum give you?', true);
-- imp_words:fin

create table if not exists public.imp_games (
  code        text primary key check (code ~ '^[A-Z]{4}$'),
  host_hash   text not null,
  lang        text not null default 'fr' check (lang in ('fr', 'en')),
  status      text not null default 'lobby' check (status in ('lobby', 'clues', 'vote', 'guess', 'result', 'over')),
  settings    jsonb not null default '{}'::jsonb,
  secret      jsonb,
  round       int not null default 0,
  phase_at    timestamptz not null default now(),
  last        jsonb,
  winner      text,
  ip_hash     text,
  created_at  timestamptz not null default now()
);
create table if not exists public.imp_players (
  id          uuid primary key default gen_random_uuid(),
  game_code   text not null references public.imp_games(code) on delete cascade,
  name        text not null check (length(name) between 1 and 30),
  name_key    text not null,
  device_hash text not null,
  role        text check (role in ('civil', 'imposter', 'undercover', 'white')),
  word        text,
  alive       boolean not null default true,
  clues       jsonb not null default '[]'::jsonb,
  vote        text,
  score       int not null default 0,
  joined_at   timestamptz not null default now(),
  unique (game_code, device_hash),
  unique (game_code, name_key)
);
alter table public.imp_games enable row level security;
alter table public.imp_players enable row level security;
revoke all on public.imp_games from anon, authenticated;
revoke all on public.imp_players from anon, authenticated;

-- mot sans accents, minuscules, sans ponctuation (pour la devinette de l'imposteur / Mr White)
create or replace function public.leone_imp_norm(t text) returns text language sql immutable as $$
  select regexp_replace(translate(lower(coalesce(t, '')), 'àâäáãåçéèêëíìîïñóòôöõúùûüýÿœæ', 'aaaaaaceeeeiiiinooooouuuuyyoa'), '[^a-z0-9]', '', 'g');
$$;

create or replace function public.leone_imp_game(p_code text) returns public.imp_games
language sql stable as $$ select * from public.imp_games where code = upper(trim(coalesce(p_code, ''))) $$;

-- Erreurs : INVALID, RATE_LIMIT
create or replace function public.imp_create(p_device text, p_name text, p_lang text default 'fr')
returns jsonb language plpgsql security definer set search_path = public as $$
declare c text; alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ'; i int; dev text; iph text := public.leone_client_ip_hash();
        nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or length(nm) not between 1 and 30 or public.leone_name_key(nm) = '' then
    raise exception 'INVALID';
  end if;
  delete from imp_games where created_at < now() - interval '2 days';
  if iph is not null and (select count(*) from imp_games where ip_hash = iph and created_at > now() - interval '1 hour') >= 10 then
    raise exception 'RATE_LIMIT';
  end if;
  dev := public.leone_hash(p_device);
  loop
    c := '';
    for i in 1..4 loop c := c || substr(alpha, 1 + floor(random() * 23)::int, 1); end loop;
    exit when not exists (select 1 from imp_games where code = c) and not exists (select 1 from ww_games where code = c);
  end loop;
  insert into imp_games (code, host_hash, lang, ip_hash) values (c, dev, case when p_lang = 'en' then 'en' else 'fr' end, iph);
  insert into imp_players (game_code, name, name_key, device_hash) values (c, nm, public.leone_name_key(nm), dev);
  return jsonb_build_object('code', c);
end;
$$;

-- Erreurs : INVALID, IMP_NOT_FOUND, IMP_STARTED, IMP_FULL, IMP_NAME
create or replace function public.imp_join(p_code text, p_device text, p_name text)
returns boolean language plpgsql security definer set search_path = public as $$
declare g imp_games; dev text; nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or length(nm) not between 1 and 30 or public.leone_name_key(nm) = '' then
    raise exception 'INVALID';
  end if;
  select * into g from imp_games where code = upper(trim(coalesce(p_code, ''))) for update;
  if g.code is null then raise exception 'IMP_NOT_FOUND'; end if;
  dev := public.leone_hash(p_device);
  if exists (select 1 from imp_players where game_code = g.code and device_hash = dev) then
    if exists (select 1 from imp_players o where o.game_code = g.code and o.name_key = public.leone_name_key(nm) and o.device_hash <> dev) then
      raise exception 'IMP_NAME';
    end if;
    update imp_players set name = nm, name_key = public.leone_name_key(nm) where game_code = g.code and device_hash = dev;
    return true;
  end if;
  if g.status <> 'lobby' then raise exception 'IMP_STARTED'; end if;
  if (select count(*) from imp_players where game_code = g.code) >= 20 then raise exception 'IMP_FULL'; end if;
  if exists (select 1 from imp_players where game_code = g.code and name_key = public.leone_name_key(nm)) then raise exception 'IMP_NAME'; end if;
  insert into imp_players (game_code, name, name_key, device_hash) values (g.code, nm, public.leone_name_key(nm), dev);
  return true;
end;
$$;

-- état vu par ce téléphone : son mot seulement ; tout est révélé à la fin de la manche
create or replace function public.imp_state(p_code text, p_device text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare g imp_games; dev text; me imp_players; s jsonb; mode text; over boolean; showclues boolean; known boolean;
begin
  g := public.leone_imp_game(p_code);
  if g.code is null then raise exception 'IMP_NOT_FOUND'; end if;
  dev := case when p_device ~ '^[0-9a-f]{32,128}$' then public.leone_hash(p_device) else '' end;
  select * into me from imp_players where game_code = g.code and device_hash = dev;
  s := g.settings; mode := coalesce(s->>'mode', 'classic'); over := g.status = 'over';
  -- l'imposteur « classique » et Mr White savent qui ils sont ; l'undercover et l'imposteur des questions, non
  known := me.role in ('imposter', 'white') and mode <> 'questions';
  return jsonb_build_object(
    'code', g.code, 'lang', g.lang, 'status', g.status, 'host', g.host_hash = dev, 'settings', s, 'round', g.round,
    'phaseAt', g.phase_at, 'now', now(), 'last', g.last, 'winner', g.winner,
    'category', case when g.secret is not null and (mode <> 'classic' or coalesce((s->>'hint')::boolean, true) or me.role is distinct from 'imposter' or over)
                     then g.secret->'cat' end,
    'question', case when mode = 'questions' and g.status in ('vote', 'guess', 'result', 'over') then g.secret->>'a' end,
    'players', coalesce((select jsonb_agg(jsonb_build_object(
        'id', p.id, 'name', p.name, 'me', p.device_hash = dev, 'alive', p.alive, 'score', p.score,
        'clued', exists (select 1 from jsonb_array_elements(p.clues) e where (e->>'r')::int = g.round),
        'voted', p.vote is not null,
        -- indices écrits : visibles quand tout le monde a répondu (fin de la phase « indices »)
        'clues', (select coalesce(jsonb_agg(e->>'t' order by (e->>'r')::int), '[]'::jsonb) from jsonb_array_elements(p.clues) e
                  where (e->>'r')::int < g.round or g.status <> 'clues' or p.device_hash = dev),
        'role', case when over or (not p.alive and coalesce((s->>'reveal')::boolean, true)) then p.role end,
        'word', case when over then p.word end) order by p.joined_at)
      from imp_players p where p.game_code = g.code), '[]'::jsonb),
    'me', case when me.id is null then null else jsonb_build_object(
        'id', me.id, 'name', me.name, 'alive', me.alive, 'word', me.word, 'vote', me.vote,
        'role', case when known or over then me.role end,
        'guesser', g.status = 'guess' and (g.last->>'id') = me.id::text) end,
    'secret', case when over then jsonb_build_object('a', g.secret->>'a', 'b', g.secret->>'b') end);
end;
$$;

-- lancer une manche (hôte). Réglages : mode, imps (1-4), whites (0-2), hint, chaos, cat, adult (-18 de temps en temps), clueMode, timer, reveal
-- Erreurs : AUTH, IMP_NOT_FOUND, IMP_COUNT, INVALID
create or replace function public.imp_start(p_code text, p_device text, p_settings jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare g imp_games; s jsonb; mode text; imps int; whites int; n int; ids uuid[]; w imp_words; qq imp_questions;
        a text; b text; v_cat jsonb; i int; bad int; cat_id text; pool text; r float8 := random();
begin
  select * into g from imp_games where code = upper(trim(coalesce(p_code, ''))) for update;
  if g.code is null then raise exception 'IMP_NOT_FOUND'; end if;
  if p_device is null or g.host_hash <> public.leone_hash(p_device) then raise exception 'AUTH'; end if;
  if g.status not in ('lobby', 'over') then raise exception 'IMP_STARTED'; end if;
  mode := coalesce(p_settings->>'mode', 'classic');
  if mode not in ('classic', 'undercover', 'white', 'questions') then raise exception 'INVALID'; end if;
  imps := least(4, greatest(1, coalesce((p_settings->>'imps')::int, 1)));
  whites := case when mode = 'white' then least(2, greatest(0, coalesce((p_settings->>'whites')::int, 1))) else 0 end;
  cat_id := left(coalesce(p_settings->>'cat', 'random'), 20);
  s := jsonb_build_object('mode', mode, 'imps', imps, 'whites', whites,
         'hint', coalesce((p_settings->>'hint')::boolean, true), 'chaos', coalesce((p_settings->>'chaos')::boolean, false),
         'cat', cat_id, 'adult', coalesce((p_settings->>'adult')::boolean, false), 'clueMode', case when p_settings->>'clueMode' = 'oral' then 'oral' else 'written' end,
         'timer', case when (p_settings->>'timer') ~ '^\d+$' then least(600, (p_settings->>'timer')::int) else 0 end,
         'reveal', coalesce((p_settings->>'reveal')::boolean, true));
  select array_agg(id order by gen_random_uuid()) into ids from imp_players where game_code = g.code;
  n := coalesce(array_length(ids, 1), 0);
  -- il faut toujours plus de civils que d'imposteurs
  if n < 3 or imps + whites >= n - (imps + whites) then raise exception 'IMP_COUNT'; end if;
  if (s->>'chaos')::boolean then imps := floor(random() * (imps + 1))::int; end if;   -- de 0 au maximum choisi, en secret
  bad := imps + whites;
  if mode = 'questions' then
    pool := case when (s->>'adult')::boolean and random() < .2 then 'adult' else 'tous' end;
    select * into qq from imp_questions where adult = (pool = 'adult') order by random() limit 1;
    if qq.id is null then raise exception 'INVALID'; end if;
    a := case when g.lang = 'en' then qq.en_a else qq.fr_a end; b := case when g.lang = 'en' then qq.en_b else qq.fr_b end;
    v_cat := null;
  else
    -- au hasard : surtout des mots rigolos ; du -18 seulement si l'hôte l'a demandé (mêmes chances que js/imposter.js)
    if exists (select 1 from imp_words where cat = cat_id) then pool := cat_id;
    elsif (s->>'adult')::boolean and random() < .2 then pool := 'adult';
    else
      select cat into pool from (select distinct cat from imp_words where cat <> 'adult') x
       order by (cat in ('body', 'shame', 'party', 'silly')) = (r < .65) desc, random() limit 1;
    end if;
    select * into w from imp_words where cat = pool order by random() limit 1;
    if w.id is null then raise exception 'INVALID'; end if;
    -- un tirage sur deux, on inverse la paire : le « mot proche » n'est pas toujours le même
    if random() < .5 then
      a := case when g.lang = 'en' then w.en_a else w.fr_a end; b := case when g.lang = 'en' then w.en_b else w.fr_b end;
    else
      a := case when g.lang = 'en' then w.en_b else w.fr_b end; b := case when g.lang = 'en' then w.en_a else w.fr_a end;
    end if;
    v_cat := jsonb_build_object('id', w.cat, 'emoji', w.emoji, 'name', case when g.lang = 'en' then w.cat_en else w.cat_fr end);
  end if;
  update imp_players set role = 'civil', word = a, alive = true, clues = '[]'::jsonb, vote = null where game_code = g.code;
  for i in 1..bad loop
    update imp_players set
      role = case when i <= imps then case mode when 'classic' then 'imposter' when 'questions' then 'imposter' else 'undercover' end else 'white' end,
      word = case when i > imps then null when mode = 'classic' then null else b end
    where id = ids[i];
  end loop;
  update imp_games set status = 'clues', settings = s, round = 1, phase_at = now(), last = null, winner = null,
    secret = jsonb_build_object('a', a, 'b', b, 'cat', v_cat, 'bad', bad)
  where code = g.code;
  return true;
end;
$$;

-- fin de manche : qui a gagné ? (interne)
create or replace function public.leone_imp_check(p_code text, p_force text default null)
returns text language plpgsql security definer set search_path = public as $$
declare bad_alive int; civ_alive int; w text := p_force; g imp_games;
begin
  select * into g from imp_games where code = p_code;
  if w is null then
    select count(*) filter (where role <> 'civil'), count(*) filter (where role = 'civil') into bad_alive, civ_alive
      from imp_players where game_code = p_code and alive;
    if bad_alive = 0 and coalesce((g.secret->>'bad')::int, 0) > 0 then w := 'civils';
    elsif bad_alive > 0 and bad_alive >= civ_alive then w := 'imposters';
    end if;
  end if;
  if w is null then
    update imp_games set status = 'result', phase_at = now() where code = p_code;
    return null;
  end if;
  -- points : civils +2 chacun ; imposteurs / undercovers / Mr White +3 chacun ; devinette réussie +2 en plus
  if w = 'civils' then update imp_players set score = score + 2 where game_code = p_code and role = 'civil';
  elsif w in ('imposters', 'guess') then update imp_players set score = score + 3 where game_code = p_code and role <> 'civil';
  end if;
  if w = 'guess' then update imp_players set score = score + 2 where game_code = p_code and id::text = (g.last->>'id'); end if;
  update imp_games set status = 'over', phase_at = now(), winner = case when w = 'guess' then 'imposters' else w end where code = p_code;
  return w;
end;
$$;

-- dépouillement du vote (interne)
create or replace function public.leone_imp_tally(p_code text)
returns void language plpgsql security definer set search_path = public as $$
declare g imp_games; top text; topn int; second int; votes jsonb; v imp_players; mode text;
begin
  select * into g from imp_games where code = p_code;
  mode := g.settings->>'mode';
  select coalesce(jsonb_object_agg(t, n), '{}'::jsonb) into votes
    from (select vote t, count(*) n from imp_players where game_code = p_code and alive and vote is not null group by vote) x;
  select t, n into top, topn from (select vote t, count(*) n from imp_players where game_code = p_code and alive and vote is not null group by vote) x order by n desc limit 1;
  select n into second from (select vote t, count(*) n from imp_players where game_code = p_code and alive and vote is not null group by vote) x order by n desc offset 1 limit 1;
  if top is null or topn = second then
    update imp_games set last = jsonb_build_object('tie', true, 'votes', votes) where code = p_code;
    perform public.leone_imp_check(p_code);
    return;
  end if;
  if top = 'none' then
    update imp_games set last = jsonb_build_object('none', true, 'votes', votes) where code = p_code;
    -- « pas d'imposteur » : les civils gagnent s'il n'y en avait vraiment aucun
    if coalesce((g.secret->>'bad')::int, 0) = 0 then perform public.leone_imp_check(p_code, 'civils');
    else perform public.leone_imp_check(p_code); end if;
    return;
  end if;
  select * into v from imp_players where game_code = p_code and id::text = top;
  update imp_players set alive = false where id = v.id;
  update imp_games set last = jsonb_build_object('id', v.id, 'name', v.name, 'role', v.role, 'votes', votes) where code = p_code;
  if coalesce((g.secret->>'bad')::int, 0) = 0 then
    perform public.leone_imp_check(p_code, 'nobody');   -- chaos : il n'y avait aucun imposteur et on a éliminé un innocent
  elsif v.role = 'white' or (v.role = 'imposter' and mode = 'classic') then
    update imp_games set status = 'guess', phase_at = now() where code = p_code;   -- dernière chance : deviner le mot
  else
    perform public.leone_imp_check(p_code);
  end if;
end;
$$;

-- donner son indice (mode écrit) ou sa réponse (variante questions)
create or replace function public.imp_clue(p_code text, p_device text, p_text text)
returns boolean language plpgsql security definer set search_path = public as $$
declare g imp_games; me imp_players; t text := left(regexp_replace(trim(coalesce(p_text, '')), '\s+', ' ', 'g'), 80);
begin
  select * into g from imp_games where code = upper(trim(coalesce(p_code, ''))) for update;
  if g.code is null then raise exception 'IMP_NOT_FOUND'; end if;
  if g.status <> 'clues' or t = '' then raise exception 'INVALID'; end if;
  select * into me from imp_players where game_code = g.code and device_hash = public.leone_hash(coalesce(p_device, ''));
  if me.id is null or not me.alive then raise exception 'AUTH'; end if;
  update imp_players set clues = (select coalesce(jsonb_agg(e), '[]'::jsonb) from jsonb_array_elements(clues) e where (e->>'r')::int <> g.round)
                                 || jsonb_build_array(jsonb_build_object('r', g.round, 't', t))
   where id = me.id;
  if not exists (select 1 from imp_players p where p.game_code = g.code and p.alive
                   and not exists (select 1 from jsonb_array_elements(p.clues) e where (e->>'r')::int = g.round)) then
    update imp_games set status = 'vote', phase_at = now() where code = g.code;
  end if;
  return true;
end;
$$;

-- voter (uuid d'un joueur en vie, ou « none » en mode chaos)
create or replace function public.imp_vote(p_code text, p_device text, p_target text)
returns boolean language plpgsql security definer set search_path = public as $$
declare g imp_games; me imp_players;
begin
  select * into g from imp_games where code = upper(trim(coalesce(p_code, ''))) for update;
  if g.code is null then raise exception 'IMP_NOT_FOUND'; end if;
  if g.status <> 'vote' then raise exception 'INVALID'; end if;
  select * into me from imp_players where game_code = g.code and device_hash = public.leone_hash(coalesce(p_device, ''));
  if me.id is null or not me.alive then raise exception 'AUTH'; end if;
  if not ((p_target = 'none' and coalesce((g.settings->>'chaos')::boolean, false))
          or exists (select 1 from imp_players where game_code = g.code and alive and id::text = p_target and id <> me.id)) then
    raise exception 'INVALID';
  end if;
  update imp_players set vote = p_target where id = me.id;
  if not exists (select 1 from imp_players where game_code = g.code and alive and vote is null) then
    perform public.leone_imp_tally(g.code);
  end if;
  return true;
end;
$$;

-- dernière chance de l'imposteur démasqué / de Mr White : deviner le mot des civils
create or replace function public.imp_guess(p_code text, p_device text, p_text text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare g imp_games; me imp_players; ok boolean;
begin
  select * into g from imp_games where code = upper(trim(coalesce(p_code, ''))) for update;
  if g.code is null then raise exception 'IMP_NOT_FOUND'; end if;
  if g.status <> 'guess' then raise exception 'INVALID'; end if;
  select * into me from imp_players where game_code = g.code and device_hash = public.leone_hash(coalesce(p_device, ''));
  if me.id is null or me.id::text <> (g.last->>'id') then raise exception 'AUTH'; end if;
  -- la précision entre parenthèses (« Banane (sac) ») n'est pas exigée
  ok := public.leone_imp_norm(p_text) <> '' and public.leone_imp_norm(p_text) in
        (public.leone_imp_norm(g.secret->>'a'), public.leone_imp_norm(regexp_replace(g.secret->>'a', '\s*\(.*\)', '')));
  update imp_games set last = last || jsonb_build_object('guess', left(trim(coalesce(p_text, '')), 40), 'guessOk', ok) where code = g.code;
  if ok then perform public.leone_imp_check(g.code, 'guess'); else perform public.leone_imp_check(g.code); end if;
  return jsonb_build_object('ok', ok);
end;
$$;

-- actions de l'hôte : vote (fin des indices), tally (fin du vote), round (manche suivante), skipguess, end (tout révéler)
create or replace function public.imp_next(p_code text, p_device text, p_action text)
returns boolean language plpgsql security definer set search_path = public as $$
declare g imp_games;
begin
  select * into g from imp_games where code = upper(trim(coalesce(p_code, ''))) for update;
  if g.code is null then raise exception 'IMP_NOT_FOUND'; end if;
  if p_device is null or g.host_hash <> public.leone_hash(p_device) then raise exception 'AUTH'; end if;
  if p_action = 'vote' and g.status = 'clues' then
    update imp_games set status = 'vote', phase_at = now() where code = g.code;
  elsif p_action = 'tally' and g.status = 'vote' then
    perform public.leone_imp_tally(g.code);
  elsif p_action = 'round' and g.status = 'result' then
    update imp_players set vote = null where game_code = g.code;
    update imp_games set status = 'clues', round = round + 1, phase_at = now() where code = g.code;
  elsif p_action = 'skipguess' and g.status = 'guess' then
    perform public.leone_imp_check(g.code);
  elsif p_action = 'end' and g.status in ('clues', 'vote', 'guess', 'result') then
    update imp_games set status = 'over', phase_at = now(), winner = null where code = g.code;
  else
    raise exception 'INVALID';
  end if;
  return true;
end;
$$;

-- retour au salon avec les mêmes joueurs (les points restent) ; p_scores = true remet aussi les points à zéro
create or replace function public.imp_reset(p_code text, p_device text, p_scores boolean default false)
returns boolean language plpgsql security definer set search_path = public as $$
declare g imp_games;
begin
  g := public.leone_imp_game(p_code);
  if g.code is null then raise exception 'IMP_NOT_FOUND'; end if;
  if p_device is null or g.host_hash <> public.leone_hash(p_device) then raise exception 'AUTH'; end if;
  update imp_players set role = null, word = null, alive = true, clues = '[]'::jsonb, vote = null,
    score = case when p_scores then 0 else score end where game_code = g.code;
  update imp_games set status = 'lobby', secret = null, round = 0, last = null, winner = null, phase_at = now() where code = g.code;
  return true;
end;
$$;

-- quitter (joueur) ou retirer un joueur (hôte), au salon seulement
create or replace function public.imp_leave(p_code text, p_device text, p_player uuid default null)
returns boolean language plpgsql security definer set search_path = public as $$
declare g imp_games; dev text;
begin
  g := public.leone_imp_game(p_code);
  if g.code is null then raise exception 'IMP_NOT_FOUND'; end if;
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  if g.status not in ('lobby', 'over') then raise exception 'IMP_STARTED'; end if;
  if p_player is null then
    if g.host_hash = dev then delete from imp_games where code = g.code; return true; end if;   -- l'hôte part : la partie est fermée
    delete from imp_players where game_code = g.code and device_hash = dev;
  elsif g.host_hash = dev then
    delete from imp_players where game_code = g.code and id = p_player and device_hash <> dev;
  else raise exception 'AUTH'; end if;
  return found;
end;
$$;

-- liste des thèmes (pour le choix de l'hôte)
create or replace function public.imp_categories()
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', cat, 'emoji', emoji, 'fr', cat_fr, 'en', cat_en, 'n', n) order by min_id), '[]'::jsonb)
  from (select cat, emoji, cat_fr, cat_en, count(*) n, min(id) min_id from imp_words group by cat, emoji, cat_fr, cat_en) x;
$$;

do $$
declare f text;
begin
  foreach f in array array['leone_imp_check(text, text)', 'leone_imp_tally(text)', 'leone_imp_game(text)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  foreach f in array array['imp_create(text, text, text)', 'imp_join(text, text, text)', 'imp_state(text, text)', 'imp_start(text, text, jsonb)',
                           'imp_clue(text, text, text)', 'imp_vote(text, text, text)', 'imp_guess(text, text, text)', 'imp_next(text, text, text)',
                           'imp_reset(text, text, boolean)', 'imp_leave(text, text, uuid)', 'imp_categories()'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- =============================================================
-- CINÉMA : séances, avant-séance (bandes-annonces + pubs), régie du projecteur
-- =============================================================
create table if not exists public.cinema_sessions (
  id           uuid primary key default gen_random_uuid(),
  title        text not null check (length(title) between 1 and 120),
  year         int check (year is null or year between 1890 and 2100),
  duration_min int not null default 120 check (duration_min between 1 and 400),
  genre        text not null default '' check (length(genre) <= 60),
  age          text not null default 'tp' check (age in ('tp', '10', '12', '16', '18')),
  synopsis     text not null default '' check (length(synopsis) <= 1200),
  synopsis_en  text not null default '' check (length(synopsis_en) <= 1200),
  poster_url   text not null default '' check (poster_url = '' or (poster_url ~ '^https://[^\s"<>]+$' and length(poster_url) <= 500)),
  trailer      text not null default '' check (trailer = '' or trailer ~ '^[A-Za-z0-9_-]{11}$'),
  platform     text not null default 'disney' check (platform in ('disney', 'netflix', 'prime', 'youtube', 'other')),
  watch_url    text not null default '' check (watch_url = '' or (watch_url ~ '^https://[^\s"<>]+$' and length(watch_url) <= 500)),
  starts_at    timestamptz not null,
  preshow_min  int not null default 15 check (preshow_min between 0 and 30),
  status       text not null default 'scheduled' check (status in ('scheduled', 'cancelled')),
  created_at   timestamptz not null default now()
);
create index if not exists cinema_sessions_start_idx on public.cinema_sessions(starts_at);
-- v3 : séries et marathons (plusieurs parties enchaînées, entracte entre deux parties)
create or replace function public.leone_valid_parts(p jsonb) returns boolean
language sql immutable as $$
  select jsonb_typeof(p) = 'array' and jsonb_array_length(p) <= 12
     and not exists (select 1 from jsonb_array_elements(p) e
                     where jsonb_typeof(e) <> 'object'
                        or length(coalesce(e->>'title', '')) not between 1 and 120
                        or (coalesce(e->>'url', '') <> '' and ((e->>'url') !~ '^https://[^\s"<>'']+$' or length(e->>'url') > 500))
                        or jsonb_typeof(e->'duration') <> 'number' or (e->>'duration')::numeric not between 1 and 400);
$$;
alter table public.cinema_sessions add column if not exists kind text not null default 'film';
alter table public.cinema_sessions add column if not exists episode text not null default '';
alter table public.cinema_sessions add column if not exists parts jsonb not null default '[]'::jsonb;
alter table public.cinema_sessions add column if not exists break_min int not null default 15;
alter table public.cinema_sessions drop constraint if exists cinema_sessions_kind_check;
alter table public.cinema_sessions drop constraint if exists cinema_sessions_episode_check;
alter table public.cinema_sessions drop constraint if exists cinema_sessions_parts_check;
alter table public.cinema_sessions drop constraint if exists cinema_sessions_break_min_check;
alter table public.cinema_sessions drop constraint if exists cinema_sessions_duration_min_check;
alter table public.cinema_sessions add constraint cinema_sessions_kind_check check (kind in ('film', 'serie', 'marathon', 'match'));
alter table public.cinema_sessions add constraint cinema_sessions_episode_check check (length(episode) <= 80);
alter table public.cinema_sessions add constraint cinema_sessions_parts_check check (public.leone_valid_parts(parts));
alter table public.cinema_sessions add constraint cinema_sessions_break_min_check check (break_min between 0 and 60);
alter table public.cinema_sessions add constraint cinema_sessions_duration_min_check check (duration_min between 1 and 1440);
alter table public.cinema_sessions enable row level security;
drop policy if exists "cinema read" on public.cinema_sessions;
drop policy if exists "cinema admin" on public.cinema_sessions;
create policy "cinema read" on public.cinema_sessions for select using (status = 'scheduled');
create policy "cinema admin" on public.cinema_sessions for all using (public.is_admin()) with check (public.is_admin());
grant select on public.cinema_sessions to anon, authenticated;

-- réglages publics de l'avant-séance (bandes-annonces, pubs) : settings.key = 'cinema'
insert into public.settings (key, data) values ('cinema', '{"trailers": [], "ads": [], "trailerMax": 150}'::jsonb) on conflict (key) do nothing;
-- clé TMDB (lecture seule, publique) ; vide = celle de js/config.js
insert into public.settings (key, data) values ('tmdb', '{"key": ""}'::jsonb) on conflict (key) do nothing;

-- Régie (programme sur un PC du réseau local qui pilote le projecteur par ADB)
create table if not exists public.cinema_regie (
  id         boolean primary key default true check (id),
  key_hash   text,
  last_seen  timestamptz,
  status     text not null default '' check (length(status) <= 300)
);
insert into public.cinema_regie (id) values (true) on conflict (id) do nothing;
create table if not exists public.cinema_commands (
  id         bigint generated always as identity primary key,
  cmd        text not null,
  arg        text not null default '',
  created_at timestamptz not null default now(),
  taken_at   timestamptz
);
-- v2 : plus de commandes (télécommande complète), compte rendu d'exécution
alter table public.cinema_commands add column if not exists done_at timestamptz;
alter table public.cinema_commands add column if not exists ok boolean;
alter table public.cinema_commands add column if not exists result text not null default '';
alter table public.cinema_commands drop constraint if exists cinema_commands_cmd_check;
alter table public.cinema_commands drop constraint if exists cinema_commands_arg_check;
alter table public.cinema_commands drop constraint if exists cinema_commands_result_check;
alter table public.cinema_commands add constraint cinema_commands_cmd_check check (cmd in (
  'preshow', 'test', 'film', 'lobby',
  'playpause', 'stop', 'rewind', 'forward', 'up', 'down', 'left', 'right', 'ok', 'back', 'home', 'menu',
  'volup', 'voldown', 'volset', 'mute', 'unmute', 'wake', 'sleep', 'app', 'openurl', 'next', 'screenshot', 'endscreen'));
alter table public.cinema_commands add constraint cinema_commands_arg_check check (length(arg) <= 500);
alter table public.cinema_commands add constraint cinema_commands_result_check check (length(result) <= 200);
alter table public.cinema_regie drop constraint if exists cinema_regie_status_check;
alter table public.cinema_regie add constraint cinema_regie_status_check check (length(status) <= 600);
alter table public.cinema_regie enable row level security;
alter table public.cinema_commands enable row level security;
revoke all on public.cinema_regie from anon, authenticated;
revoke all on public.cinema_commands from anon, authenticated;

-- capture d'écran du projecteur (JPEG réduit, envoyé par la régie)
alter table public.cinema_regie add column if not exists shot text;
alter table public.cinema_regie add column if not exists shot_at timestamptz;
alter table public.cinema_regie drop constraint if exists cinema_regie_shot_check;
alter table public.cinema_regie add constraint cinema_regie_shot_check check (shot is null or (shot like 'data:image/jpeg;base64,%' and length(shot) <= 600000));
create or replace function public.cinema_regie_shot(p_key text, p_img text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_key is null or length(p_key) < 32 or not exists (select 1 from cinema_regie where key_hash = public.leone_hash('regie:' || p_key)) then
    raise exception 'AUTH';
  end if;
  if p_img is null or p_img not like 'data:image/jpeg;base64,%' or length(p_img) > 600000 then raise exception 'INVALID'; end if;
  update cinema_regie set shot = p_img, shot_at = now() where id;
  return true;
end;
$$;
create or replace function public.cinema_regie_getshot()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  return (select jsonb_build_object('img', shot, 'at', shot_at) from cinema_regie);
end;
$$;
revoke all on function public.cinema_regie_shot(text, text) from public;
grant execute on function public.cinema_regie_shot(text, text) to anon, authenticated;
revoke all on function public.cinema_regie_getshot() from public;
grant execute on function public.cinema_regie_getshot() to authenticated;

-- organisateur : nouvelle clé de régie (affichée une seule fois, seule son empreinte est gardée)
create or replace function public.cinema_regie_newkey()
returns text language plpgsql security definer set search_path = public as $$
declare k text := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  update cinema_regie set key_hash = public.leone_hash('regie:' || k), last_seen = null, status = '' where id;
  return k;
end;
$$;
-- organisateur : état de la régie + journal des dernières commandes
create or replace function public.cinema_regie_status()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  return (select jsonb_build_object('hasKey', key_hash is not null, 'lastSeen', last_seen, 'status', status, 'now', now(),
    'pending', (select count(*) from cinema_commands where taken_at is null and created_at > now() - interval '5 minutes'),
    'log', coalesce((select jsonb_agg(l order by l.id desc) from (
       select id, cmd, arg, created_at, taken_at, done_at, ok, result from cinema_commands order by id desc limit 12) l), '[]'::jsonb))
    from cinema_regie);
end;
$$;
-- organisateur : télécommande
drop function if exists public.cinema_command(text, text);
create or replace function public.cinema_command(p_cmd text, p_arg text default '')
returns bigint language plpgsql security definer set search_path = public as $$
declare a text := coalesce(p_arg, ''); rid bigint;
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  if p_cmd = 'openurl' and a !~ '^https://[^\s"''<>]+$' then raise exception 'INVALID'; end if;
  if p_cmd = 'volset' and a !~ '^[0-9]{1,3}$' then raise exception 'INVALID'; end if;
  if p_cmd = 'app' and a not in ('disney', 'netflix', 'prime', 'youtube', 'browser') then raise exception 'INVALID'; end if;
  delete from cinema_commands where created_at < now() - interval '1 day';
  insert into cinema_commands (cmd, arg) values (p_cmd, left(a, 500)) returning id into rid;
  return rid;
end;
$$;
-- régie : signe de vie (+ état détaillé), compte rendu des commandes faites, nouvelles commandes à faire
drop function if exists public.cinema_regie_poll(text, text);
create or replace function public.cinema_regie_poll(p_key text, p_status text default '', p_done jsonb default '[]'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare cmds jsonb;
begin
  if p_key is null or length(p_key) < 32 or not exists (select 1 from cinema_regie where key_hash = public.leone_hash('regie:' || p_key)) then
    raise exception 'AUTH';
  end if;
  update cinema_regie set last_seen = now(), status = left(coalesce(p_status, ''), 600) where id;
  -- les votes de film terminés : le gagnant devient une séance (même si personne n'ouvre le site)
  if exists (select 1 from cinema_polls where status = 'open' and closes_at <= now()) then perform public.cinema_polls_close(); end if;
  begin perform public.cinema_auto_tick(false); exception when undefined_function then null; end;
  if jsonb_typeof(p_done) = 'array' then
    update cinema_commands c set done_at = now(), ok = coalesce((d->>'ok')::boolean, true), result = left(coalesce(d->>'msg', ''), 200)
      from jsonb_array_elements(p_done) d
     where d ? 'id' and c.id = (d->>'id')::bigint and c.done_at is null;
  end if;
  with t as (
    update cinema_commands set taken_at = now()
     where taken_at is null and created_at > now() - interval '2 minutes'
    returning id, cmd, arg)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'cmd', cmd, 'arg', arg) order by id), '[]'::jsonb) into cmds from t;
  return jsonb_build_object('commands', cmds, 'now', now());
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['cinema_regie_newkey()', 'cinema_regie_status()', 'cinema_command(text, text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
  execute 'revoke all on function public.cinema_regie_poll(text, text, jsonb) from public';
  execute 'grant execute on function public.cinema_regie_poll(text, text, jsonb) to anon, authenticated';
end $$;

-- Ancienne séance de test « Cars » : supprimée (et retirée si elle existe encore)
delete from public.cinema_sessions where id = 'c4a5e000-0000-4000-8000-00000000ca25';

-- =============================================================
-- CINÉMA (v4) : places, buvette, VF/VO, propositions de films, votes, réservation de la salle
-- =============================================================
alter table public.cinema_sessions add column if not exists capacity int not null default 12;
alter table public.cinema_sessions add column if not exists audio text not null default 'vf';
alter table public.cinema_sessions add column if not exists edition text not null default '';
alter table public.cinema_sessions add column if not exists message text not null default '';
alter table public.cinema_sessions add column if not exists preshow jsonb;
alter table public.cinema_sessions drop constraint if exists cinema_sessions_capacity_check;
alter table public.cinema_sessions drop constraint if exists cinema_sessions_audio_check;
alter table public.cinema_sessions drop constraint if exists cinema_sessions_edition_check;
alter table public.cinema_sessions drop constraint if exists cinema_sessions_message_check;
alter table public.cinema_sessions drop constraint if exists cinema_sessions_preshow_check;
alter table public.cinema_sessions add constraint cinema_sessions_capacity_check check (capacity between 0 and 200);
-- Places illimitées : « Je viens » compte seulement qui vient (plus de nombre de places)
alter table public.cinema_sessions alter column capacity set default 0;
update public.cinema_sessions set capacity = 0 where capacity <> 0;
alter table public.cinema_sessions add constraint cinema_sessions_audio_check check (audio in ('vf', 'vostfr', 'vo'));
alter table public.cinema_sessions add constraint cinema_sessions_edition_check check (length(edition) <= 40);
alter table public.cinema_sessions add constraint cinema_sessions_message_check check (length(message) <= 140);
alter table public.cinema_sessions add constraint cinema_sessions_preshow_check check (preshow is null or (jsonb_typeof(preshow) = 'array' and jsonb_array_length(preshow) <= 40 and length(preshow::text) <= 40000));

-- ---------- Places (« Je viens ») + buvette ----------
create table if not exists public.cinema_bookings (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.cinema_sessions(id) on delete cascade,
  device_hash text not null,
  name        text not null check (length(name) between 1 and 40),
  seats       int  not null default 1 check (seats between 1 and 6),
  snack       text not null default '' check (length(snack) <= 60),
  ip_hash     text,
  created_at  timestamptz not null default now(),
  unique (session_id, device_hash)
);
alter table public.cinema_bookings enable row level security;
drop policy if exists "cinema bookings admin" on public.cinema_bookings;
create policy "cinema bookings admin" on public.cinema_bookings for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.cinema_bookings from anon;
-- langue du site de chaque spectateur (pour choisir VF ou VOSTFR) : aucune donnée personnelle
alter table public.cinema_bookings add column if not exists lang text not null default '';
alter table public.cinema_bookings drop constraint if exists cinema_bookings_lang_check;
alter table public.cinema_bookings add constraint cinema_bookings_lang_check check (lang ~ '^[a-z]{0,3}$');

-- Erreurs : INVALID, NOT_FOUND, CLOSED, RATE_LIMIT
drop function if exists public.cinema_book(uuid, text, text, int, text);
create or replace function public.cinema_book(p_session uuid, p_device text, p_name text, p_seats int, p_snack text, p_lang text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare s cinema_sessions; dev text; taken int; nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'); iph text := public.leone_client_ip_hash();
  lg text := case when lower(coalesce(p_lang, '')) ~ '^[a-z]{2,3}$' then lower(p_lang) else '' end;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or length(nm) not between 1 and 40 or coalesce(p_seats, 0) not between 1 and 6 then raise exception 'INVALID'; end if;
  select * into s from cinema_sessions where id = p_session and status = 'scheduled' for update;
  if s.id is null then raise exception 'NOT_FOUND'; end if;
  if s.starts_at + make_interval(mins => s.duration_min) < now() then raise exception 'CLOSED'; end if;
  dev := public.leone_hash(p_device);
  select coalesce(sum(seats), 0) into taken from cinema_bookings where session_id = s.id and device_hash <> dev;
  -- places illimitées : « Je viens » ne bloque jamais (plus de « complet »)
  if not exists (select 1 from cinema_bookings where session_id = s.id and device_hash = dev)
     and iph is not null and (select count(*) from cinema_bookings where ip_hash = iph and created_at > now() - interval '1 hour') >= 20 then
    raise exception 'RATE_LIMIT';
  end if;
  insert into cinema_bookings (session_id, device_hash, name, seats, snack, ip_hash, lang)
  values (s.id, dev, nm, p_seats, left(trim(coalesce(p_snack, '')), 60), iph, lg)
  on conflict (session_id, device_hash) do update set name = excluded.name, seats = excluded.seats, snack = excluded.snack, lang = excluded.lang;
  return jsonb_build_object('taken', taken + p_seats, 'capacity', s.capacity);
end;
$$;
create or replace function public.cinema_unbook(p_session uuid, p_device text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  delete from cinema_bookings where session_id = p_session and device_hash = public.leone_hash(p_device);
  return found;
end;
$$;
-- public : places prises, buvette (sans prénoms), ma réservation
create or replace function public.cinema_public_bookings(p_device text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_object_agg(s.id, jsonb_build_object(
    'taken', coalesce((select sum(b.seats) from cinema_bookings b where b.session_id = s.id), 0),
    'snacks', coalesce((select jsonb_agg(b.snack order by b.created_at) from cinema_bookings b where b.session_id = s.id and b.snack <> ''), '[]'::jsonb),
    'langs', coalesce((select jsonb_object_agg(l.lang, l.n) from (select b.lang, sum(b.seats) n from cinema_bookings b where b.session_id = s.id and b.lang <> '' group by b.lang) l), '{}'::jsonb),
    'mine', (select jsonb_build_object('name', b.name, 'seats', b.seats, 'snack', b.snack) from cinema_bookings b
              where b.session_id = s.id and p_device ~ '^[0-9a-f]{32,128}$' and b.device_hash = public.leone_hash(p_device)))), '{}'::jsonb)
  from cinema_sessions s
  where s.status = 'scheduled' and s.starts_at + make_interval(mins => s.duration_min) > now() - interval '1 day';
$$;

-- ---------- Films proposés par les résidents (fiche TMDB) ----------
create table if not exists public.cinema_suggestions (
  id          uuid primary key default gen_random_uuid(),
  tmdb_id     int not null check (tmdb_id > 0),
  media       text not null check (media in ('movie', 'tv')),
  title       text not null check (length(title) between 1 and 200),
  year        int,
  poster      text not null default '' check (poster = '' or poster ~ '^https://image\.tmdb\.org/[^\s"<>'']+$'),
  overview    text not null default '' check (length(overview) <= 600),
  runtime     int check (runtime is null or runtime between 1 and 600),
  wished_date date,
  note        text not null default '' check (length(note) <= 200),
  name        text not null default '' check (length(name) <= 40),
  status      text not null default 'new' check (status in ('new', 'scheduled', 'rejected')),
  device_hash text not null,
  ip_hash     text,
  created_at  timestamptz not null default now()
);
create table if not exists public.cinema_suggestion_votes (
  suggestion_id uuid not null references public.cinema_suggestions(id) on delete cascade,
  device_hash   text not null,
  created_at    timestamptz not null default now(),
  primary key (suggestion_id, device_hash)
);
alter table public.cinema_suggestions enable row level security;
alter table public.cinema_suggestion_votes enable row level security;
drop policy if exists "cinema suggestions admin" on public.cinema_suggestions;
create policy "cinema suggestions admin" on public.cinema_suggestions for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.cinema_suggestions from anon;
revoke all on public.cinema_suggestion_votes from anon, authenticated;

-- Erreurs : INVALID, RATE_LIMIT
create or replace function public.cinema_suggest(p_device text, p_media text, p_tmdb int, p_title text, p_year int, p_poster text,
  p_overview text, p_runtime int, p_date date, p_note text, p_name text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; rid uuid; iph text := public.leone_client_ip_hash();
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or p_media not in ('movie', 'tv') or coalesce(p_tmdb, 0) <= 0
     or length(trim(coalesce(p_title, ''))) not between 1 and 200 then raise exception 'INVALID'; end if;
  if p_date is not null and (p_date < current_date or p_date > current_date + 365) then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  -- déjà proposé : on ajoute simplement un 👍
  select id into rid from cinema_suggestions where tmdb_id = p_tmdb and media = p_media and status = 'new' limit 1;
  if rid is not null then
    insert into cinema_suggestion_votes (suggestion_id, device_hash) values (rid, dev) on conflict do nothing;
    return jsonb_build_object('id', rid, 'existing', true);
  end if;
  if (select count(*) from cinema_suggestions where device_hash = dev and created_at > now() - interval '1 day') >= 5
     or (iph is not null and (select count(*) from cinema_suggestions where ip_hash = iph and created_at > now() - interval '1 hour') >= 15) then
    raise exception 'RATE_LIMIT';
  end if;
  insert into cinema_suggestions (tmdb_id, media, title, year, poster, overview, runtime, wished_date, note, name, device_hash, ip_hash)
  values (p_tmdb, p_media, left(trim(p_title), 200), p_year,
          case when coalesce(p_poster, '') ~ '^https://image\.tmdb\.org/[^\s"<>'']+$' then p_poster else '' end,
          left(coalesce(p_overview, ''), 600), case when p_runtime between 1 and 600 then p_runtime end, p_date,
          left(trim(coalesce(p_note, '')), 200), left(regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'), 40), dev, iph)
  returning id into rid;
  insert into cinema_suggestion_votes (suggestion_id, device_hash) values (rid, dev);
  return jsonb_build_object('id', rid, 'existing', false);
end;
$$;
create or replace function public.cinema_suggest_vote(p_id uuid, p_device text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; voted boolean;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  if not exists (select 1 from cinema_suggestions where id = p_id and status = 'new') then raise exception 'NOT_FOUND'; end if;
  dev := public.leone_hash(p_device);
  delete from cinema_suggestion_votes where suggestion_id = p_id and device_hash = dev;
  voted := not found;
  if voted then insert into cinema_suggestion_votes (suggestion_id, device_hash) values (p_id, dev); end if;
  return jsonb_build_object('voted', voted);
end;
$$;
-- public : propositions (sans prénom), nombre de 👍, mon vote
create or replace function public.cinema_suggestions_public(p_device text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by (x->>'status') = 'scheduled', (x->>'votes')::int desc, x->>'created_at' desc), '[]'::jsonb) from (
    select jsonb_build_object('id', s.id, 'tmdb', s.tmdb_id, 'media', s.media, 'title', s.title, 'year', s.year, 'poster', s.poster,
      'overview', s.overview, 'runtime', s.runtime, 'date', s.wished_date, 'note', s.note, 'status', s.status, 'created_at', s.created_at,
      'votes', (select count(*) from cinema_suggestion_votes v where v.suggestion_id = s.id),
      'mine', p_device ~ '^[0-9a-f]{32,128}$' and exists (select 1 from cinema_suggestion_votes v where v.suggestion_id = s.id and v.device_hash = public.leone_hash(p_device))) x
    from cinema_suggestions s
    where s.status = 'new' or (s.status = 'scheduled' and s.created_at > now() - interval '60 days')
    limit 80) t;
$$;
-- organisateur : propositions avec le prénom
create or replace function public.cinema_suggestions_admin()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', s.id, 'tmdb', s.tmdb_id, 'media', s.media, 'title', s.title, 'year', s.year, 'poster', s.poster,
      'runtime', s.runtime, 'date', s.wished_date, 'note', s.note, 'name', s.name, 'status', s.status, 'created_at', s.created_at,
      'votes', (select count(*) from cinema_suggestion_votes v where v.suggestion_id = s.id)) order by s.created_at desc)
    from cinema_suggestions s where s.status <> 'rejected' or s.created_at > now() - interval '30 days'), '[]'::jsonb);
end;
$$;

-- ---------- Vote du film (le gagnant est programmé tout seul) ----------
create table if not exists public.cinema_polls (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (length(title) between 1 and 120),
  slot        timestamptz not null,
  closes_at   timestamptz not null,
  candidates  jsonb not null check (jsonb_typeof(candidates) = 'array' and jsonb_array_length(candidates) between 2 and 4),
  status      text not null default 'open' check (status in ('open', 'closed')),
  winner      int,
  session_id  uuid references public.cinema_sessions(id) on delete set null,
  created_at  timestamptz not null default now()
);
create table if not exists public.cinema_poll_votes (
  poll_id     uuid not null references public.cinema_polls(id) on delete cascade,
  device_hash text not null,
  choice      int not null check (choice between 0 and 3),
  created_at  timestamptz not null default now(),
  primary key (poll_id, device_hash)
);
alter table public.cinema_polls enable row level security;
alter table public.cinema_poll_votes enable row level security;
drop policy if exists "cinema polls read" on public.cinema_polls;
drop policy if exists "cinema polls admin" on public.cinema_polls;
create policy "cinema polls read" on public.cinema_polls for select using (true);
create policy "cinema polls admin" on public.cinema_polls for all using (public.is_admin()) with check (public.is_admin());
grant select on public.cinema_polls to anon, authenticated;
revoke all on public.cinema_poll_votes from anon, authenticated;

-- clôture des votes échus : le film gagnant devient une séance (appelée par le site et la régie)
create or replace function public.cinema_polls_close()
returns int language plpgsql security definer set search_path = public as $$
declare p cinema_polls; w int; c jsonb; sid uuid; n int := 0;
begin
  for p in select * from cinema_polls where status = 'open' and closes_at <= now() for update skip locked loop
    select v.choice into w from cinema_poll_votes v where v.poll_id = p.id
      group by v.choice order by count(*) desc, v.choice asc limit 1;
    w := coalesce(w, 0);
    c := p.candidates -> w;
    insert into cinema_sessions (title, year, duration_min, genre, age, synopsis, synopsis_en, poster_url, trailer, platform, watch_url, starts_at, preshow_min, kind)
    values (left(coalesce(c->>'title', 'Film'), 120),
            case when (c->>'year') ~ '^\d{4}$' then (c->>'year')::int end,
            least(400, greatest(1, coalesce(nullif(c->>'runtime', '')::int, 120))),
            left(coalesce(c->>'genre', ''), 60),
            case when c->>'age' in ('tp', '10', '12', '16', '18') then c->>'age' else 'tp' end,
            left(coalesce(c->>'overview', ''), 1200), left(coalesce(c->>'overview_en', ''), 1200),
            case when coalesce(c->>'poster', '') ~ '^https://[^\s"<>]+$' then c->>'poster' else '' end,
            case when coalesce(c->>'trailer', '') ~ '^[A-Za-z0-9_-]{11}$' then c->>'trailer' else '' end,
            case when c->>'platform' in ('disney', 'netflix', 'prime', 'youtube') then c->>'platform' else 'other' end,
            '', p.slot, 15, 'film')
    returning id into sid;
    update cinema_polls set status = 'closed', winner = w, session_id = sid where id = p.id;
    if (c->>'tmdb') ~ '^\d+$' then update cinema_suggestions set status = 'scheduled' where tmdb_id = (c->>'tmdb')::int and status = 'new'; end if;
    n := n + 1;
  end loop;
  return n;
end;
$$;
-- Erreurs : INVALID, NOT_FOUND, CLOSED
create or replace function public.cinema_poll_vote(p_poll uuid, p_device text, p_choice int)
returns boolean language plpgsql security definer set search_path = public as $$
declare p cinema_polls;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  select * into p from cinema_polls where id = p_poll;
  if p.id is null then raise exception 'NOT_FOUND'; end if;
  if p.status <> 'open' or p.closes_at <= now() then raise exception 'CLOSED'; end if;
  if p_choice is null or p_choice < 0 or p_choice >= jsonb_array_length(p.candidates) then raise exception 'INVALID'; end if;
  insert into cinema_poll_votes (poll_id, device_hash, choice) values (p.id, public.leone_hash(p_device), p_choice)
  on conflict (poll_id, device_hash) do update set choice = excluded.choice, created_at = now();
  return true;
end;
$$;
create or replace function public.cinema_polls_public(p_device text)
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  perform public.cinema_polls_close();
  -- pilote automatique du cinéma (défini plus bas : ignoré tant que supabase.sql n'a pas tout créé)
  begin perform public.cinema_auto_tick(false); exception when undefined_function then null; end;
  return coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'title', p.title, 'slot', p.slot, 'closes_at', p.closes_at, 'candidates', p.candidates,
      'status', p.status, 'winner', p.winner, 'session_id', p.session_id,
      'counts', (select coalesce(jsonb_object_agg(choice, n), '{}'::jsonb) from (select choice, count(*) n from cinema_poll_votes v where v.poll_id = p.id group by choice) t),
      'mine', (select v.choice from cinema_poll_votes v where v.poll_id = p.id and p_device ~ '^[0-9a-f]{32,128}$' and v.device_hash = public.leone_hash(p_device)))
      order by p.status = 'closed', p.closes_at)
    from cinema_polls p where p.status = 'open' or p.closes_at > now() - interval '7 days'), '[]'::jsonb);
end;
$$;

-- ---------- Réservation de la salle (séance privée, validée par un organisateur) ----------
create table if not exists public.cinema_room_requests (
  id          uuid primary key default gen_random_uuid(),
  starts_at   timestamptz not null,
  ends_at     timestamptz not null,
  name        text not null check (length(name) between 1 and 40),
  reason      text not null default '' check (length(reason) <= 200),
  people      int not null default 2 check (people between 1 and 50),
  status      text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note  text not null default '' check (length(admin_note) <= 200),
  device_hash text not null,
  ip_hash     text,
  created_at  timestamptz not null default now(),
  check (ends_at > starts_at and ends_at <= starts_at + interval '8 hours')
);
alter table public.cinema_room_requests enable row level security;
drop policy if exists "cinema room admin" on public.cinema_room_requests;
create policy "cinema room admin" on public.cinema_room_requests for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.cinema_room_requests from anon;

-- Erreurs : INVALID, BUSY, RATE_LIMIT
create or replace function public.cinema_room_request(p_device text, p_start timestamptz, p_end timestamptz, p_name text, p_reason text, p_people int)
returns uuid language plpgsql security definer set search_path = public as $$
declare dev text; rid uuid; iph text := public.leone_client_ip_hash(); nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or length(nm) not between 1 and 40 or p_start is null or p_end is null
     or p_start < now() or p_end <= p_start or p_end > p_start + interval '8 hours' or p_start > now() + interval '120 days'
     or coalesce(p_people, 0) not between 1 and 50 then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  if exists (select 1 from cinema_sessions s where s.status = 'scheduled'
               and tstzrange(s.starts_at - make_interval(mins => s.preshow_min), s.starts_at + make_interval(mins => s.duration_min)) && tstzrange(p_start, p_end))
     or exists (select 1 from cinema_room_requests r where r.status = 'approved' and tstzrange(r.starts_at, r.ends_at) && tstzrange(p_start, p_end)) then
    raise exception 'BUSY';
  end if;
  if (select count(*) from cinema_room_requests where device_hash = dev and created_at > now() - interval '1 day') >= 3
     or (iph is not null and (select count(*) from cinema_room_requests where ip_hash = iph and created_at > now() - interval '1 hour') >= 10) then
    raise exception 'RATE_LIMIT';
  end if;
  insert into cinema_room_requests (starts_at, ends_at, name, reason, people, device_hash, ip_hash)
  values (p_start, p_end, nm, left(trim(coalesce(p_reason, '')), 200), p_people, dev, iph) returning id into rid;
  return rid;
end;
$$;
-- public : créneaux réservés (sans nom) + mes demandes
create or replace function public.cinema_room_public(p_device text)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'busy', coalesce((select jsonb_agg(jsonb_build_object('start', r.starts_at, 'end', r.ends_at) order by r.starts_at)
                      from cinema_room_requests r where r.status = 'approved' and r.ends_at > now()), '[]'::jsonb),
    'mine', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'start', r.starts_at, 'end', r.ends_at, 'status', r.status, 'note', r.admin_note, 'reason', r.reason, 'people', r.people) order by r.starts_at)
                      from cinema_room_requests r where p_device ~ '^[0-9a-f]{32,128}$' and r.device_hash = public.leone_hash(p_device) and r.ends_at > now() - interval '7 days'), '[]'::jsonb));
$$;

do $$
declare f text;
begin
  foreach f in array array['cinema_book(uuid, text, text, int, text, text)', 'cinema_unbook(uuid, text)', 'cinema_public_bookings(text)',
    'cinema_suggest(text, text, int, text, int, text, text, int, date, text, text)', 'cinema_suggest_vote(uuid, text)', 'cinema_suggestions_public(text)',
    'cinema_polls_close()', 'cinema_poll_vote(uuid, text, int)', 'cinema_polls_public(text)',
    'cinema_room_request(text, timestamptz, timestamptz, text, text, int)', 'cinema_room_public(text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
  execute 'revoke all on function public.cinema_suggestions_admin() from public';
  execute 'grant execute on function public.cinema_suggestions_admin() to authenticated';
end $$;

-- =============================================================
-- =====================================================================
-- Cinéma : chaque résident peut PROGRAMMER une séance (film ou série TMDB, VF / VOSTFR / VO)
-- La séance apparaît tout de suite au planning si le créneau est libre. L'auteur (empreinte de
-- l'appareil) est gardé à part, lisible seulement par l'organisateur ; il peut annuler sa séance.
-- Erreurs : INVALID, BUSY (créneau pris), LIMIT (3 séances à venir par appareil), RATE_LIMIT
-- =====================================================================
alter table public.cinema_sessions add column if not exists host_name text not null default '';
alter table public.cinema_sessions drop constraint if exists cinema_sessions_host_name_check;
alter table public.cinema_sessions add constraint cinema_sessions_host_name_check check (length(host_name) <= 40);
create table if not exists public.cinema_session_owners (
  session_id  uuid primary key references public.cinema_sessions(id) on delete cascade,
  device_hash text not null,
  ip_hash     text,
  created_at  timestamptz not null default now()
);
alter table public.cinema_session_owners enable row level security;
drop policy if exists "cinema owners admin" on public.cinema_session_owners;
create policy "cinema owners admin" on public.cinema_session_owners for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.cinema_session_owners from anon;

create or replace function public.cinema_program(p_device text, p_media text, p_tmdb int, p_title text, p_year int, p_poster text,
  p_overview text, p_runtime int, p_genre text, p_age text, p_trailer text, p_platform text, p_start timestamptz, p_audio text, p_name text, p_episode text)
returns uuid language plpgsql security definer set search_path = public as $$
declare dev text; sid uuid; iph text := public.leone_client_ip_hash(); dur int := case when p_runtime between 1 and 400 then p_runtime else 120 end;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or p_media not in ('movie', 'tv') or length(trim(coalesce(p_title, ''))) not between 1 and 120
     or p_start is null or p_start < now() + interval '10 minutes' or p_start > now() + interval '120 days'
     or coalesce(p_audio, 'vf') not in ('vf', 'vostfr', 'vo') then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  -- créneau libre : ni séance (avant-séance comprise) ni réservation privée acceptée
  if exists (select 1 from cinema_sessions s where s.status = 'scheduled'
               and tstzrange(s.starts_at - make_interval(mins => s.preshow_min), s.starts_at + make_interval(mins => s.duration_min))
                   && tstzrange(p_start - interval '15 minutes', p_start + make_interval(mins => dur)))
     or exists (select 1 from cinema_room_requests r where r.status = 'approved'
               and tstzrange(r.starts_at, r.ends_at) && tstzrange(p_start - interval '15 minutes', p_start + make_interval(mins => dur))) then
    raise exception 'BUSY';
  end if;
  if (select count(*) from cinema_session_owners o join cinema_sessions s on s.id = o.session_id
       where o.device_hash = dev and s.status = 'scheduled' and s.starts_at > now()) >= 3 then raise exception 'LIMIT'; end if;
  if iph is not null and (select count(*) from cinema_session_owners where ip_hash = iph and created_at > now() - interval '1 day') >= 8 then raise exception 'RATE_LIMIT'; end if;
  insert into cinema_sessions (title, year, duration_min, genre, age, synopsis, poster_url, trailer, platform, starts_at, preshow_min, kind, episode, audio, host_name, capacity)
  values (left(trim(p_title), 120), case when p_year between 1890 and 2100 then p_year end, dur, left(coalesce(p_genre, ''), 60),
          case when p_age in ('tp', '10', '12', '16', '18') then p_age else 'tp' end, left(coalesce(p_overview, ''), 1200),
          case when coalesce(p_poster, '') ~ '^https://image\.tmdb\.org/[^\s"<>'']+$' and length(p_poster) <= 500 then p_poster else '' end,
          case when coalesce(p_trailer, '') ~ '^[A-Za-z0-9_-]{11}$' then p_trailer else '' end,
          case when p_platform in ('disney', 'netflix', 'prime', 'youtube', 'other') then p_platform else 'other' end,
          p_start, 15, case when p_media = 'tv' then 'serie' else 'film' end,
          case when p_media = 'tv' then left(trim(coalesce(p_episode, '')), 80) else '' end, coalesce(p_audio, 'vf'),
          left(regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'), 40), 0)
  returning id into sid;
  insert into cinema_session_owners (session_id, device_hash, ip_hash) values (sid, dev, iph);
  -- le film était proposé : il passe en « programmé »
  update cinema_suggestions set status = 'scheduled' where tmdb_id = p_tmdb and media = p_media and status = 'new';
  return sid;
end;
$$;
-- annuler une séance qu'on a soi-même programmée (avant qu'elle commence)
create or replace function public.cinema_unprogram(p_id uuid, p_device text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  update cinema_sessions s set status = 'cancelled'
   where s.id = p_id and s.status = 'scheduled' and s.starts_at > now()
     and exists (select 1 from cinema_session_owners o where o.session_id = s.id and o.device_hash = public.leone_hash(p_device));
  if not found then raise exception 'NOT_FOUND'; end if;
  return true;
end;
$$;
-- les séances que j'ai programmées (identifiants)
create or replace function public.cinema_my_programs(p_device text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(o.session_id), '[]'::jsonb) from cinema_session_owners o
   where p_device ~ '^[0-9a-f]{32,128}$' and o.device_hash = public.leone_hash(p_device);
$$;
do $$
declare f text;
begin
  foreach f in array array['cinema_program(text, text, int, text, int, text, text, int, text, text, text, text, timestamptz, text, text, text)', 'cinema_unprogram(uuid, text)', 'cinema_my_programs(text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- =====================================================================
-- Cinéma (4) : pubs en image/vidéo pour l'avant-séance, rappel 1 h avant la séance
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cinema', 'cinema', true, 52428800, array['image/jpeg', 'image/png', 'video/mp4'])
on conflict (id) do update set public = true, file_size_limit = 52428800, allowed_mime_types = array['image/jpeg', 'image/png', 'video/mp4'];
drop policy if exists "cinema media admin insert" on storage.objects;
drop policy if exists "cinema media admin delete" on storage.objects;
create policy "cinema media admin insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'cinema' and public.is_admin());
create policy "cinema media admin delete" on storage.objects for delete to authenticated
  using (bucket_id = 'cinema' and public.is_admin());

alter table public.cinema_sessions add column if not exists reminded_at timestamptz;

-- Appelée par la fonction « notify » avec la clé de la régie : séances qui commencent dans ~1 h,
-- et les appareils (empreintes) qui ont réservé. Chaque séance n'est rappelée qu'une fois.
create or replace function public.cinema_reminders_due(p_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare out jsonb;
begin
  if p_key is null or length(p_key) < 32 or not exists (select 1 from cinema_regie where key_hash = public.leone_hash('regie:' || p_key)) then
    raise exception 'AUTH';
  end if;
  with due as (
    update cinema_sessions set reminded_at = now()
     where status = 'scheduled' and reminded_at is null
       and starts_at between now() + interval '40 minutes' and now() + interval '65 minutes'
    returning id, title, starts_at)
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'title', d.title, 'starts_at', d.starts_at,
           'devices', (select coalesce(jsonb_agg(b.device_hash), '[]'::jsonb) from cinema_bookings b where b.session_id = d.id))), '[]'::jsonb)
    into out from due d;
  return out;
end;
$$;
revoke all on function public.cinema_reminders_due(text) from public;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.cinema_reminders_due(text) to service_role; end if; end $$;

-- =====================================================================
-- Paris & pronos : ligue « Loup Garou » (qui est le loup ?) et ligue « Paris LEONE »
-- L'organisateur programme les paris (ouverture / clôture), puis indique la bonne réponse.
-- Les joueurs choisissent un pseudo (public dans le classement) ; une bonne réponse rapporte
-- les points du pari ; les paris « bonus » (facultatifs, plus difficiles) en rapportent plus.
-- =====================================================================
create table if not exists public.bet_players (
  device_hash text primary key,
  pseudo      text not null check (length(pseudo) between 2 and 20),
  ip_hash     text,
  created_at  timestamptz not null default now(),
  last_seen   timestamptz not null default now()
);
create unique index if not exists bet_players_pseudo_key on public.bet_players (lower(pseudo));
-- profil de joueur commun à tous les jeux (paris, quiz, tournois)
alter table public.bet_players add column if not exists bets_ok boolean not null default true; -- false = profil créé hors paris pendant une partie privée
alter table public.bet_players add column if not exists avatar text not null default '' check (length(avatar) <= 8);
alter table public.bet_players enable row level security;
drop policy if exists "bet players admin" on public.bet_players;
create policy "bet players admin" on public.bet_players for all using (public.is_game_master()) with check (public.is_game_master());
revoke all on public.bet_players from anon;

create table if not exists public.bets (
  id         uuid primary key default gen_random_uuid(),
  league     text not null default 'lg' check (league in ('lg', 'leone')),
  round      text not null default '' check (length(round) <= 60),
  title      text not null check (length(title) between 3 and 140),
  detail     text not null default '' check (length(detail) <= 400),
  options    jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 30),
  points     int not null default 1 check (points between 1 and 50),
  bonus      boolean not null default false,
  opens_at   timestamptz not null default now(),
  closes_at  timestamptz not null,
  answers    jsonb check (answers is null or jsonb_typeof(answers) = 'array'),
  cancelled  boolean not null default false,
  created_at timestamptz not null default now(),
  check (closes_at > opens_at)
);
create index if not exists bets_league_idx on public.bets (league, opens_at);
-- ordre d'affichage choisi par l'organisateur (null = ordre automatique)
alter table public.bets add column if not exists sort int;
-- ligues libres (Koh-Lanta, Star Ac, matchs, Eurovision…) en plus de « lg » et « leone »
alter table public.bets drop constraint if exists bets_league_check;
alter table public.bets add constraint bets_league_check check (league ~ '^[a-z0-9]{2,12}$');
alter table public.bets enable row level security;
drop policy if exists "bets admin" on public.bets;
create policy "bets admin" on public.bets for all using (public.is_game_master()) with check (public.is_game_master());
revoke all on public.bets from anon;

create table if not exists public.bet_picks (
  bet_id      uuid not null references public.bets(id) on delete cascade,
  device_hash text not null references public.bet_players(device_hash) on delete cascade,
  choice      int not null check (choice between 0 and 29),
  created_at  timestamptz not null default now(),
  primary key (bet_id, device_hash)
);
alter table public.bet_picks enable row level security;
drop policy if exists "bet picks admin" on public.bet_picks;
create policy "bet picks admin" on public.bet_picks for all using (public.is_game_master()) with check (public.is_game_master());
revoke all on public.bet_picks from anon;

-- liste des joueurs de l'émission (ligue Loup Garou), saison : modifiables dans Organiser
insert into public.settings (key, data) values ('bets', '{"season": "", "lgPlayers": []}'::jsonb) on conflict (key) do nothing;
-- les maîtres du jeu peuvent modifier la saison et les candidats (réglage « bets » uniquement)
drop policy if exists "settings bets games" on public.settings;
create policy "settings bets games" on public.settings for all using (key = 'bets' and public.is_game_master()) with check (key = 'bets' and public.is_game_master());

-- v2 (façon « Mon Petit Prono ») : catégorie du pari, verrouillage manuel par l'organisateur
-- (closes_at vide = ouvert jusqu'au clic sur « Bloquer »), partie privée avec un code.
alter table public.bets add column if not exists cat text not null default '';
alter table public.bets drop constraint if exists bets_cat_check;
-- v3 : catégories libres créées dans Organiser (clé courte), sujet du pari (rôle / destin / fiche personnage)
-- pour la révélation en un clic, date de révélation (bonus d'anticipation)
alter table public.bets add constraint bets_cat_check check (cat ~ '^[a-z0-9_]{0,24}$');
alter table public.bets add column if not exists topic text not null default '';
alter table public.bets drop constraint if exists bets_topic_check;
alter table public.bets add constraint bets_topic_check check (length(topic) <= 100);
alter table public.bets add column if not exists revealed_at timestamptz;
create or replace function public.bets_revealed_at() returns trigger language plpgsql as $$
begin
  if new.answers is null then new.revealed_at := null;
  elsif tg_op = 'INSERT' or old.answers is null then new.revealed_at := now();
  end if;
  return new;
end;
$$;
drop trigger if exists bets_revealed_at on public.bets;
create trigger bets_revealed_at before insert or update of answers on public.bets for each row execute function public.bets_revealed_at();
alter table public.bets alter column closes_at drop not null;
alter table public.bets drop constraint if exists bets_check;
alter table public.bets add constraint bets_check check (closes_at is null or closes_at > opens_at);

-- photos des candidats (fiches personnages) : bucket public « bets », envoi réservé aux maîtres du jeu
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bets', 'bets', true, 5242880, array['image/jpeg'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg'];
drop policy if exists "bets photos insert" on storage.objects;
drop policy if exists "bets photos delete" on storage.objects;
create policy "bets photos insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'bets' and public.is_game_master());
create policy "bets photos delete" on storage.objects for delete to authenticated
  using (bucket_id = 'bets' and public.is_game_master());

create table if not exists public.bet_config (
  id   boolean primary key default true check (id),
  code text not null default '' check (code ~ '^[A-Z0-9]{0,12}$')
);
insert into public.bet_config (id, code) values (true, '') on conflict (id) do nothing;
alter table public.bet_config enable row level security;
drop policy if exists "bet config admin" on public.bet_config;
create policy "bet config admin" on public.bet_config for all using (public.is_game_master()) with check (public.is_game_master());
revoke all on public.bet_config from anon;

-- choisir / changer son pseudo (code de la partie demandé à l'inscription si la partie est privée)
drop function if exists public.bets_join(text, text);
-- Le code personnel rattache uniquement les pronostics du nouvel appareil.
create table if not exists public.bet_recovery (
  player text primary key references public.bet_players(device_hash) on delete cascade,
  code_hash text not null unique
);
create table if not exists public.bet_devices (
  device_hash text primary key,
  player text not null references public.bet_players(device_hash) on delete cascade
);
alter table public.bet_recovery enable row level security;
alter table public.bet_devices enable row level security;
revoke all on public.bet_recovery, public.bet_devices from public, anon, authenticated;

create or replace function public.bets_player_key(p_device text)
returns text language sql stable set search_path = public as $$
  select coalesce((select player from bet_devices where device_hash = public.leone_hash(p_device)), public.leone_hash(p_device));
$$;
revoke all on function public.bets_player_key(text) from public, anon, authenticated;

create or replace function public.bets_new_recovery_code(p_player text)
returns text language plpgsql set search_path = public as $$
declare secret text := encode(extensions.gen_random_bytes(12), 'hex');
begin
  insert into bet_recovery values (p_player, public.leone_hash(secret))
    on conflict (player) do update set code_hash = excluded.code_hash;
  return secret;
end;
$$;
revoke all on function public.bets_new_recovery_code(text) from public, anon, authenticated;

create or replace function public.bets_issue_code(p_device text)
returns text language plpgsql security definer set search_path = public as $$
declare dev text;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  dev := public.bets_player_key(p_device);
  if not exists (select 1 from bet_players where device_hash = dev and bets_ok) then raise exception 'BET_JOIN'; end if;
  return public.bets_new_recovery_code(dev);
end;
$$;

create or replace function public.bets_admin_issue_code(p_pseudo text)
returns text language plpgsql security definer set search_path = public as $$
declare target text;
begin
  if public.is_admin() is not true then raise exception 'AUTH'; end if;
  select device_hash into target from bet_players
    where bets_ok and lower(pseudo) = lower(trim(p_pseudo)) for update;
  if target is null then raise exception 'NOT_FOUND'; end if;
  return public.bets_new_recovery_code(target);
end;
$$;
revoke all on function public.bets_admin_issue_code(text) from public, anon;
grant execute on function public.bets_admin_issue_code(text) to authenticated;

create or replace function public.bets_recover(p_device text, p_code text)
returns boolean language plpgsql security definer set search_path = public as $$
declare dev text; target text;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_device, 0));
  dev := public.leone_hash(p_device);
  select r.player into target from bet_recovery r join bet_players p on p.device_hash = r.player
    where r.code_hash = public.leone_hash(lower(trim(p_code))) and p.bets_ok;
  if target is null then raise exception 'BET_RECOVERY'; end if;
  if dev = target then return true; end if;
  if exists (select 1 from bet_players where device_hash = dev) then raise exception 'BET_DEVICE'; end if;
  insert into bet_devices values (dev, target) on conflict (device_hash) do nothing;
  if public.bets_player_key(p_device) <> target then raise exception 'BET_DEVICE'; end if;
  return true;
end;
$$;
grant execute on function public.bets_issue_code(text), public.bets_recover(text,text) to anon, authenticated;

create or replace function public.bets_join(p_device text, p_pseudo text, p_code text default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; ps text := regexp_replace(trim(coalesce(p_pseudo, '')), '\s+', ' ', 'g'); iph text := public.leone_client_ip_hash(); cfg text;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or length(ps) not between 2 and 20 or ps ~ '[<>"]' then raise exception 'INVALID'; end if;
  perform pg_advisory_xact_lock(hashtextextended(p_device, 0));
  dev := public.bets_player_key(p_device);
  select code into cfg from bet_config where id;
  if coalesce(cfg, '') <> '' and not exists (select 1 from bet_players where device_hash = dev and bets_ok)
     and upper(trim(coalesce(p_code, ''))) <> cfg then
    raise exception 'BET_CODE';
  end if;
  if exists (select 1 from bet_players where lower(pseudo) = lower(ps) and device_hash <> dev) then raise exception 'BET_PSEUDO'; end if;
  if not exists (select 1 from bet_players where device_hash = dev)
     and iph is not null and (select count(*) from bet_players where ip_hash = iph and created_at > now() - interval '1 hour') >= 15 then
    raise exception 'RATE_LIMIT';
  end if;
  insert into bet_players (device_hash, pseudo, ip_hash, bets_ok) values (dev, ps, iph, true)
  on conflict (device_hash) do update set pseudo = excluded.pseudo, last_seen = now(), bets_ok = true;
  return jsonb_build_object('pseudo', ps);
end;
$$;

-- pronostiquer (ou changer d'avis) tant que le pari est ouvert ; une fois bloqué, c'est définitif
create or replace function public.bets_pick(p_device text, p_bet uuid, p_choice int)
returns boolean language plpgsql security definer set search_path = public as $$
declare b bets; dev text;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or p_choice is null then raise exception 'INVALID'; end if;
  dev := public.bets_player_key(p_device);
  if not exists (select 1 from bet_players where device_hash = dev and bets_ok) then raise exception 'BET_JOIN'; end if;
  select * into b from bets where id = p_bet;
  if b.id is null or b.cancelled then raise exception 'NOT_FOUND'; end if;
  if now() < b.opens_at then raise exception 'NOT_STARTED'; end if;
  if (b.closes_at is not null and now() >= b.closes_at) or b.answers is not null then raise exception 'CLOSED'; end if;
  if p_choice < 0 or p_choice >= jsonb_array_length(b.options) then raise exception 'INVALID'; end if;
  insert into bet_picks (bet_id, device_hash, choice) values (b.id, dev, p_choice)
  on conflict (bet_id, device_hash) do update set choice = excluded.choice, created_at = now();
  update bet_players set last_seen = now() where device_hash = dev;
  return true;
end;
$$;

-- quitter le jeu : pseudo et paris effacés (RGPD)
create or replace function public.bets_leave(p_device text)
returns boolean language sql security definer set search_path = public as $$
  delete from bet_players where p_device ~ '^[0-9a-f]{32,128}$' and device_hash = public.bets_player_key(p_device) returning true;
$$;

-- points de chaque pronostic tranché :
--   base   = points du pari si bonne réponse
--   rare   = bonus d'audace : +50 % si 25 % des joueurs ou moins ont trouvé (4 joueurs minimum)
--   streak = bonus de série : +5 à chaque 3ᵉ bonne réponse d'affilée (3, 6, 9…)
--   early  = bonus d'anticipation (rôles) : +5 par épisode commencé entre ton pronostic et la révélation (10 max)
drop function if exists public.bets_scores(text);
create or replace function public.bets_scores(p_league text)
returns table (device_hash text, bet_id uuid, round text, ok boolean, base int, rare int, streak int, early int)
language sql stable security definer set search_path = public as $$
  with ep as (
    select b.round, min(b.opens_at) as t from bets b
     where b.league = p_league and not b.cancelled and b.round not in ('', 'Saison', 'Season') group by b.round),
  r as (
    select b.id, b.round, b.cat, b.closes_at, b.points, b.answers, coalesce(b.revealed_at, b.closes_at, now()) as rev,
           (select count(*) from bet_picks x where x.bet_id = b.id) as total,
           (select count(*) from bet_picks x where x.bet_id = b.id and b.answers @> to_jsonb(x.choice)) as nright
      from bets b where b.league = p_league and not b.cancelled and b.answers is not null),
  p as (
    select pk.device_hash, pk.created_at as picked, r.id, r.round, r.cat, r.rev, r.closes_at, r.points, r.total, r.nright, (r.answers @> to_jsonb(pk.choice)) as ok,
           row_number() over (partition by pk.device_hash order by r.closes_at nulls last, r.id) as rn
      from bet_picks pk join r on r.id = pk.bet_id),
  g as (select p.*, rn - row_number() over (partition by p.device_hash, p.ok order by p.closes_at nulls last, p.id) as grp from p),
  k as (select g.*, row_number() over (partition by g.device_hash, g.ok, g.grp order by g.closes_at nulls last, g.id) as k from g)
  select k.device_hash, k.id, k.round, k.ok,
         case when k.ok then k.points else 0 end,
         case when k.ok and k.total >= 4 and k.nright * 4 <= k.total then ceil(k.points / 2.0)::int else 0 end,
         case when k.ok and k.k % 3 = 0 then 5 else 0 end,
         case when k.ok and k.cat = 'role' then 5 * least(10, (select count(*) from ep where ep.t > k.picked and ep.t <= k.rev))::int else 0 end
    from k;
$$;
revoke all on function public.bets_scores(text) from public, anon, authenticated;

-- 🤝 coup de pouce aux nouveaux : la moitié des points gagnés en moyenne sur chaque question fermée avant leur premier pronostic.
-- Classement général de la ligue seulement (ni par épisode, ni dans le classement de l'année). Coupé ligue par ligue : settings bets → welcomeOff.
create or replace function public.bets_welcome(p_league text)
returns table (device_hash text, points bigint)
language sql stable security definer set search_path = public as $$
  with arr as (
    select pk.device_hash, min(pk.created_at) as t0 from bet_picks pk join bets b on b.id = pk.bet_id
     where b.league = p_league and not b.cancelled group by pk.device_hash),
  av as (select s.bet_id, avg(s.base + s.rare + s.streak + s.early) as pts from public.bets_scores(p_league) s group by s.bet_id)
  select arr.device_hash, round(sum(av.pts) / 2)::bigint
    from arr join bets b on b.league = p_league and not b.cancelled and b.answers is not null and coalesce(b.closes_at, b.revealed_at) < arr.t0
    join av on av.bet_id = b.id
   where not coalesce((select data->'welcomeOff' ? p_league from settings where key = 'bets'), false)
   group by arr.device_hash having round(sum(av.pts) / 2) > 0;
$$;
revoke all on function public.bets_welcome(text) from public, anon, authenticated;

-- classement d'une ligue (toute la saison, ou un seul épisode)
drop function if exists public.bets_board(text);
drop function if exists public.bets_board(text, text);
create or replace function public.bets_board(p_league text, p_round text default null)
returns table (device_hash text, pseudo text, points bigint, good bigint, played bigint, bonus bigint, welcome bigint, rank bigint)
language sql stable security definer set search_path = public as $$
  with sc as (
    select s.device_hash, sum(s.base + s.rare + s.streak + s.early) as points, count(*) filter (where s.ok) as good, count(*) as played, sum(s.rare + s.streak + s.early) as bonus
      from public.bets_scores(p_league) s where p_round is null or s.round = p_round
     group by s.device_hash),
  w as (select x.device_hash, x.points from public.bets_welcome(p_league) x where p_round is null),
  t as (
    select coalesce(sc.device_hash, w.device_hash) as device_hash, coalesce(sc.points, 0) + coalesce(w.points, 0) as points, coalesce(sc.good, 0) as good,
           coalesce(sc.played, 0) as played, coalesce(sc.bonus, 0) as bonus, coalesce(w.points, 0) as welcome
      from sc full join w on w.device_hash = sc.device_hash)
  select t.device_hash, pl.pseudo, t.points::bigint, t.good, t.played, t.bonus::bigint, t.welcome,
         rank() over (order by t.points desc, t.good desc) as rank
    from t join bet_players pl on pl.device_hash = t.device_hash
   order by t.points desc, t.good desc, pl.pseudo;
$$;
revoke all on function public.bets_board(text, text) from public, anon, authenticated;

-- tout ce qu'affiche la page : mes infos, les paris, mes gains, le classement général et par épisode
drop function if exists public.bets_public(text, text);
create or replace function public.bets_public(p_device text, p_league text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text := case when p_device ~ '^[0-9a-f]{32,128}$' then public.bets_player_key(p_device) end;
        me jsonb; list jsonb; board jsonb; rounds jsonb; cfg text; my jsonb;
begin
  if p_league !~ '^[a-z0-9]{2,12}$' then raise exception 'INVALID'; end if;
  select code into cfg from bet_config where id;
  -- partie privée : rien n'est visible avant d'avoir rejoint avec le code
  if coalesce(cfg, '') <> '' and not exists (select 1 from bet_players where device_hash = dev and bets_ok) then
    return jsonb_build_object('private', true, 'me', null, 'bets', '[]'::jsonb, 'board', '[]'::jsonb, 'rounds', '{}'::jsonb, 'now', now());
  end if;
  select jsonb_build_object('pseudo', pl.pseudo, 'points', coalesce(bd.points, 0), 'good', coalesce(bd.good, 0), 'played', coalesce(bd.played, 0), 'bonus', coalesce(bd.bonus, 0), 'welcome', coalesce(bd.welcome, 0), 'rank', bd.rank)
    into me from bet_players pl left join public.bets_board(p_league) bd on bd.device_hash = pl.device_hash where pl.device_hash = dev;
  select coalesce(jsonb_object_agg(s.bet_id, jsonb_build_object('base', s.base, 'rare', s.rare, 'streak', s.streak, 'early', s.early)), '{}'::jsonb)
    into my from public.bets_scores(p_league) s where s.device_hash = dev;
  select coalesce(jsonb_agg(jsonb_build_object(
      'id', b.id, 'round', b.round, 'cat', b.cat, 'topic', b.topic, 'title', b.title, 'detail', b.detail, 'points', b.points, 'bonus', b.bonus,
      'opens_at', b.opens_at, 'closes_at', b.closes_at, 'sort', b.sort,
      'status', case when b.cancelled then 'cancelled' when b.answers is not null then 'resolved' when now() < b.opens_at then 'upcoming'
                     when b.closes_at is not null and now() >= b.closes_at then 'closed' else 'open' end,
      'options', case when now() < b.opens_at then null else b.options end,
      'answers', b.answers,
      'mine', (select choice from bet_picks where bet_id = b.id and device_hash = dev),
      'gain', my -> b.id::text,
      'total', (select count(*) from bet_picks where bet_id = b.id),
      -- répartition des pronostics : seulement une fois les paris bloqués (pas d'effet « mouton »)
      'counts', case when (b.closes_at is not null and now() >= b.closes_at) or b.answers is not null then
         (select coalesce(jsonb_object_agg(choice, n), '{}'::jsonb) from (select choice, count(*) n from bet_picks where bet_id = b.id group by choice) c) end
    ) order by coalesce(b.closes_at, 'infinity'::timestamptz) desc), '[]'::jsonb)
    into list from bets b where b.league = p_league and coalesce(b.closes_at, now()) > now() - interval '300 days';
  select coalesce(jsonb_agg(jsonb_build_object('pseudo', pseudo, 'points', points, 'good', good, 'played', played, 'bonus', bonus, 'welcome', welcome, 'rank', rank, 'me', device_hash = dev) order by rank, pseudo), '[]'::jsonb)
    into board from (select * from public.bets_board(p_league) limit 100) t;
  -- classement de chaque épisode (top 30)
  select coalesce(jsonb_object_agg(rd, lst), '{}'::jsonb) into rounds from (
    select r.rd, (select jsonb_agg(jsonb_build_object('pseudo', x.pseudo, 'points', x.points, 'good', x.good, 'played', x.played, 'bonus', x.bonus, 'rank', x.rank, 'me', x.device_hash = dev) order by x.rank, x.pseudo)
                    from (select * from public.bets_board(p_league, r.rd) limit 30) x) as lst
      from (select distinct b.round as rd from bets b where b.league = p_league and b.answers is not null and not b.cancelled and b.round <> '') r) z
   where lst is not null;
  return jsonb_build_object('private', false, 'me', me, 'bets', list, 'board', board, 'rounds', rounds, 'now', now());
end;
$$;

-- ☕ entracte (écran TV et cinéma) : classement, points gagnés ce soir (10 dernières heures) et places gagnées
create or replace function public.bets_tonight(p_league text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare out jsonb; n int;
begin
  if p_league !~ '^[a-z0-9]{2,12}$' then raise exception 'INVALID'; end if;
  if exists (select 1 from bet_config where id and coalesce(code, '') <> '') then return jsonb_build_object('private', true, 'revealed', 0, 'board', '[]'::jsonb); end if;
  select count(*) into n from bets where league = p_league and not cancelled and answers is not null and revealed_at > now() - interval '10 hours';
  with g as (
    select s.device_hash, sum(s.base + s.rare + s.streak + s.early) as gain from public.bets_scores(p_league) s join bets b on b.id = s.bet_id
     where b.revealed_at > now() - interval '10 hours' group by s.device_hash),
  r as (
    select bd.pseudo, bd.points, bd.rank, coalesce(g.gain, 0) as gain, rank() over (order by bd.points - coalesce(g.gain, 0) desc) as before,
           rank() over (order by bd.points desc) as after
      from public.bets_board(p_league) bd left join g on g.device_hash = bd.device_hash)
  select coalesce(jsonb_agg(jsonb_build_object('pseudo', pseudo, 'points', points, 'rank', rank, 'gain', gain, 'up', before - after) order by rank, pseudo), '[]'::jsonb)
    into out from (select * from r order by rank, pseudo limit 100) x;
  return jsonb_build_object('private', false, 'revealed', n, 'board', out);
end $$;
revoke all on function public.bets_tonight(text) from public;
grant execute on function public.bets_tonight(text) to anon, authenticated;

-- 🏅 trophées de fin de saison : visibles de tous quand l'organisateur les dévoile (settings bets → trophies), avant : lui seul
create or replace function public.bets_trophies(p_league text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare shown boolean; res jsonb;
begin
  if p_league !~ '^[a-z0-9]{2,12}$' then raise exception 'INVALID'; end if;
  shown := coalesce((select data->'trophies' ? p_league from settings where key = 'bets'), false);
  if public.is_game_master() is not true and (not shown or exists (select 1 from bet_config where id and coalesce(code, '') <> '')) then
    return jsonb_build_object('shown', false, 'list', '[]'::jsonb);
  end if;
  with s as (
    select x.*, pl.pseudo, b.title, b.options, b.closes_at, x.base + x.rare + x.streak + x.early as pts,
           (select pk.choice from bet_picks pk where pk.bet_id = x.bet_id and pk.device_hash = x.device_hash) as choice,
           count(*) over (partition by x.bet_id) as total, count(*) filter (where x.ok) over (partition by x.bet_id) as nright
      from public.bets_scores(p_league) x join bets b on b.id = x.bet_id join bet_players pl on pl.device_hash = x.device_hash),
  p as (select pseudo, count(*) as played, count(*) filter (where ok) as good, sum(early) as early from s group by pseudo),
  -- meilleur flair : le plus haut taux de réussite, avec au moins la moitié des questions du plus assidu
  flair as (select pseudo, played, good from p where good > 0 and played >= greatest(3, (select max(played) from p) / 2.0) order by good::numeric / played desc, good desc, pseudo limit 1),
  -- plus gros pari : bonne réponse trouvée par le moins de monde
  big as (select * from s where ok and total >= 3 order by nright::numeric / total, pts desc, closes_at, pseudo limit 1),
  -- pire intuition : raté là où presque tout le monde avait trouvé
  worst as (select * from s where not ok and total >= 3 and nright > 0 order by nright::numeric / total desc, total desc, closes_at, pseudo limit 1),
  early as (select pseudo, early from p where early > 0 order by early desc, pseudo limit 1),
  r as (select s.*, row_number() over (partition by device_hash order by closes_at nulls last, bet_id) - row_number() over (partition by device_hash, ok order by closes_at nulls last, bet_id) as grp from s),
  run as (select pseudo, count(*) as n from r where ok group by pseudo, grp having count(*) >= 2 order by count(*) desc, pseudo limit 1),
  l as (
    select 1 as o, jsonb_build_object('k', 'flair', 'pseudo', pseudo, 'good', good, 'played', played) as j from flair
    union all select 2, jsonb_build_object('k', 'big', 'pseudo', pseudo, 'title', title, 'choice', options->>choice, 'right', nright, 'total', total) from big
    union all select 3, jsonb_build_object('k', 'worst', 'pseudo', pseudo, 'title', title, 'choice', options->>choice, 'right', nright, 'total', total) from worst
    union all select 4, jsonb_build_object('k', 'early', 'pseudo', pseudo, 'n', early) from early
    union all select 5, jsonb_build_object('k', 'streak', 'pseudo', pseudo, 'n', n) from run)
  select coalesce(jsonb_agg(j order by o), '[]'::jsonb) into res from l;
  return jsonb_build_object('shown', shown, 'list', res);
end $$;
revoke all on function public.bets_trophies(text) from public;
grant execute on function public.bets_trophies(text) to anon, authenticated;

-- ligue de pronos qui correspond à une séance de cinéma (« Loups garous » → lg, sinon le nom d'une ligue ajoutée dans Organiser)
create or replace function public.bets_league_for(p_title text)
returns text language sql stable security definer set search_path = public as $$
  select case when p_title ~* 'loups?[ -]*garous?' then 'lg' else (
    select x->>'id' from settings, jsonb_array_elements(case when jsonb_typeof(data->'leagues') = 'array' then data->'leagues' else '[]'::jsonb end) x
     where key = 'bets' and length(x->>'name') >= 3 and strpos(lower(p_title), lower(x->>'name')) > 0 limit 1) end;
$$;
revoke all on function public.bets_league_for(text) from public, anon, authenticated;

do $$
declare f text;
begin
  foreach f in array array['bets_join(text, text, text)', 'bets_pick(text, uuid, int)', 'bets_leave(text)', 'bets_public(text, text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- organisateur : nombre de paris par pari (même avant la clôture)
-- ordre d'affichage des pronos : la liste d'identifiants dans l'ordre voulu (vide = ordre automatique)
create or replace function public.bets_reorder(p_league text, p_ids uuid[])
returns int language plpgsql security definer set search_path = public as $$
declare n int;
begin
  if not public.is_game_master() then raise exception 'AUTH'; end if;
  if coalesce(array_length(p_ids, 1), 0) > 300 then raise exception 'INVALID'; end if;
  update bets set sort = null where league = p_league;
  update bets b set sort = x.i from unnest(p_ids) with ordinality as x(id, i) where b.id = x.id and b.league = p_league;
  get diagnostics n = row_count;
  return n;
end $$;
revoke all on function public.bets_reorder(text, uuid[]) from public;
grant execute on function public.bets_reorder(text, uuid[]) to authenticated;
-- remise à zéro d'une ligue : on garde les questions, on efface les pronostics des joueurs
-- et les bonnes réponses, et les pronos bloqués sont rouverts (fermeture à la main)
create or replace function public.bets_reset(p_league text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare n_picks int; n_bets int;
begin
  if not public.is_game_master() then raise exception 'AUTH'; end if;
  delete from bet_picks where bet_id in (select id from bets where league = p_league);
  get diagnostics n_picks = row_count;
  update bets set answers = null, cancelled = false,
         closes_at = case when closes_at is not null and closes_at <= now() then null else closes_at end
   where league = p_league;
  get diagnostics n_bets = row_count;
  return jsonb_build_object('bets', n_bets, 'picks', n_picks);
end $$;
revoke all on function public.bets_reset(text) from public;
grant execute on function public.bets_reset(text) to authenticated;

create or replace function public.bets_admin_counts()
returns jsonb language plpgsql security definer set search_path = public as $$
begin
  if not public.is_game_master() then raise exception 'AUTH'; end if;
  return (select coalesce(jsonb_object_agg(bet_id, c), '{}'::jsonb) from (
    select bet_id, jsonb_build_object('total', sum(n), 'by', jsonb_object_agg(choice, n)) c
      from (select bet_id, choice, count(*) n from bet_picks group by bet_id, choice) x group by bet_id) y);
end;
$$;
revoke all on function public.bets_admin_counts() from public;
grant execute on function public.bets_admin_counts() to authenticated;

-- RGPD : effacement par le résident + durées de conservation
-- =============================================================
-- Le résident efface lui-même sa réponse, depuis l'appareil qui l'a envoyée.
create or replace function public.delete_my_response(p_event_id text, p_device text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  delete from responses where event_id = p_event_id and device_hash = public.leone_hash(p_device);
  return found;
end;
$$;

-- Effacement des données arrivées au bout de leur durée de conservation
-- (lancé automatiquement, une fois par jour, quand un organisateur ouvre le tableau de bord) :
--   réponses aux événements : 6 mois après l'événement ; idées : 12 mois ;
--   votes de sondage : 12 mois après la fin du sondage ; annonces : 30 jours après expiration ;
--   signalements : formulaire supprimé (renvoi vers le support Colonies) → effacés ;
--   Secret Santa : inscriptions et résultats effacés 60 jours après le tirage.
-- Renvoie aussi les photos à supprimer du stockage (le site les efface ensuite).
create or replace function public.admin_purge()
returns jsonb language plpgsql security definer set search_path = public as $$
declare n_resp int; n_prop int; n_votes int; n_ads int; n_rep int; n_santa int := 0; p jsonb; paths jsonb := '[]'::jsonb;
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  delete from responses r using events e
   where r.event_id = e.id
     and (coalesce(nullif(e.data->>'end', ''), e.data->>'start')::timestamp at time zone 'Europe/Paris') < now() - interval '6 months';
  get diagnostics n_resp = row_count;
  delete from proposals where created_at < now() - interval '12 months';
  get diagnostics n_prop = row_count;
  delete from poll_votes v using polls pl
   where v.poll_id = pl.id and coalesce(pl.ends_at, pl.created_at) < now() - interval '12 months';
  get diagnostics n_votes = row_count;
  with d as (delete from classifieds where expires_at < now() - interval '30 days' returning photo_path)
  select count(*), coalesce(jsonb_agg(photo_path) filter (where photo_path is not null), '[]'::jsonb) into n_ads, p from d;
  paths := paths || p;
  with d as (delete from reports returning photo_path)
  select count(*), coalesce(jsonb_agg(photo_path) filter (where photo_path is not null), '[]'::jsonb) into n_rep, p from d;
  paths := paths || p;
  delete from ww_games where created_at < now() - interval '2 days';
  delete from cinema_commands where created_at < now() - interval '1 day';
  -- « Je viens » : après 30 jours on efface le prénom et la buvette, on garde seulement « cet appareil a vu ce film »
  -- (pour « Mes films », la carte ciné et les stats), puis tout est effacé après 18 mois
  update cinema_bookings b set name = '·', snack = '', ip_hash = null from cinema_sessions s
   where b.session_id = s.id and s.starts_at < now() - interval '30 days' and b.name <> '·';
  delete from cinema_bookings b using cinema_sessions s where b.session_id = s.id and s.starts_at < now() - interval '18 months';
  delete from cinema_suggestions where created_at < now() - interval '12 months';
  delete from cinema_room_requests where ends_at < now() - interval '60 days';
  delete from bets where coalesce(closes_at, created_at) < now() - interval '12 months';
  delete from bet_players where last_seen < now() - interval '12 months';
  if to_regclass('public.visits') is not null then execute 'delete from public.visits where day < current_date - 400'; end if;
  if (select drawn_at from santa_state) < now() - interval '60 days' then
    update santa_participants set target_id = null where target_id is not null;
    delete from santa_participants where true;
    get diagnostics n_santa = row_count;
    update santa_state set status = 'open', drawn_at = null where id;
  end if;
  return jsonb_build_object('responses', n_resp, 'proposals', n_prop, 'pollVotes', n_votes, 'ads', n_ads, 'reports', n_rep, 'santa', n_santa, 'paths', paths);
end;
$$;
revoke all on function public.admin_purge() from public;
grant execute on function public.admin_purge() to authenticated;

-- ---------- Droits des fonctions publiques ----------
do $$
declare f text;
begin
  foreach f in array array[
    'public_photos(text)', 'submit_photo(text, text, text, text)',
    'public_classifieds(text)', 'post_classified(text, text, text, text, text, text, text, timestamptz, text)', 'remove_classified(uuid, text)',
    'classified_lend(uuid, text, text)', 'classified_join(uuid, text)',
    'public_polls(text)', 'vote_poll(uuid, text, text)',
    'push_subscribe(text, text, text, text, text)', 'push_unsubscribe(text)',
    'delete_my_response(text, text)'
  ] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- Signalements : formulaire retiré (les résidents sont renvoyés vers le support Colonies)
revoke all on function public.submit_report(text, text, text, text, text, text) from public, anon, authenticated;
revoke all on function public.public_reports() from public, anon, authenticated;

-- -------------------------------------------------------------
-- Exemple : match de l'Équipe de France, jeudi 12 novembre 2026
-- -------------------------------------------------------------
insert into public.events (id, data) values (
  'match-france',
  $json${
    "title": "Match de l'Équipe de France",
    "title_en": "France national team match",
    "emoji": "⚽",
    "category": "Match",
    "category_en": "Match",
    "theme": "tricolore",
    "start": "2026-11-12T20:15",
    "end": "2026-11-12T23:00",
    "location": "Salle commune · RDC",
    "location_en": "Common room · ground floor",
    "description": "On regarde les Bleus tous ensemble sur grand écran. Rendez-vous 30 min avant le coup d'envoi (20h45).\n\nChacun ramène un petit quelque chose de la liste.",
    "description_en": "We're watching Les Bleus together on the big screen. Meet 30 min before kick-off (8:45 pm).\n\nEveryone brings a little something from the list.",
    "capacity": 40,
    "allowGuests": true,
    "items": [
      {"id": "chips", "emoji": "🥨", "label": "Chips & biscuits apéro (paquet)", "label_en": "Chips & snacks (bag)", "needed": 6},
      {"id": "pizza", "emoji": "🍕", "label": "Pizzas", "label_en": "Pizzas", "needed": 5},
      {"id": "softs", "emoji": "🥤", "label": "Softs (bouteille 1,5 L)", "label_en": "Soft drinks (1.5 L bottle)", "needed": 6},
      {"id": "bieres", "emoji": "🍺", "label": "Bières (pack)", "label_en": "Beer (pack)", "needed": 4},
      {"id": "dessert", "emoji": "🍰", "label": "Dessert / gâteau", "label_en": "Dessert / cake", "needed": 2},
      {"id": "gobelets", "emoji": "🥤", "label": "Gobelets, assiettes & serviettes", "label_en": "Cups, plates & napkins", "needed": 2},
      {"id": "chaises", "emoji": "🪑", "label": "Chaise pliante", "label_en": "Folding chair", "needed": 8},
      {"id": "enceinte", "emoji": "🔊", "label": "Enceinte Bluetooth", "label_en": "Bluetooth speaker", "needed": 1},
      {"id": "multiprise", "emoji": "🔌", "label": "Multiprise / rallonge", "label_en": "Power strip / extension cord", "needed": 2},
      {"id": "deco", "emoji": "🇫🇷", "label": "Drapeaux & maquillage tricolore", "label_en": "Flags & tricolour face paint", "needed": 3}
    ],
    "questions": [
      {"id": "prono", "label": "Ton pronostic (score final) ?", "label_en": "Your prediction (final score)?", "type": "text", "options": [], "options_en": []}
    ],
    "createdAt": "2026-11-07T12:00:00Z"
  }$json$::jsonb
) on conflict (id) do nothing;

-- Deuxième article : la laverie WASHiN (créé une seule fois, modifiable ensuite dans Organiser)
insert into public.guide_articles (id, emoji, title, title_en, body, body_en, photos, sort)
values ('3c7d2b9e-41a8-4f0e-8b6a-7a2e5d1c9b02', '🧺', 'Laverie : utiliser WASHiN', 'Laundry: using WASHiN',
  $w$Les machines de la laverie se paient avec l'application **WASHiN**. L'ordre des étapes compte : suis-les dans cet ordre.

## Les étapes
1. Connecte-toi à l'application **WASHiN**.
2. Sélectionne la résidence **Colonies Saint Ouen Village Olympique**.
3. Choisis ta machine : **lave-linge 2, 4 ou 6**, ou **sèche-linge 1, 3 ou 5**.
4. Mets ton linge dans le tambour, **sans refermer la porte**.
5. Si tu as un code de remise, saisis-le **avant** de procéder au paiement dans l'application.
6. Sélectionne le programme **sur la machine**.
7. Si tout a fonctionné, l'écran affiche **« payé »** (et non « payez »).
8. Ferme le tambour, puis appuie sur **Start**.
9. **En dernière étape seulement**, une fois la machine lancée, appuie sur **« C'est parti »** dans l'application.

> **N'appuie pas sur « C'est parti » avant que la machine ait démarré.**

## Les numéros des machines
- **Lave-linge** : 2, 4, 6
- **Sèche-linge** : 1, 3, 5$w$,
  $w$The laundry machines are paid for with the **WASHiN** app. The order of the steps matters: follow them in this order.

## Steps
1. Log in to the **WASHiN** app.
2. Select the residence **Colonies Saint Ouen Village Olympique**.
3. Choose your machine: **washing machine 2, 4 or 6**, or **dryer 1, 3 or 5**.
4. Put your laundry in the drum **without closing the door yet**.
5. If you have a discount code, enter it **before** proceeding with the payment in the app.
6. Select the programme **on the machine**.
7. If everything worked, the screen shows **"paid"** (not "please pay").
8. Close the drum, then press **Start**.
9. **Only as the last step**, once the machine has started, press **"Got it"** in the app.

> **Don't press "Got it" before the machine has started.**

## Machine numbers
- **Washing machines**: 2, 4, 6
- **Dryers**: 1, 3, 5$w$,
  '[]'::jsonb, 2)
 on conflict (id) do nothing;

-- Troisième article : le projecteur de la salle ciné avec l'appli JMGO (créé une seule fois, modifiable ensuite dans Organiser)
insert into public.guide_articles (id, emoji, title, title_en, body, body_en, photos, sort)
values ('5b8e1f3a-7c2d-4e9b-a1f6-2d4c8e0b7a03', '📽️', 'Salle ciné : le projecteur avec ton téléphone', 'Cinema room: the projector with your phone',
  $p$Le projecteur de la salle ciné n'a **pas de télécommande** : on le pilote avec **son téléphone**, grâce à l'application **JMGO**.

## 1. Faire descendre la toile
Appuie sur le bouton **Descendre** pour faire descendre la toile de projection. Attends qu'elle soit complètement déroulée avant de lancer le film. À la fin, le bouton **Monter** la remonte.

## 2. Installer l'application (une seule fois)
1. Télécharge l'application **JMGO** sur le Play Store (Android) ou l'App Store (iPhone).
2. Ouvre-la et accepte les autorisations demandées : **Bluetooth**, **appareils à proximité** et **position** (Android les demande pour trouver le projecteur).
3. Active le **Bluetooth** et le **Wi-Fi** de ton téléphone.

## 3. Connecter ton téléphone au projecteur
1. Dans l'application, choisis **ajouter un appareil** et sélectionne le projecteur JMGO de la salle quand il apparaît.
2. Si le projecteur est en veille, l'application peut **l'allumer** par Bluetooth.
3. Pour la télécommande complète (flèches, OK, volume), ton téléphone doit être sur le **même réseau Wi-Fi** que le projecteur.

## 4. Utiliser ton téléphone comme télécommande
- **Flèches** et **OK** : se déplacer dans les menus et valider.
- **Retour** et **Accueil** : revenir en arrière ou à l'écran principal.
- **Volume +/-** : régler le son.
- **Clavier** : taper un titre ou un mot de passe plus vite qu'avec les flèches.
- **Marche/arrêt** : allumer ou mettre en veille.

> Les noms des menus peuvent changer un peu selon la version de l'application.

## 5. À la fin de la séance
1. Mets le projecteur **en veille** depuis l'application.
2. Appuie sur le bouton **Monter** pour remonter la toile.
3. Remets la salle en ordre et remporte tes déchets. Merci !

## Bon à savoir
- Pour les séances du programme, la **régie** du site allume le projecteur et lance l'avant-séance et le film toute seule : tu n'as en général rien à toucher.
- Tu veux voir un film ? Programme-le toi-même dans **Cinéma → 📅 Planifier un film**.$p$,
  $p$The cinema room projector has **no remote control**: you control it with **your phone**, using the **JMGO** app.

## 1. Lower the screen
Press the **Down** button to lower the projection screen. Wait until it is fully unrolled before starting the film. At the end, the **Up** button raises it again.

## 2. Install the app (once)
1. Download the **JMGO** app from the Play Store (Android) or the App Store (iPhone).
2. Open it and accept the permissions it asks for: **Bluetooth**, **nearby devices** and **location** (Android needs them to find the projector).
3. Turn on your phone's **Bluetooth** and **Wi-Fi**.

## 3. Connect your phone to the projector
1. In the app, choose **add a device** and select the room's JMGO projector when it appears.
2. If the projector is on standby, the app can **turn it on** over Bluetooth.
3. For the full remote (arrows, OK, volume), your phone must be on the **same Wi-Fi network** as the projector.

## 4. Use your phone as a remote
- **Arrows** and **OK**: move through menus and confirm.
- **Back** and **Home**: go back or return to the main screen.
- **Volume +/-**: adjust the sound.
- **Keyboard**: type a title or a password faster than with the arrows.
- **Power**: turn on or put on standby.

> Menu names may differ slightly depending on the app version.

## 5. At the end of the screening
1. Put the projector **on standby** from the app.
2. Press the **Up** button to raise the screen.
3. Tidy the room and take your rubbish with you. Thank you!

## Good to know
- For screenings on the programme, the site's **control room** turns the projector on and starts the pre-show and the film by itself: usually you don't need to touch anything.
- Want to watch a film? Schedule it yourself in **Cinema → 📅 Schedule a film**.$p$,
  '[]'::jsonb, 3)
 on conflict (id) do nothing;

-- -------------------------------------------------------------
-- Équipe : le propriétaire crée lui-même des comptes délégués (identifiant + mot de passe)
-- depuis Organiser → 👥 Équipe. Les comptes déjà présents dans admins = propriétaires.
-- -------------------------------------------------------------
alter table public.admins add column if not exists delegated boolean not null default false;
alter table public.admins add column if not exists created_at timestamptz not null default now();
alter table public.game_masters add column if not exists created_at timestamptz not null default now();
create extension if not exists pgcrypto with schema extensions;

create or replace function public.is_owner() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid() and not delegated);
$$;
grant execute on function public.is_owner() to anon, authenticated;

-- identifiant sans « @ » → identifiant@leone.local
create or replace function public.team_login_email(p_login text) returns text
language sql immutable as $$
  select case when position('@' in lower(trim(p_login))) > 0 then lower(trim(p_login)) else lower(trim(p_login)) || '@leone.local' end;
$$;

create or replace function public.team_list()
returns table (user_id uuid, login text, role text, owner boolean, created_at timestamptz, last_sign_in_at timestamptz)
language plpgsql stable security definer set search_path = public, auth as $$
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  return query
    select u.id, regexp_replace(u.email::text, '@leone\.local$', ''), r.role, r.owner, r.created_at, u.last_sign_in_at
    from (select a.user_id uid, 'admin'::text role, not a.delegated owner, a.created_at from public.admins a
          union all
          select g.user_id, 'games', false, g.created_at from public.game_masters g
          where not exists (select 1 from public.admins a2 where a2.user_id = g.user_id)) r
    join auth.users u on u.id = r.uid
    order by r.owner desc, r.created_at;
end $$;

create or replace function public.team_create(p_login text, p_password text, p_role text)
returns uuid language plpgsql volatile security definer set search_path = public, auth, extensions as $$
declare v_email text := public.team_login_email(p_login); v_id uuid := gen_random_uuid();
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  if p_role not in ('admin', 'games') then raise exception 'INVALID'; end if;
  if v_email !~ '^[a-z0-9._%+-]{3,40}@[a-z0-9.-]+\.[a-z]{2,}$' then raise exception 'TEAM_LOGIN'; end if;
  if length(coalesce(p_password, '')) < 8 or length(p_password) > 72 then raise exception 'TEAM_PASSWORD'; end if;
  if exists (select 1 from auth.users where lower(email) = v_email) then raise exception 'TEAM_TAKEN'; end if;
  insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
                          raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
                          confirmation_token, recovery_token, email_change_token_new, email_change)
  values ('00000000-0000-0000-0000-000000000000', v_id, 'authenticated', 'authenticated', v_email,
          extensions.crypt(p_password, extensions.gen_salt('bf')), now(),
          '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', '');
  insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
  values (gen_random_uuid(), v_id, jsonb_build_object('sub', v_id::text, 'email', v_email, 'email_verified', true),
          'email', v_id::text, now(), now(), now());
  if p_role = 'admin' then insert into public.admins (user_id, delegated) values (v_id, true);
  else insert into public.game_masters (user_id) values (v_id); end if;
  return v_id;
end $$;

-- seuls les comptes délégués (jamais un propriétaire) peuvent être modifiés ou supprimés
create or replace function public.team_is_delegate(p_user uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select not exists (select 1 from public.admins where user_id = p_user and not delegated)
     and (exists (select 1 from public.admins where user_id = p_user)
          or exists (select 1 from public.game_masters where user_id = p_user));
$$;
revoke execute on function public.team_is_delegate(uuid) from public, anon;

create or replace function public.team_set_password(p_user uuid, p_password text)
returns void language plpgsql volatile security definer set search_path = public, auth, extensions as $$
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  if not public.team_is_delegate(p_user) then raise exception 'NOT_FOUND'; end if;
  if length(coalesce(p_password, '')) < 8 or length(p_password) > 72 then raise exception 'TEAM_PASSWORD'; end if;
  update auth.users set encrypted_password = extensions.crypt(p_password, extensions.gen_salt('bf')), updated_at = now() where id = p_user;
end $$;

create or replace function public.team_set_role(p_user uuid, p_role text)
returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  if not public.team_is_delegate(p_user) or p_role not in ('admin', 'games') then raise exception 'INVALID'; end if;
  delete from public.admins where user_id = p_user and delegated;
  delete from public.game_masters where user_id = p_user;
  if p_role = 'admin' then insert into public.admins (user_id, delegated) values (p_user, true);
  else insert into public.game_masters (user_id) values (p_user); end if;
end $$;

create or replace function public.team_remove(p_user uuid)
returns void language plpgsql volatile security definer set search_path = public, auth as $$
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  if not public.team_is_delegate(p_user) then raise exception 'NOT_FOUND'; end if;
  delete from auth.users where id = p_user; -- supprime aussi ses droits (on delete cascade)
end $$;

revoke execute on function public.team_list() from public, anon;
revoke execute on function public.team_create(text, text, text) from public, anon;
revoke execute on function public.team_set_password(uuid, text) from public, anon;
revoke execute on function public.team_set_role(uuid, text) from public, anon;
revoke execute on function public.team_remove(uuid) from public, anon;
grant execute on function public.team_list() to authenticated;
grant execute on function public.team_create(text, text, text) to authenticated;
grant execute on function public.team_set_password(uuid, text) to authenticated;
grant execute on function public.team_set_role(uuid, text) to authenticated;
grant execute on function public.team_remove(uuid) to authenticated;

-- =====================================================================
-- JEUX : profil commun, quiz du vendredi en direct, tournois, classement de l'année
-- Le profil (pseudo + avatar) est celui des Paris & pronos (table bet_players).
-- =====================================================================

-- créer / modifier son profil de joueur sans passer par les paris
create or replace function public.player_set(p_device text, p_pseudo text, p_avatar text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; ps text := regexp_replace(trim(coalesce(p_pseudo, '')), '\s+', ' ', 'g'); iph text := public.leone_client_ip_hash(); cfg text;
        av text := left(coalesce(p_avatar, ''), 8);
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or length(ps) not between 2 and 20 or ps ~ '[<>"]' or av ~ '[<>"a-zA-Z0-9]' then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  if exists (select 1 from bet_players where lower(pseudo) = lower(ps) and device_hash <> dev) then raise exception 'BET_PSEUDO'; end if;
  if not exists (select 1 from bet_players where device_hash = dev)
     and iph is not null and (select count(*) from bet_players where ip_hash = iph and created_at > now() - interval '1 hour') >= 15 then
    raise exception 'RATE_LIMIT';
  end if;
  select code into cfg from bet_config where id;
  insert into bet_players (device_hash, pseudo, ip_hash, avatar, bets_ok) values (dev, ps, iph, av, coalesce(cfg, '') = '')
  on conflict (device_hash) do update set pseudo = excluded.pseudo, avatar = excluded.avatar, last_seen = now();
  return jsonb_build_object('pseudo', ps, 'avatar', av);
end $$;
grant execute on function public.player_set(text, text, text) to anon, authenticated;

-- ---------- Quiz ----------
create table if not exists public.quizzes (
  id            uuid primary key default gen_random_uuid(),
  title         text not null check (length(title) between 2 and 80),
  questions     jsonb not null default '[]'::jsonb check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) <= 50),
  per_q         int  not null default 20 check (per_q between 5 and 120),
  status        text not null default 'draft' check (status in ('draft', 'live', 'done')),
  current       int  not null default -1,
  q_started_at  timestamptz,
  started_at    timestamptz,
  finished_at   timestamptz,
  created_at    timestamptz not null default now()
);
create table if not exists public.quiz_answers (
  quiz_id     uuid not null references public.quizzes(id) on delete cascade,
  q           int  not null,
  device_hash text not null,
  choice      int  not null,
  ms          int  not null,
  ok          boolean not null,
  points      int  not null,
  primary key (quiz_id, q, device_hash)
);
alter table public.quizzes enable row level security;
alter table public.quiz_answers enable row level security;
drop policy if exists "quizzes gm" on public.quizzes;
create policy "quizzes gm" on public.quizzes for all using (public.is_game_master()) with check (public.is_game_master());
drop policy if exists "quiz answers gm" on public.quiz_answers;
create policy "quiz answers gm" on public.quiz_answers for select using (public.is_game_master());
revoke all on public.quizzes, public.quiz_answers from anon;
-- 👥 quiz en équipes (liste de noms d'équipes, ex. étages) et 🎵 blind-test (question avec un extrait YouTube : yt + t)
alter table public.quizzes add column if not exists teams jsonb not null default '[]'::jsonb;
alter table public.quizzes drop constraint if exists quizzes_teams_check;
alter table public.quizzes add constraint quizzes_teams_check check (jsonb_typeof(teams) = 'array' and jsonb_array_length(teams) <= 8);
alter table public.quiz_answers add column if not exists team text check (team is null or length(team) <= 30);

-- classement d'un quiz
create or replace function public.quiz_board(p_quiz uuid)
returns table (device_hash text, pseudo text, avatar text, points bigint, good bigint, rank bigint)
language sql stable security definer set search_path = public as $$
  select a.device_hash, pl.pseudo, pl.avatar, sum(a.points), count(*) filter (where a.ok),
         rank() over (order by sum(a.points) desc)
    from quiz_answers a join bet_players pl on pl.device_hash = a.device_hash
   where a.quiz_id = p_quiz group by a.device_hash, pl.pseudo, pl.avatar
   order by 4 desc, 2;
$$;
revoke all on function public.quiz_board(uuid) from public, anon, authenticated;

-- état du quiz en direct (téléphones et écran TV). La bonne réponse n'est jamais envoyée avant la fin du chrono.
create or replace function public.quiz_live(p_device text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare dev text := case when p_device ~ '^[0-9a-f]{32,128}$' then public.leone_hash(p_device) end;
        z quizzes; qn jsonb; phase text; remain int; out jsonb; me jsonb; board jsonb;
begin
  select * into z from quizzes where status = 'live' order by started_at desc limit 1;
  if z.id is null then
    select * into z from quizzes where status = 'done' and finished_at > now() - interval '6 hours' order by finished_at desc limit 1;
  end if;
  if z.id is null then return jsonb_build_object('quiz', null, 'now', now()); end if;
  select jsonb_build_object('pseudo', pseudo, 'avatar', avatar) into me from bet_players where device_hash = dev;
  select coalesce(jsonb_agg(jsonb_build_object('pseudo', b.pseudo, 'avatar', b.avatar, 'points', b.points, 'good', b.good, 'rank', b.rank, 'me', b.device_hash = dev) order by b.rank, b.pseudo), '[]'::jsonb)
    into board from (select * from public.quiz_board(z.id) limit 20) b;
  out := jsonb_build_object('id', z.id, 'title', z.title, 'status', z.status, 'n', jsonb_array_length(z.questions), 'current', z.current, 'per_q', z.per_q,
    'teams', z.teams, 'my_team', (select a.team from quiz_answers a where a.quiz_id = z.id and a.device_hash = dev and a.team is not null limit 1),
    'team_board', case when jsonb_array_length(z.teams) > 0 then (select coalesce(jsonb_agg(jsonb_build_object('team', t.team, 'points', t.pts, 'players', t.n, 'avg', t.av) order by t.av desc, t.pts desc), '[]'::jsonb)
      from (select a.team, sum(a.points) pts, count(distinct a.device_hash) n, round(sum(a.points)::numeric / greatest(count(distinct a.device_hash), 1)) av
              from quiz_answers a where a.quiz_id = z.id and a.team is not null group by a.team) t) end);
  if z.status = 'live' and z.current >= 0 and z.current < jsonb_array_length(z.questions) then
    qn := z.questions -> z.current;
    remain := greatest(0, z.per_q * 1000 - (extract(epoch from now() - z.q_started_at) * 1000)::int);
    phase := case when remain > 0 then 'question' else 'reveal' end;
    out := out || jsonb_build_object('phase', phase, 'remaining_ms', remain,
      'question', jsonb_build_object('q', qn->>'q', 'q_en', coalesce(qn->>'q_en', ''), 'opts', qn->'opts', 'photo', coalesce(qn->>'photo', ''),
        'yt', case when coalesce(qn->>'yt', '') ~ '^[A-Za-z0-9_-]{11}$' then qn->>'yt' else '' end, 't', coalesce((qn->>'t')::int, 0)),
      'mine', (select jsonb_build_object('choice', choice, 'ok', case when phase = 'reveal' then ok end, 'points', case when phase = 'reveal' then points end)
                 from quiz_answers where quiz_id = z.id and q = z.current and device_hash = dev),
      'answered', (select count(*) from quiz_answers where quiz_id = z.id and q = z.current));
    if phase = 'reveal' then
      out := out || jsonb_build_object('answer', (qn->>'a')::int,
        'counts', (select coalesce(jsonb_object_agg(choice, n), '{}'::jsonb) from (select choice, count(*) n from quiz_answers where quiz_id = z.id and q = z.current group by choice) c));
    end if;
  else
    out := out || jsonb_build_object('phase', case when z.status = 'done' then 'done' else 'lobby' end);
  end if;
  return jsonb_build_object('quiz', out, 'me', me, 'board', board,
    'players', (select count(distinct device_hash) from quiz_answers where quiz_id = z.id), 'now', now());
end $$;
grant execute on function public.quiz_live(text) to anon, authenticated;

-- répondre : une seule fois par question, pendant le chrono ; points = 500 + bonus de rapidité (jusqu'à 500)
drop function if exists public.quiz_answer(text, uuid, int, int);
create or replace function public.quiz_answer(p_device text, p_quiz uuid, p_q int, p_choice int, p_team text default null)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare dev text; z quizzes; qn jsonb; v_ms int; v_ok boolean; v_pts int; v_team text;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  if not exists (select 1 from bet_players where device_hash = dev) then raise exception 'BET_JOIN'; end if;
  select * into z from quizzes where id = p_quiz for share;
  if z.id is null or z.status <> 'live' or z.current <> p_q then raise exception 'CLOSED'; end if;
  v_ms := greatest((extract(epoch from now() - z.q_started_at) * 1000)::int, 0);
  if v_ms > z.per_q * 1000 then raise exception 'CLOSED'; end if; -- après le chrono : la réponse est affichée
  qn := z.questions -> p_q;
  if p_choice < 0 or p_choice >= jsonb_array_length(qn->'opts') then raise exception 'INVALID'; end if;
  v_ok := p_choice = (qn->>'a')::int;
  if jsonb_array_length(z.teams) > 0 then
    -- l'équipe est choisie à la première réponse, puis gardée pour tout le quiz
    select team into v_team from quiz_answers where quiz_id = z.id and device_hash = dev and team is not null limit 1;
    if v_team is null then
      if p_team is null or not (z.teams ? p_team) then raise exception 'TEAM'; end if;
      v_team := p_team;
    end if;
  end if;
  v_pts := case when v_ok then 500 + greatest(0, round(500 * (1 - least(v_ms, z.per_q * 1000)::numeric / (z.per_q * 1000))))::int else 0 end;
  insert into quiz_answers (quiz_id, q, device_hash, choice, ms, ok, points, team) values (z.id, p_q, dev, p_choice, greatest(v_ms, 0), v_ok, v_pts, v_team)
    on conflict do nothing;
  if not found then raise exception 'ALREADY_ANSWERED'; end if;
  return jsonb_build_object('ok', true);
end $$;
grant execute on function public.quiz_answer(text, uuid, int, int, text) to anon, authenticated;

-- maître du jeu : lancer, question suivante, montrer la réponse, terminer, remettre à zéro
create or replace function public.quiz_control(p_quiz uuid, p_action text)
returns void language plpgsql volatile security definer set search_path = public as $$
declare z quizzes; n int;
begin
  if not public.is_game_master() then raise exception 'AUTH'; end if;
  select * into z from quizzes where id = p_quiz for update;
  if z.id is null then raise exception 'NOT_FOUND'; end if;
  n := jsonb_array_length(z.questions);
  if p_action = 'start' then
    if n = 0 then raise exception 'INVALID'; end if;
    update quizzes set status = 'done', finished_at = now() where status = 'live' and id <> z.id;
    delete from quiz_answers where quiz_id = z.id;
    update quizzes set status = 'live', current = 0, q_started_at = now(), started_at = now(), finished_at = null where id = z.id;
  elsif p_action = 'next' then
    if z.status <> 'live' then raise exception 'CLOSED'; end if;
    if z.current + 1 >= n then update quizzes set status = 'done', finished_at = now() where id = z.id;
    else update quizzes set current = z.current + 1, q_started_at = now() where id = z.id; end if;
  elsif p_action = 'reveal' then
    update quizzes set q_started_at = least(q_started_at, now() - make_interval(secs => per_q + 1)) where id = z.id and status = 'live';
  elsif p_action = 'finish' then
    update quizzes set status = 'done', finished_at = now() where id = z.id;
  elsif p_action = 'reset' then
    delete from quiz_answers where quiz_id = z.id;
    update quizzes set status = 'draft', current = -1, q_started_at = null, started_at = null, finished_at = null where id = z.id;
  else raise exception 'INVALID';
  end if;
end $$;
revoke execute on function public.quiz_control(uuid, text) from public, anon;
grant execute on function public.quiz_control(uuid, text) to authenticated;

-- ---------- Tournois (élimination directe) ----------
create table if not exists public.tournaments (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (length(title) between 2 and 80),
  game        text not null default '' check (length(game) <= 60),
  emoji       text not null default '🏆' check (length(emoji) <= 8),
  status      text not null default 'signup' check (status in ('signup', 'live', 'done')),
  bracket     jsonb not null default '[]'::jsonb,
  max_players int  not null default 16 check (max_players between 2 and 64),
  started_at  timestamptz,
  finished_at timestamptz,
  created_at  timestamptz not null default now()
);
create table if not exists public.tournament_players (
  id          uuid primary key default gen_random_uuid(),
  tid         uuid not null references public.tournaments(id) on delete cascade,
  device_hash text,
  pseudo      text not null check (length(pseudo) between 1 and 30),
  created_at  timestamptz not null default now(),
  unique (tid, device_hash)
);
alter table public.tournaments enable row level security;
alter table public.tournament_players enable row level security;
drop policy if exists "tournaments gm" on public.tournaments;
create policy "tournaments gm" on public.tournaments for all using (public.is_game_master()) with check (public.is_game_master());
drop policy if exists "tournament players gm" on public.tournament_players;
create policy "tournament players gm" on public.tournament_players for all using (public.is_game_master()) with check (public.is_game_master());
revoke all on public.tournaments, public.tournament_players from anon;

create or replace function public.tournaments_public(p_device text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'title', t.title, 'game', t.game, 'emoji', t.emoji, 'status', t.status,
      'bracket', t.bracket, 'max', t.max_players, 'started_at', t.started_at, 'finished_at', t.finished_at,
      'players', (select coalesce(jsonb_agg(jsonb_build_object('id', p.id, 'pseudo', p.pseudo, 'me', p.device_hash is not null and p.device_hash = public.leone_hash(coalesce(p_device, '')))
                    order by p.created_at), '[]'::jsonb) from tournament_players p where p.tid = t.id))
    order by case t.status when 'live' then 0 when 'signup' then 1 else 2 end, t.created_at desc), '[]'::jsonb)
    from tournaments t where t.status <> 'done' or t.finished_at > now() - interval '60 days';
$$;
grant execute on function public.tournaments_public(text) to anon, authenticated;

create or replace function public.tournament_join(p_device text, p_tid uuid, p_join boolean default true)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare dev text; t tournaments; ps text;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  select pseudo into ps from bet_players where device_hash = dev;
  if ps is null then raise exception 'BET_JOIN'; end if;
  select * into t from tournaments where id = p_tid;
  if t.id is null or t.status <> 'signup' then raise exception 'CLOSED'; end if;
  if not p_join then delete from tournament_players where tid = t.id and device_hash = dev; return true; end if;
  if (select count(*) from tournament_players where tid = t.id) >= t.max_players then raise exception 'FULL'; end if;
  insert into tournament_players (tid, device_hash, pseudo) values (t.id, dev, ps) on conflict (tid, device_hash) do update set pseudo = excluded.pseudo;
  return true;
end $$;
grant execute on function public.tournament_join(text, uuid, boolean) to anon, authenticated;

-- tirage au sort du tableau (puissance de 2, exempts qualifiés d'office)
create or replace function public.tournament_start(p_tid uuid)
returns void language plpgsql volatile security definer set search_path = public as $$
declare ids text[]; n int; size int := 2; rounds jsonb := '[]'::jsonb; r jsonb; i int; k int; m jsonb;
begin
  if not public.is_game_master() then raise exception 'AUTH'; end if;
  select array_agg(id::text order by random()) into ids from tournament_players where tid = p_tid;
  n := coalesce(cardinality(ids), 0);
  if n < 2 then raise exception 'TOO_FEW'; end if;
  while size < n loop size := size * 2; end loop;
  -- 1er tour : les exempts sont répartis pour ne jamais s'affronter
  r := '[]'::jsonb;
  for i in 0 .. size / 2 - 1 loop
    r := r || jsonb_build_array(jsonb_build_object('a', ids[i + 1], 'b', case when i + 1 + size / 2 <= n then ids[i + 1 + size / 2] end, 'sa', null, 'sb', null, 'w', null));
  end loop;
  rounds := jsonb_build_array(r);
  k := size / 4;
  while k >= 1 loop
    r := '[]'::jsonb;
    for i in 1 .. k loop r := r || jsonb_build_array(jsonb_build_object('a', null, 'b', null, 'sa', null, 'sb', null, 'w', null)); end loop;
    rounds := rounds || jsonb_build_array(r); k := k / 2;
  end loop;
  update tournaments set bracket = rounds, status = 'live', started_at = now() where id = p_tid;
  -- exempts : qualifiés directement
  for i in 0 .. size / 2 - 1 loop
    m := rounds -> 0 -> i;
    if m->>'b' is null then perform public.tournament_set(p_tid, 0, i, m->>'a'); end if;
  end loop;
end $$;
revoke execute on function public.tournament_start(uuid) from public, anon;
grant execute on function public.tournament_start(uuid) to authenticated;

-- enregistre le vainqueur d'un match et le fait monter au tour suivant (usage interne)
create or replace function public.tournament_set(p_tid uuid, p_r int, p_m int, p_winner text, p_sa int default null, p_sb int default null)
returns void language plpgsql volatile security definer set search_path = public as $$
declare b jsonb; nr int;
begin
  select bracket into b from tournaments where id = p_tid for update;
  nr := jsonb_array_length(b);
  b := jsonb_set(b, array[p_r::text, p_m::text], (b -> p_r -> p_m) || jsonb_build_object('w', p_winner, 'sa', p_sa, 'sb', p_sb));
  if p_r + 1 < nr then
    b := jsonb_set(b, array[(p_r + 1)::text, (p_m / 2)::text, case when p_m % 2 = 0 then 'a' else 'b' end], to_jsonb(p_winner));
    update tournaments set bracket = b where id = p_tid;
  else
    update tournaments set bracket = b, status = 'done', finished_at = now() where id = p_tid;
  end if;
end $$;
revoke execute on function public.tournament_set(uuid, int, int, text, int, int) from public, anon, authenticated;

-- saisir le score depuis son téléphone (un des deux joueurs) ou par le maître du jeu
create or replace function public.tournament_report(p_device text, p_tid uuid, p_r int, p_m int, p_sa int, p_sb int)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare t tournaments; m jsonb; dev text := case when p_device ~ '^[0-9a-f]{32,128}$' then public.leone_hash(p_device) end; nxt jsonb;
begin
  select * into t from tournaments where id = p_tid;
  if t.id is null or t.status <> 'live' then raise exception 'CLOSED'; end if;
  m := t.bracket -> p_r -> p_m;
  if m is null or m->>'a' is null or m->>'b' is null then raise exception 'INVALID'; end if;
  if p_sa is null or p_sb is null or p_sa < 0 or p_sb < 0 or p_sa > 999 or p_sb > 999 or p_sa = p_sb then raise exception 'INVALID'; end if;
  if not public.is_game_master() and not exists (select 1 from tournament_players where tid = t.id and device_hash = dev and id::text in (m->>'a', m->>'b')) then
    raise exception 'AUTH';
  end if;
  -- correction possible tant que le match suivant n'est pas joué
  nxt := t.bracket -> (p_r + 1) -> (p_m / 2);
  if m->>'w' is not null and nxt is not null and nxt->>'sa' is not null then raise exception 'CLOSED'; end if;
  perform public.tournament_set(t.id, p_r, p_m, case when p_sa > p_sb then m->>'a' else m->>'b' end, p_sa, p_sb);
  return true;
end $$;
grant execute on function public.tournament_report(text, uuid, int, int, int, int) to anon, authenticated;

-- ---------- Classement de l'année (tous les jeux) ----------
--  paris : points gagnés dans toutes les ligues · quiz : 1ᵉʳ 30, 2ᵉ 20, 3ᵉ 10, participation 3
--  tournois : vainqueur 30, finaliste 15, demi-finaliste 8, participation 3
-- ---------- 📆 Défi de la semaine : une question par semaine (lundi → dimanche), points au classement ----------
create table if not exists public.challenges (
  id          uuid primary key default gen_random_uuid(),
  week_start  date not null unique check (extract(isodow from week_start) = 1),
  question    text not null check (length(question) between 3 and 200),
  question_en text not null default '' check (length(question_en) <= 200),
  options     jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 4),
  answer      int  not null check (answer between 0 and 3),
  points      int  not null default 10 check (points between 1 and 50),
  created_at  timestamptz not null default now()
);
create table if not exists public.challenge_answers (
  challenge_id uuid not null references public.challenges(id) on delete cascade,
  device_hash  text not null,
  choice       int  not null check (choice between 0 and 3),
  created_at   timestamptz not null default now(),
  primary key (challenge_id, device_hash)
);
alter table public.challenges enable row level security;
alter table public.challenge_answers enable row level security;
drop policy if exists "challenges gm" on public.challenges;
create policy "challenges gm" on public.challenges for all using (public.is_game_master()) with check (public.is_game_master());
drop policy if exists "challenge answers gm" on public.challenge_answers;
create policy "challenge answers gm" on public.challenge_answers for select using (public.is_game_master());
revoke all on public.challenges, public.challenge_answers from anon;

-- semaine en cours (heure de Paris) ; la bonne réponse n'est envoyée qu'une fois la semaine finie
create or replace function public.challenge_current(p_device text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare dev text := case when p_device ~ '^[0-9a-f]{32,128}$' then public.leone_hash(p_device) end;
        today date := (now() at time zone 'Europe/Paris')::date; cur challenges; prev challenges; out jsonb := '{}'::jsonb;
begin
  select * into cur from challenges where week_start <= today and week_start + 7 > today;
  select * into prev from challenges where week_start + 7 <= today and week_start + 21 > today order by week_start desc limit 1;
  if cur.id is not null then
    out := out || jsonb_build_object('current', jsonb_build_object('id', cur.id, 'q', cur.question, 'q_en', cur.question_en, 'opts', cur.options, 'points', cur.points,
      'closes', (cur.week_start + 7)::timestamp at time zone 'Europe/Paris',
      'mine', (select choice from challenge_answers where challenge_id = cur.id and device_hash = dev),
      'count', (select count(*) from challenge_answers where challenge_id = cur.id)));
  end if;
  if prev.id is not null then
    out := out || jsonb_build_object('last', jsonb_build_object('id', prev.id, 'q', prev.question, 'q_en', prev.question_en, 'opts', prev.options, 'points', prev.points, 'answer', prev.answer,
      'mine', (select choice from challenge_answers where challenge_id = prev.id and device_hash = dev),
      'counts', (select coalesce(jsonb_object_agg(choice, n), '{}'::jsonb) from (select choice, count(*) n from challenge_answers where challenge_id = prev.id group by choice) x)));
  end if;
  return out;
end $$;
grant execute on function public.challenge_current(text) to anon, authenticated;

-- répondre (modifiable jusqu'à la fin de la semaine) ; il faut un profil de joueur
create or replace function public.challenge_answer(p_device text, p_id uuid, p_choice int)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare dev text; ch challenges; today date := (now() at time zone 'Europe/Paris')::date;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  if not exists (select 1 from bet_players where device_hash = dev) then raise exception 'BET_JOIN'; end if;
  select * into ch from challenges where id = p_id;
  if ch.id is null then raise exception 'NOT_FOUND'; end if;
  if not (ch.week_start <= today and ch.week_start + 7 > today) then raise exception 'CLOSED'; end if;
  if p_choice < 0 or p_choice >= jsonb_array_length(ch.options) then raise exception 'INVALID'; end if;
  insert into challenge_answers (challenge_id, device_hash, choice) values (ch.id, dev, p_choice)
    on conflict (challenge_id, device_hash) do update set choice = excluded.choice, created_at = now();
  return true;
end $$;
grant execute on function public.challenge_answer(text, uuid, int) to anon, authenticated;

-- points de tous les jeux sur une période [p_from, p_to[ (classement de l'année et du mois)
drop function if exists public.games_points_range(timestamptz, timestamptz);
create function public.games_points_range(p_from timestamptz, p_to timestamptz)
returns table (device_hash text, bets bigint, quiz bigint, tourn bigint, defi bigint, total bigint)
language sql stable security definer set search_path = public as $$
  with b as (
    select s.device_hash, sum(s.base + s.rare + s.streak + s.early) pts
      from (select distinct league from bets) lg, lateral public.bets_scores(lg.league) s
      join bets x on x.id = s.bet_id
     where coalesce(x.revealed_at, x.closes_at, x.created_at) >= p_from and coalesce(x.revealed_at, x.closes_at, x.created_at) < p_to
     group by s.device_hash),
  q as (
    select qb.device_hash, sum(case qb.rank when 1 then 30 when 2 then 20 when 3 then 10 else 3 end) pts
      from quizzes z, lateral public.quiz_board(z.id) qb
     where z.status = 'done' and z.finished_at >= p_from and z.finished_at < p_to
     group by qb.device_hash),
  tp as (
    select p.device_hash, t.bracket, p.id::text pid, jsonb_array_length(t.bracket) nr
      from tournaments t join tournament_players p on p.tid = t.id
     where t.status = 'done' and p.device_hash is not null and t.finished_at >= p_from and t.finished_at < p_to),
  t as (
    select tp.device_hash, sum(case
        when tp.bracket -> (tp.nr - 1) -> 0 ->> 'w' = tp.pid then 30
        when tp.pid in (tp.bracket -> (tp.nr - 1) -> 0 ->> 'a', tp.bracket -> (tp.nr - 1) -> 0 ->> 'b') then 15
        when tp.nr >= 2 and exists (select 1 from jsonb_array_elements(tp.bracket -> (tp.nr - 2)) e where tp.pid in (e->>'a', e->>'b')) then 8
        else 3 end) pts
      from tp group by tp.device_hash),
  d as (
    select a.device_hash, sum(c.points) pts
      from challenges c join challenge_answers a on a.challenge_id = c.id and a.choice = c.answer
     where (c.week_start + 7) <= (now() at time zone 'Europe/Paris')::date
       and (c.week_start + 7)::timestamp at time zone 'Europe/Paris' >= p_from and (c.week_start + 7)::timestamp at time zone 'Europe/Paris' < p_to
     group by a.device_hash),
  allp as (select device_hash from b union select device_hash from q union select device_hash from t union select device_hash from d)
  select a.device_hash, coalesce(b.pts, 0)::bigint, coalesce(q.pts, 0)::bigint, coalesce(t.pts, 0)::bigint, coalesce(d.pts, 0)::bigint,
         (coalesce(b.pts, 0) + coalesce(q.pts, 0) + coalesce(t.pts, 0) + coalesce(d.pts, 0))::bigint
    from allp a left join b on b.device_hash = a.device_hash left join q on q.device_hash = a.device_hash
    left join t on t.device_hash = a.device_hash left join d on d.device_hash = a.device_hash;
$$;
revoke all on function public.games_points_range(timestamptz, timestamptz) from public, anon, authenticated;

create or replace function public.games_points(p_year int)
returns table (device_hash text, bets bigint, quiz bigint, tourn bigint, total bigint)
language sql stable security definer set search_path = public as $$
  select g.device_hash, g.bets, g.quiz + g.defi, g.tourn, g.total
    from public.games_points_range(make_date(p_year, 1, 1)::timestamp at time zone 'Europe/Paris', make_date(p_year + 1, 1, 1)::timestamp at time zone 'Europe/Paris') g;
$$;
revoke all on function public.games_points(int) from public, anon, authenticated;

-- classement de l'année (p_month nul) ou d'un mois (1 à 12) : paris, quiz, tournois, défis
create or replace function public.games_board(p_device text, p_year int default null, p_month int default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare dev text := case when p_device ~ '^[0-9a-f]{32,128}$' then public.leone_hash(p_device) end;
        y int := coalesce(p_year, extract(year from now() at time zone 'Europe/Paris')::int); board jsonb; f timestamptz; t timestamptz;
begin
  if y not between 2024 and 2100 or (p_month is not null and p_month not between 1 and 12) then raise exception 'INVALID'; end if;
  f := make_date(y, coalesce(p_month, 1), 1)::timestamp at time zone 'Europe/Paris';
  t := (make_date(y, coalesce(p_month, 1), 1) + case when p_month is null then interval '1 year' else interval '1 month' end)::timestamp at time zone 'Europe/Paris';
  with g as (
    select gp.*, pl.pseudo, pl.avatar, rank() over (order by gp.total desc) rk
      from public.games_points_range(f, t) gp join bet_players pl on pl.device_hash = gp.device_hash where gp.total > 0)
  select coalesce(jsonb_agg(jsonb_build_object('pseudo', pseudo, 'avatar', avatar, 'bets', bets, 'quiz', quiz, 'tourn', tourn, 'defi', defi, 'total', total, 'rank', rk, 'me', device_hash = dev) order by rk, pseudo), '[]'::jsonb)
    into board from (select * from g order by rk, pseudo limit 100) x;
  return jsonb_build_object('year', y, 'month', p_month, 'board', board);
end $$;
grant execute on function public.games_board(text, int, int) to anon, authenticated;
create or replace function public.games_year(p_device text, p_year int default null)
returns jsonb language sql stable security definer set search_path = public as $$ select public.games_board(p_device, p_year, null); $$;
grant execute on function public.games_year(text, int) to anon, authenticated;

-- 📺 Mode soirée : l'écran TV affiche en grand le classement des pronos d'une ligue ou le podium, pendant une durée choisie
insert into public.settings (key, data) values ('tv_live', '{"mode": "", "league": "", "until": null}'::jsonb) on conflict (key) do nothing;
drop policy if exists "settings tv games" on public.settings;
create policy "settings tv games" on public.settings for all using (key = 'tv_live' and public.is_game_master()) with check (key = 'tv_live' and public.is_game_master());

-- profil : chiffres utilisés pour les badges
create or replace function public.player_profile(p_device text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare dev text := case when p_device ~ '^[0-9a-f]{32,128}$' then public.leone_hash(p_device) end;
        me bet_players; y int := extract(year from now() at time zone 'Europe/Paris')::int; out jsonb; yr record;
begin
  select * into me from bet_players where device_hash = dev;
  if me.device_hash is null then return jsonb_build_object('me', null); end if;
  select rk, total into yr from (select gp.device_hash, gp.total, rank() over (order by gp.total desc) rk from public.games_points(y) gp where gp.total > 0) x where x.device_hash = dev;
  select jsonb_build_object(
    'bets_played', count(*), 'bets_good', count(*) filter (where s.ok), 'bets_points', coalesce(sum(s.base + s.rare + s.streak + s.early), 0),
    'bets_rare', count(*) filter (where s.rare > 0), 'bets_streak', count(*) filter (where s.streak > 0),
    'roles_good', count(*) filter (where s.ok and x.cat = 'role'), 'leagues', count(distinct x.league))
    into out
    from (select distinct league from bets) lg, lateral public.bets_scores(lg.league) s join bets x on x.id = s.bet_id
   where s.device_hash = dev;
  out := out || jsonb_build_object(
    'quiz_played', (select count(distinct quiz_id) from quiz_answers where device_hash = dev),
    'quiz_wins', (select count(*) from quizzes z where z.status = 'done' and exists (select 1 from public.quiz_board(z.id) b where b.device_hash = dev and b.rank = 1)),
    'quiz_podiums', (select count(*) from quizzes z where z.status = 'done' and exists (select 1 from public.quiz_board(z.id) b where b.device_hash = dev and b.rank <= 3)),
    'tourn_played', (select count(*) from tournament_players p join tournaments t on t.id = p.tid where p.device_hash = dev and t.status <> 'signup'),
    'tourn_wins', (select count(*) from tournaments t join tournament_players p on p.tid = t.id and p.device_hash = dev
                    where t.status = 'done' and t.bracket -> (jsonb_array_length(t.bracket) - 1) -> 0 ->> 'w' = p.id::text),
    'year', y, 'year_rank', yr.rk, 'year_points', coalesce(yr.total, 0), 'since', me.created_at);
  return jsonb_build_object('me', jsonb_build_object('pseudo', me.pseudo, 'avatar', me.avatar), 'stats', out);
end $$;
grant execute on function public.player_profile(text) to anon, authenticated;

-- =====================================================================
-- Calendrier commun : anniversaires (facultatif, pseudo + jour/mois seulement, pas d'année)
-- =====================================================================
create table if not exists public.birthdays (
  device_hash text primary key,
  name        text not null check (length(name) between 2 and 30),
  day         int  not null check (day between 1 and 31),
  month       int  not null check (month between 1 and 12),
  ip_hash     text,
  created_at  timestamptz not null default now()
);
alter table public.birthdays enable row level security;
drop policy if exists "birthdays admin" on public.birthdays;
create policy "birthdays admin" on public.birthdays for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.birthdays from anon;
-- 📺 « Joyeux anniversaire » sur l'écran TV le jour J, seulement si la personne l'a coché
alter table public.birthdays add column if not exists tv boolean not null default false;

create or replace function public.birthdays_public(p_device text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('name', name, 'day', day, 'month', month, 'tv', tv,
           'mine', device_hash = public.leone_hash(coalesce(p_device, ''))) order by month, day, name), '[]'::jsonb)
    from birthdays;
$$;
drop function if exists public.birthday_set(text, text, int, int);
create or replace function public.birthday_set(p_device text, p_name text, p_day int, p_month int, p_tv boolean default false)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare dev text := public.leone_hash(coalesce(p_device, '')); ip text := public.leone_client_ip_hash();
begin
  if length(coalesce(p_device, '')) < 32 or length(trim(coalesce(p_name, ''))) not between 2 and 30
     or p_month not between 1 and 12 or p_day not between 1 and 31
     or make_date(2000, p_month, 1) + (p_day - 1) * interval '1 day' >= make_date(2000, p_month, 1) + interval '1 month' then
    raise exception 'INVALID';
  end if;
  if ip is not null and (select count(*) from birthdays where ip_hash = ip and device_hash <> dev and created_at > now() - interval '1 day') >= 5 then
    raise exception 'RATE_LIMIT';
  end if;
  insert into birthdays (device_hash, name, day, month, ip_hash, tv) values (dev, trim(p_name), p_day, p_month, ip, coalesce(p_tv, false))
    on conflict (device_hash) do update set name = excluded.name, day = excluded.day, month = excluded.month, tv = excluded.tv;
  return true;
end $$;
create or replace function public.birthday_remove(p_device text)
returns boolean language sql volatile security definer set search_path = public as $$
  delete from birthdays where device_hash = public.leone_hash(coalesce(p_device, '')) returning true;
$$;
grant execute on function public.birthdays_public(text) to anon, authenticated;
grant execute on function public.birthday_set(text, text, int, int, boolean) to anon, authenticated;
grant execute on function public.birthday_remove(text) to anon, authenticated;

-- =====================================================================
-- Alertes urgentes : bandeau rouge sur tout le site + écran TV + notification immédiate
-- =====================================================================
alter table public.announcements add column if not exists urgent boolean not null default false;

-- =====================================================================
-- Météo & transports : ville (coordonnées arrondies, pas d'adresse) et lignes utiles
-- =====================================================================
insert into public.settings (key, data) values ('place', '{"city": "", "lat": null, "lon": null, "transport": []}'::jsonb) on conflict (key) do nothing;

-- Imprimante de la résidence (page #/printer + affiche) : réglages publics, modifiables par les organisateurs.
-- Liens d'installation : vides ou https:// uniquement. Jamais de mot de passe Wi-Fi (le site est public).
insert into public.settings (key, data) values ('printer', '{}'::jsonb) on conflict (key) do nothing;
alter table public.settings drop constraint if exists settings_printer_ok;
alter table public.settings add constraint settings_printer_ok check (
  key <> 'printer' or (
    coalesce(data->>'win', '') ~ '^(https://[^\s"<>]+)?$' and coalesce(data->>'mac', '') ~ '^(https://[^\s"<>]+)?$'
    and coalesce(data->>'ios', '') ~ '^(https://[^\s"<>]+)?$' and coalesce(data->>'android', '') ~ '^(https://[^\s"<>]+)?$'
    and coalesce(data->>'scanEmail', '') ~ '^([^\s@<>"]+@[^\s@<>"]+\.[A-Za-z]{2,})?$'
    and coalesce(data->>'hubUrl', '') ~ '^(https?://[A-Za-z0-9.-]+(:[0-9]{2,5})?/?)?$'
    and coalesce(data->>'ip', '') ~ '^([0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3}\.[0-9]{1,3})?$'
  )
);

-- =====================================================================
-- Notifications automatiques : tout ce qui est publié, commence ou se termine
-- part tout seul vers les abonnés (fonction « notify », mode « auto »).
-- Réglages : Organiser → Tableau de bord → 🔔 Notifications automatiques.
-- =====================================================================
do $$ begin create extension if not exists pg_net with schema extensions; exception when others then raise notice 'pg_net indisponible : %', sqlerrm; end $$;
do $$ begin create extension if not exists pg_cron; exception when others then raise notice 'pg_cron indisponible : %', sqlerrm; end $$;

alter table public.push_subscriptions add column if not exists prefs jsonb not null default '{}'::jsonb;

-- déjà notifié (évite les doublons)
create table if not exists public.push_seen (
  key        text primary key,
  created_at timestamptz not null default now()
);
-- file d'envoi
create table if not exists public.push_outbox (
  id         bigint generated always as identity primary key,
  category   text not null,
  title      text not null,
  body       text not null default '',
  title_en   text not null default '',
  body_en    text not null default '',
  url        text not null default '#/',
  ttl        int  not null default 86400,
  created_at timestamptz not null default now(),
  sent_at    timestamptz
);
-- envoi réservé à certains appareils (rappel des paris) ; null = tous les abonnés
alter table public.push_outbox add column if not exists devices text[];
-- configuration privée (adresse du projet, pour l'envoi minute par minute)
create table if not exists public.push_auto_cfg (
  id     boolean primary key default true check (id),
  url    text not null default '',
  anon   text not null default '',
  since  timestamptz not null default now()
);
alter table public.push_seen     enable row level security;
alter table public.push_outbox   enable row level security;
alter table public.push_auto_cfg enable row level security;
drop policy if exists "push outbox admin" on public.push_outbox;
create policy "push outbox admin" on public.push_outbox for select using (public.is_admin());
revoke all on public.push_seen, public.push_auto_cfg from anon, authenticated;
revoke insert, update, delete on public.push_outbox from anon, authenticated;
insert into public.settings (key, data) values ('push_auto', '{"on": false, "kinds": {}}'::jsonb) on conflict (key) do nothing;

create or replace function public.push_kind_on(p_kind text) returns boolean
language sql stable security definer set search_path = public as $$
  select p_kind = 'urgent' or coalesce((select (data->>'on')::boolean and coalesce((data->'kinds'->>p_kind)::boolean, true) from settings where key = 'push_auto'), false);
$$;

-- Ajoute une notification si au moins une des clés est nouvelle ; plusieurs éléments → message groupé
create or replace function public.push_queue(p_kind text, p_cat text, p_keys text[], p_titles text[],
  p_one_fr text, p_one_body_fr text, p_one_en text, p_one_body_en text,
  p_many_fr text, p_many_en text, p_url_one text, p_url_many text, p_ttl int default 86400)
returns int language plpgsql security definer set search_path = public as $$
declare v_new text[]; v_idx int; n int;
begin
  if p_keys is null or cardinality(p_keys) = 0 then return 0; end if;
  with ins as (insert into push_seen (key) select unnest(p_keys) on conflict do nothing returning key)
  select array_agg(key) into v_new from ins;
  n := coalesce(cardinality(v_new), 0);
  if n = 0 or not public.push_kind_on(p_kind) then return 0; end if;
  if n = 1 then
    v_idx := array_position(p_keys, v_new[1]);
    insert into push_outbox (category, title, body, title_en, body_en, url, ttl)
    values (p_cat, replace(p_one_fr, '{t}', p_titles[v_idx]), replace(p_one_body_fr, '{t}', p_titles[v_idx]),
            replace(p_one_en, '{t}', p_titles[v_idx]), replace(p_one_body_en, '{t}', p_titles[v_idx]), p_url_one, p_ttl);
  else
    insert into push_outbox (category, title, body, title_en, body_en, url, ttl)
    values (p_cat, replace(p_many_fr, '{n}', n::text),
            (select string_agg(t, ' · ') from (select p_titles[array_position(p_keys, k)] t from unnest(v_new) k limit 4) x),
            replace(p_many_en, '{n}', n::text),
            (select string_agg(t, ' · ') from (select p_titles[array_position(p_keys, k)] t from unnest(v_new) k limit 4) x),
            p_url_many, p_ttl);
  end if;
  return 1;
end $$;
revoke execute on function public.push_queue(text, text, text[], text[], text, text, text, text, text, text, text, text, int) from public, anon, authenticated;

-- date lisible (heure de Paris)
create or replace function public.push_when(p timestamptz) returns text
language sql immutable as $$ select to_char(p at time zone 'Europe/Paris', 'DD/MM "à" HH24"h"MI') $$;

-- Repère ce qui vient d'être publié, ce qui commence et ce qui se termine
create or replace function public.push_collect() returns int
language plpgsql security definer set search_path = public as $$
declare v_since timestamptz; v_n int := 0; k text[]; t text[]; u text; r record; v_add int;
begin
  select greatest(since, now() - interval '3 hours') into v_since from push_auto_cfg;
  if v_since is null then v_since := now() - interval '3 hours'; end if;
  -- on ne traite qu'un appel à la fois
  if not pg_try_advisory_xact_lock(424242) then return 0; end if;
  -- 🚨 alerte urgente (toujours envoyée, même si l'abonné a coupé les infos)
  select array_agg('urgent:' || id), array_agg(title || coalesce(nullif(' — ' || left(body, 140), ' — '), ''))
    into k, t from announcements where urgent and starts_at > v_since and starts_at <= now() and (ends_at is null or ends_at > now());
  v_n := v_n + push_queue('urgent', 'urgent', k, t, '🚨 ALERTE', '{t}', '🚨 ALERT', '{t}',
    '🚨 {n} alertes', '🚨 {n} alerts', '#/infos', '#/infos', 21600);

  if not coalesce((select (data->>'on')::boolean from settings where key = 'push_auto'), false) then return v_n; end if;

  -- 📅 nouvel événement
  select array_agg('ev_new:' || id), array_agg(coalesce(nullif(data->>'emoji', '') || ' ', '') || (data->>'title')), min('#/event/' || id)
    into k, t, u from events where created_at > v_since
     and (data->>'start')::timestamp at time zone 'Europe/Paris' > now();
  v_n := v_n + push_queue('events_new', 'events', k, t, '📅 Nouvel événement', '{t} : réponds pour dire si tu viens !',
    '📅 New event', '{t}: let us know if you are coming!', '📅 {n} nouveaux événements', '📅 {n} new events', u, '#/');
  -- ⏰ événement qui commence dans 1 h
  select array_agg('ev_start:' || id), array_agg(coalesce(nullif(data->>'emoji', '') || ' ', '') || (data->>'title')), min('#/event/' || id)
    into k, t, u from events
   where (data->>'start')::timestamp at time zone 'Europe/Paris' between now() and now() + interval '1 hour'
     and (data->>'start')::timestamp at time zone 'Europe/Paris' - interval '1 hour' > v_since - interval '1 hour';
  v_n := v_n + push_queue('events_start', 'events', k, t, '⏰ Ça commence bientôt', '{t} : rendez-vous dans moins d''1 h !',
    '⏰ Starting soon', '{t}: see you in less than an hour!', '⏰ {n} événements commencent bientôt', '⏰ {n} events start soon', u, '#/', 3600);

  -- 📖 mode d'emploi : nouvelle fiche ou fiche mise à jour
  select array_agg('guide:' || id || ':' || to_char(updated_at, 'YYYYMMDDHH24')), array_agg(emoji || ' ' || title)
    into k, t from guide_articles where published and updated_at > v_since and updated_at < now() - interval '2 minutes';
  v_n := v_n + push_queue('guide', 'guide', k, t, '📖 Mode d''emploi mis à jour', '{t}', '📖 How-to guide updated', '{t}',
    '📖 Mode d''emploi : {n} fiches mises à jour', '📖 How-to guide: {n} pages updated', '#/guide', '#/guide');

  -- 📢 message / info (au moment où il devient visible)
  select array_agg('info:' || id), array_agg(case when important then '⚠️ ' else '' end || title)
    into k, t from announcements where not urgent and starts_at > v_since and starts_at <= now() and (ends_at is null or ends_at > now());
  v_n := v_n + push_queue('infos', 'infos', k, t, '📢 Info résidence', '{t}', '📢 Residence news', '{t}',
    '📢 {n} nouvelles infos', '📢 {n} new announcements', '#/infos', '#/infos');

  -- 🤝 petite annonce entre voisins
  select array_agg('ad:' || id), array_agg(title) into k, t from classifieds where created_at > v_since and expires_at > now();
  v_n := v_n + push_queue('ads', 'ads', k, t, '🤝 Nouvelle annonce', '{t}', '🤝 New listing', '{t}',
    '🤝 {n} nouvelles annonces', '🤝 {n} new listings', '#/ads', '#/ads');

  -- 🎬 séance programmée
  select array_agg('cine_new:' || id), array_agg(title || ' — ' || push_when(starts_at))
    into k, t from cinema_sessions where status = 'scheduled' and created_at > v_since and starts_at > now();
  v_n := v_n + push_queue('cinema_new', 'cinema', k, t, '🎬 Film programmé', '{t}', '🎬 Film scheduled', '{t}',
    '🎬 {n} films programmés', '🎬 {n} films scheduled', '#/cinema', '#/cinema');
  -- 🍿 séance qui commence dans 15 min
  select array_agg('cine_start:' || id), array_agg(title)
    into k, t from cinema_sessions where status = 'scheduled'
     and starts_at between now() and now() + interval '15 minutes' and starts_at - interval '15 minutes' > v_since - interval '15 minutes';
  v_n := v_n + push_queue('cinema_start', 'cinema', k, t, '🍿 La séance commence', '{t} dans moins de 15 min, salle LEONE',
    '🍿 Screening starting', '{t} in less than 15 min, LEONE room', '🍿 {n} séances commencent', '🍿 {n} screenings starting', '#/cinema', '#/cinema', 1800);
  -- 🗳️ vote de film : ouvert / résultat
  select array_agg('cpoll_new:' || id), array_agg(title) into k, t from cinema_polls where created_at > v_since and status = 'open' and closes_at > now();
  v_n := v_n + push_queue('cinema_votes', 'cinema', k, t, '🗳️ Vote pour le prochain film', '{t}', '🗳️ Vote for the next film', '{t}',
    '🗳️ {n} votes de film ouverts', '🗳️ {n} film votes open', '#/cinema/votes', '#/cinema/votes');
  select array_agg('cpoll_end:' || id), array_agg(title) into k, t from cinema_polls where closes_at > v_since and closes_at <= now();
  v_n := v_n + push_queue('cinema_votes', 'cinema', k, t, '🏁 Vote de film terminé', '{t} : découvre le film gagnant !', '🏁 Film vote closed', '{t}: see the winner!',
    '🏁 {n} votes de film terminés', '🏁 {n} film votes closed', '#/cinema', '#/cinema');
  -- 📣 annonces automatiques : 7 jours avant (à partir de 11 h), le jour même (à partir de 10 h), programme du mois le 1er (à partir de 10 h)
  if extract(hour from now() at time zone 'Europe/Paris') >= 11 then
    select array_agg('cine_week:' || id), array_agg(title || ' — ' || push_when(starts_at))
      into k, t from cinema_sessions where status = 'scheduled' and created_at < now() - interval '1 day'
       and (starts_at at time zone 'Europe/Paris')::date = (now() at time zone 'Europe/Paris')::date + 7;
    v_n := v_n + push_queue('cinema_week', 'cinema', k, t, '🎬 Dans une semaine au cinéma LEONE', '{t} · dis-nous si tu viens !', '🎬 One week to go at the LEONE cinema', '{t} · tell us if you''re coming!',
      '🎬 {n} séances dans une semaine', '🎬 {n} screenings in a week', '#/cinema', '#/cinema');
  end if;
  if extract(hour from now() at time zone 'Europe/Paris') >= 10 then
    select array_agg('cine_today:' || id), array_agg(title || ' à ' || to_char(starts_at at time zone 'Europe/Paris', 'HH24"h"MI'))
      into k, t from cinema_sessions where status = 'scheduled' and created_at < now() - interval '2 hours' and starts_at > now() + interval '1 hour'
       and (starts_at at time zone 'Europe/Paris')::date = (now() at time zone 'Europe/Paris')::date;
    v_n := v_n + push_queue('cinema_today', 'cinema', k, t, '🍿 Ce soir au cinéma LEONE', '{t} · « Je viens » sur le site', '🍿 Tonight at the LEONE cinema', '{t} · say “I''m coming” on the site',
      '🍿 {n} séances aujourd''hui', '🍿 {n} screenings today', '#/cinema', '#/cinema');
    if extract(day from now() at time zone 'Europe/Paris') = 1 then
      select array['cine_month:' || to_char(now() at time zone 'Europe/Paris', 'YYYY-MM')], array[count(*) || ' séance(s) : ' || left(string_agg(title, ', ' order by starts_at), 140)]
        into k, t from cinema_sessions where status = 'scheduled' and starts_at > now()
         and date_trunc('month', starts_at at time zone 'Europe/Paris') = date_trunc('month', now() at time zone 'Europe/Paris')
       having count(*) > 0;
      v_n := v_n + push_queue('cinema_month', 'cinema', k, t, '🗓️ Le programme ciné du mois', '{t}', '🗓️ This month''s cinema programme', '{t}',
        '🗓️ Le programme ciné du mois', '🗓️ This month''s cinema programme', '#/cinema', '#/cinema');
    end if;
  end if;

  -- 🎯 paris : ouverture, dernière heure, résultat
  select array_agg('bet_open:' || id), array_agg(title) into k, t from bets
   where not cancelled and answers is null and opens_at > v_since and opens_at <= now() and (closes_at is null or closes_at > now()); -- sans heure de fermeture : bloqué à la main
  v_n := v_n + push_queue('bets_open', 'games', k, t, '🎯 Nouveau pari ouvert', '{t}', '🎯 New bet open', '{t}',
    '🎯 {n} nouveaux paris ouverts', '🎯 {n} new bets open', '#/paris', '#/paris');
  select array_agg('bet_last:' || id), array_agg(title) into k, t from bets
   where not cancelled and answers is null and closes_at between now() and now() + interval '1 hour'
     and closes_at - interval '1 hour' > v_since - interval '1 hour' and opens_at < now() - interval '1 hour';
  v_n := v_n + push_queue('bets_close', 'games', k, t, '⏳ Plus qu''1 h pour parier', '{t}', '⏳ 1 hour left to bet', '{t}',
    '⏳ {n} paris ferment dans 1 h', '⏳ {n} bets close in 1 hour', '#/paris', '#/paris', 3600);
  select array_agg('bet_res:' || id), array_agg(title) into k, t from bets where not cancelled and revealed_at > v_since and revealed_at <= now();
  v_n := v_n + push_queue('bets_result', 'games', k, t, '🏆 Résultat du pari', '{t} : regarde le classement !', '🏆 Bet result', '{t}: check the leaderboard!',
    '🏆 {n} résultats de paris', '🏆 {n} bet results', '#/paris', '#/paris');

  -- 🐺 une heure avant une séance liée à une ligue : rappel aux joueurs qui ont encore des paris ouverts à faire (et à eux seuls)
  if public.push_kind_on('bets_remind') then
    for r in select s.id, s.title, s.starts_at, public.bets_league_for(s.title) as lg from cinema_sessions s
              where s.status = 'scheduled' and s.starts_at between now() and now() + interval '1 hour' and s.starts_at - interval '1 hour' > v_since - interval '1 hour' loop
      if r.lg is null then continue; end if;
      insert into push_seen (key) values ('bet_remind:' || r.id) on conflict do nothing;
      if not found then continue; end if;
      insert into push_outbox (category, title, body, title_en, body_en, url, ttl, devices)
      select 'games', '⏰ ' || r.title || ' à ' || h.t, 'Il te reste ' || q.n || case when q.n > 1 then ' paris ouverts' else ' pari ouvert' end || ' : fais tes pronos avant la soirée !',
             '⏰ ' || r.title || ' at ' || h.t, q.n || case when q.n > 1 then ' open bets' else ' open bet' end || ' left: make your predictions before the show!',
             '#/paris/' || r.lg, 3600, array_agg(d.dev)
        from (select to_char(r.starts_at at time zone 'Europe/Paris', 'HH24"h"MI') as t) h,
             (select pl.device_hash as player, count(*) as n from bet_players pl join bets b on b.league = r.lg and not b.cancelled and b.answers is null
                and b.opens_at <= now() and (b.closes_at is null or b.closes_at > now())
                and not exists (select 1 from bet_picks pk where pk.bet_id = b.id and pk.device_hash = pl.device_hash)
               where pl.bets_ok group by pl.device_hash) q,
             lateral (select q.player as dev union select bd.device_hash from bet_devices bd where bd.player = q.player) d
       where exists (select 1 from push_subscriptions ps where ps.device_hash = d.dev)
       group by h.t, q.n;
      get diagnostics v_add = row_count; v_n := v_n + v_add;
    end loop;
  end if;

  -- 🧠 quiz qui commence · 🏆 tournoi : inscriptions ouvertes / tableau lancé
  select array_agg('quiz:' || id || ':' || to_char(started_at, 'YYYYMMDDHH24MI')), array_agg(title) into k, t from quizzes where status = 'live' and started_at > v_since;
  v_n := v_n + push_queue('quiz', 'games', k, t, '🧠 Le quiz commence !', '{t} : rejoins vite la partie', '🧠 The quiz is starting!', '{t}: join now',
    '🧠 Le quiz commence !', '🧠 The quiz is starting!', '#/jeux/quiz', '#/jeux/quiz', 1800);
  select array_agg('tourn_new:' || id), array_agg(emoji || ' ' || title) into k, t from tournaments where status = 'signup' and created_at > v_since;
  v_n := v_n + push_queue('tournament', 'games', k, t, '🏆 Nouveau tournoi', '{t} : inscris-toi !', '🏆 New tournament', '{t}: sign up!',
    '🏆 {n} nouveaux tournois', '🏆 {n} new tournaments', '#/jeux/tournois', '#/jeux/tournois');
  select array_agg('tourn_go:' || id), array_agg(emoji || ' ' || title) into k, t from tournaments where status = 'live' and started_at > v_since;
  v_n := v_n + push_queue('tournament', 'games', k, t, '🏆 Le tournoi commence', '{t} : regarde ton premier match', '🏆 Tournament starting', '{t}: check your first match',
    '🏆 {n} tournois commencent', '🏆 {n} tournaments starting', '#/jeux/tournois', '#/jeux/tournois');

  -- 📊 sondages : nouveau / terminé
  select array_agg('poll_new:' || id), array_agg(question) into k, t from polls where published and created_at > v_since and (ends_at is null or ends_at > now());
  v_n := v_n + push_queue('polls', 'polls', k, t, '🗳️ Nouveau sondage', '{t}', '🗳️ New poll', '{t}', '🗳️ {n} nouveaux sondages', '🗳️ {n} new polls', '#/polls', '#/polls');
  select array_agg('poll_end:' || id), array_agg(question) into k, t from polls where published and ends_at > v_since and ends_at <= now();
  v_n := v_n + push_queue('polls', 'polls', k, t, '📊 Sondage terminé', '{t} : voir les résultats', '📊 Poll closed', '{t}: see the results',
    '📊 {n} sondages terminés', '📊 {n} polls closed', '#/polls', '#/polls');

  -- 🎅 tirage du Secret Santa
  select array_agg('santa:' || to_char(drawn_at, 'YYYYMMDDHH24MISS')), array_agg('Secret Santa'::text) into k, t from santa_state where status = 'drawn' and drawn_at > v_since;
  v_n := v_n + push_queue('santa', 'events', k, t, '🎅 Le tirage est fait !', 'Découvre à qui tu offres ton cadeau 🤫', '🎅 The draw is done!', 'Find out who you are giving a gift to 🤫',
    '🎅 Le tirage est fait !', '🎅 The draw is done!', '#/santa', '#/santa');

  -- ménage
  delete from push_seen where created_at < now() - interval '120 days';
  delete from push_outbox where sent_at < now() - interval '30 days';
  delete from push_outbox where devices is not null and sent_at is null and created_at < now() - interval '1 hour'; -- rappel périmé
  return v_n;
end $$;
revoke execute on function public.push_collect() from public, anon, authenticated;

-- Appelée par la fonction « notify » (mode auto) : collecte puis prend les messages à envoyer
create or replace function public.push_outbox_take()
returns setof public.push_outbox language plpgsql security definer set search_path = public as $$
begin
  perform public.push_collect();
  return query
    update push_outbox set sent_at = now()
     where id in (select id from push_outbox where sent_at is null and devices is null order by id limit 20 for update skip locked)
    returning *;
end $$;
revoke execute on function public.push_outbox_take() from public, anon, authenticated;
-- messages réservés à certains appareils : prise séparée, pour qu'une ancienne version de « notify » ne les envoie jamais à tout le monde
create or replace function public.push_outbox_take_targeted()
returns setof public.push_outbox language sql security definer set search_path = public as $$
  update push_outbox set sent_at = now()
   where id in (select id from push_outbox where sent_at is null and devices is not null order by id limit 20 for update skip locked)
  returning *;
$$;
revoke execute on function public.push_outbox_take_targeted() from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then
  grant execute on function public.push_outbox_take(), public.push_outbox_take_targeted() to service_role;
  grant select, delete on public.push_subscriptions to service_role;
end if; end $$;

-- Toutes les minutes (pg_cron) : s'il y a quelque chose à envoyer, appelle la fonction « notify »
create or replace function public.push_auto_tick() returns void
language plpgsql security definer set search_path = public, extensions as $$
declare c record;
begin
  begin perform public.cinema_auto_tick(false); exception when undefined_function then null; end; -- 🤖 pilote automatique du cinéma
  perform public.push_collect();
  if not exists (select 1 from push_outbox where sent_at is null) then return; end if;
  select * into c from push_auto_cfg;
  if c.url is null or c.url = '' then return; end if;
  perform net.http_post(url := c.url || '/functions/v1/notify',
    body := '{"mode":"auto"}'::jsonb,
    headers := jsonb_build_object('Content-Type', 'application/json', 'Authorization', 'Bearer ' || c.anon, 'apikey', c.anon));
end $$;
revoke execute on function public.push_auto_tick() from public, anon, authenticated;

-- Organiser : active / règle les notifications automatiques. Renvoie 'cron' si l'envoi
-- minute par minute est en place, sinon 'site' (envoi déclenché par les visites et la régie).
create or replace function public.push_auto_save(p_data jsonb, p_url text, p_anon text)
returns text language plpgsql volatile security definer set search_path = public as $$
declare v_on boolean := coalesce((p_data->>'on')::boolean, false); v_mode text := 'site';
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  if jsonb_typeof(coalesce(p_data->'kinds', '{}'::jsonb)) <> 'object' then raise exception 'INVALID'; end if;
  if p_url !~ '^https://[a-z0-9.-]+$' or length(p_anon) > 2000 then raise exception 'INVALID'; end if;
  -- à l'activation, on part de maintenant (pas de rattrapage de l'historique)
  if v_on and not coalesce((select (data->>'on')::boolean from settings where key = 'push_auto'), false) then
    insert into push_auto_cfg (id, url, anon, since) values (true, p_url, p_anon, now())
      on conflict (id) do update set url = excluded.url, anon = excluded.anon, since = now();
  else
    insert into push_auto_cfg (id, url, anon) values (true, p_url, p_anon)
      on conflict (id) do update set url = excluded.url, anon = excluded.anon;
  end if;
  insert into settings (key, data) values ('push_auto', jsonb_build_object('on', v_on, 'kinds', coalesce(p_data->'kinds', '{}'::jsonb)))
    on conflict (key) do update set data = excluded.data, updated_at = now();
  begin
    if v_on then
      perform cron.schedule('leone-push', '* * * * *', 'select public.push_auto_tick()');
      v_mode := 'cron';
    else
      perform cron.unschedule('leone-push');
    end if;
  exception when others then v_mode := 'site';
  end;
  return v_mode;
end $$;
revoke execute on function public.push_auto_save(jsonb, text, text) from public, anon;
grant execute on function public.push_auto_save(jsonb, text, text) to authenticated;

-- Préférences d'un abonné (catégories coupées) — idée « notifications à la carte »
create or replace function public.push_set_prefs(p_endpoint text, p_prefs jsonb)
returns boolean language sql volatile security definer set search_path = public as $$
  update push_subscriptions set prefs = case when jsonb_typeof(p_prefs) = 'object' then p_prefs else '{}'::jsonb end
   where endpoint = p_endpoint and length(p_prefs::text) < 1000
  returning true;
$$;
grant execute on function public.push_set_prefs(text, jsonb) to anon, authenticated;


-- =============================================================
-- 🎬 Cinéma : notes & avis des séances passées + historique
-- Une note (1 à 5 ⭐) par appareil et par séance, avec un petit avis facultatif et un pseudo facultatif.
-- Possible à partir du début de la séance et pendant 30 jours.
-- =============================================================
create table if not exists public.cinema_ratings (
  session_id  uuid not null references public.cinema_sessions(id) on delete cascade,
  device_hash text not null,
  stars       int  not null check (stars between 1 and 5),
  comment     text not null default '' check (length(comment) <= 280),
  name        text not null default '' check (length(name) <= 40),
  hidden      boolean not null default false,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  primary key (session_id, device_hash)
);
alter table public.cinema_ratings enable row level security;
drop policy if exists "cinema ratings admin" on public.cinema_ratings;
create policy "cinema ratings admin" on public.cinema_ratings for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.cinema_ratings from anon;

create or replace function public.cinema_rate(p_session uuid, p_device text, p_stars int, p_comment text, p_name text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; v_start timestamptz;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  select starts_at into v_start from cinema_sessions where id = p_session and status = 'scheduled';
  if v_start is null then raise exception 'NOT_FOUND'; end if;
  if v_start > now() then raise exception 'NOT_STARTED'; end if;
  if v_start < now() - interval '30 days' then raise exception 'CLOSED'; end if;
  dev := public.leone_hash(p_device);
  if p_stars is null or p_stars = 0 then
    delete from cinema_ratings where session_id = p_session and device_hash = dev;
  else
    if p_stars not between 1 and 5 then raise exception 'INVALID'; end if;
    insert into cinema_ratings (session_id, device_hash, stars, comment, name)
    values (p_session, dev, p_stars, left(trim(coalesce(p_comment, '')), 280), left(trim(coalesce(p_name, '')), 40))
    on conflict (session_id, device_hash) do update set stars = excluded.stars, comment = excluded.comment, name = excluded.name, updated_at = now();
  end if;
  return (select jsonb_build_object('avg', round(avg(stars)::numeric, 1), 'count', count(*)) from cinema_ratings where session_id = p_session and not hidden);
end;
$$;

create or replace function public.cinema_history(p_device text default null)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'starts_at' desc), '[]'::jsonb) from (
    select jsonb_build_object('id', s.id, 'title', s.title, 'year', s.year, 'poster', s.poster_url, 'genre', s.genre, 'kind', s.kind,
      'starts_at', s.starts_at, 'can_rate', s.starts_at > now() - interval '30 days',
      'avg', (select round(avg(r.stars)::numeric, 1) from cinema_ratings r where r.session_id = s.id and not r.hidden),
      'count', (select count(*) from cinema_ratings r where r.session_id = s.id and not r.hidden),
      'seats', (select coalesce(sum(b.seats), 0) from cinema_bookings b where b.session_id = s.id),
      'mine', (select jsonb_build_object('stars', r.stars, 'comment', r.comment, 'name', r.name) from cinema_ratings r
               where r.session_id = s.id and coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and r.device_hash = public.leone_hash(p_device)),
      'reviews', (select coalesce(jsonb_agg(jsonb_build_object('stars', r.stars, 'comment', r.comment, 'name', r.name) order by r.updated_at desc), '[]'::jsonb)
                  from (select * from cinema_ratings r where r.session_id = s.id and not r.hidden and r.comment <> '' order by r.updated_at desc limit 20) r)) x
    from cinema_sessions s
    where s.status = 'scheduled' and s.starts_at < now() and s.starts_at > now() - interval '18 months'
    order by s.starts_at desc limit 150) t;
$$;
grant execute on function public.cinema_rate(uuid, text, int, text, text) to anon, authenticated;
grant execute on function public.cinema_history(text) to anon, authenticated;

-- =============================================================
-- Lot 5 : outils d'organisation
-- =============================================================
-- 📋 Modèles d'événements (Organiser → Nouvel événement → « Partir d'un modèle »)
insert into public.settings (key, data) values ('event_templates', '{"list": []}'::jsonb) on conflict (key) do nothing;

-- 👀 Visites anonymes : un compteur par jour et par rubrique, sans aucune donnée personnelle
-- (ni adresse IP, ni identifiant d'appareil). Le site ne compte qu'une visite par rubrique et par jour et par appareil.
create table if not exists public.visits (
  day date not null default (now() at time zone 'Europe/Paris')::date,
  section text not null check (section ~ '^[a-z_]{1,20}$'),
  n int not null default 0,
  primary key (day, section)
);
alter table public.visits enable row level security;
drop policy if exists "visits admin" on public.visits;
create policy "visits admin" on public.visits for select using (public.is_admin());

create or replace function public.visit_hit(p_section text)
returns void language plpgsql volatile security definer set search_path = public as $$
declare v_s text := lower(coalesce(p_section, ''));
begin
  if v_s not in ('home', 'event', 'agenda', 'cinema', 'games', 'bets', 'infos', 'pot', 'inventory', 'gallery', 'ads', 'polls', 'guide', 'santa', 'werewolf', 'search', 'app', 'other', 'total',
    'play', 'vivre', 'laundry', 'kitchen', 'printer', 'toybox', 'imposter', 'soiree', 'hunt', 'ligue', 'ville', 'regles', 'salon', 'defis', 'table', 'terrain', 'concours', 'langues', 'dessin', 'histoire') then v_s := 'other'; end if;
  insert into visits (section, n) values (v_s, 1)
    on conflict (day, section) do update set n = least(visits.n + 1, 100000);
end $$;
grant execute on function public.visit_hit(text) to anon, authenticated;

create or replace function public.admin_visits(p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_days int := greatest(7, least(coalesce(p_days, 30), 366)); v_from date := (now() at time zone 'Europe/Paris')::date - (greatest(7, least(coalesce(p_days, 30), 366)) - 1);
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  return jsonb_build_object(
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d::date, 'n', coalesce(v.n, 0)) order by d), '[]'::jsonb)
             from generate_series(v_from, v_from + (v_days - 1), interval '1 day') d
             left join visits v on v.day = d::date and v.section = 'total'),
    'sections', (select coalesce(jsonb_agg(jsonb_build_object('section', section, 'n', n) order by n desc), '[]'::jsonb)
                 from (select section, sum(n)::int n from visits where day >= v_from and section <> 'total' group by section) x));
end $$;
revoke all on function public.admin_visits(int) from public, anon;
grant execute on function public.admin_visits(int) to authenticated;

-- 📜 Journal des actions de l'équipe : qui (identifiant d'équipe), quoi, quand. Visible par le propriétaire seulement.
-- Seules les actions faites avec un compte d'équipe connecté sont notées (pas celles des résidents). Gardé 180 jours.
create table if not exists public.admin_log (
  id bigserial primary key,
  at timestamptz not null default now(),
  actor text not null default '',
  op text not null,
  tbl text not null,
  label text not null default ''
);
create index if not exists admin_log_at on public.admin_log (at desc);
alter table public.admin_log enable row level security; -- aucune lecture directe : passer par admin_log_list()

create or replace function public.admin_log_trg()
returns trigger language plpgsql security definer set search_path = public, auth as $$
declare r jsonb; v_lbl text; v_actor text;
begin
  if auth.uid() is null then return null; end if;
  r := to_jsonb(coalesce(new, old));
  v_lbl := coalesce(nullif(r->>'title', ''), nullif(r->'data'->>'title', ''), nullif(r->>'name', ''), nullif(r->>'label', ''),
                    nullif(r->>'question', ''), nullif(r->>'key', ''), r->>'id', '');
  if tg_table_name = 'settings' then v_lbl := r->>'key'; end if; -- jamais le contenu des réglages (clés)
  select regexp_replace(coalesce(email::text, ''), '@leone\.local$', '') into v_actor from auth.users where id = auth.uid();
  insert into admin_log (actor, op, tbl, label) values (coalesce(v_actor, '?'), lower(tg_op), tg_table_name, left(v_lbl, 120));
  if random() < 0.02 then delete from admin_log where at < now() - interval '180 days'; end if;
  return null;
end $$;
revoke all on function public.admin_log_trg() from public, anon, authenticated;

do $$
declare t text;
begin
  foreach t in array array['events', 'announcements', 'guide_articles', 'pot_entries', 'inventory_groups', 'inventory_items', 'polls',
                           'settings', 'cinema_sessions', 'bets', 'quizzes', 'tournaments', 'challenges', 'event_photos', 'admins', 'game_masters'] loop
    if to_regclass('public.' || t) is not null then
      execute format('drop trigger if exists zz_admin_log on public.%I', t);
      execute format('create trigger zz_admin_log after insert or update or delete on public.%I for each row execute function public.admin_log_trg()', t);
    end if;
  end loop;
end $$;

create or replace function public.admin_log_list(p_limit int default 200)
returns setof public.admin_log language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  return query select * from admin_log order by at desc, id desc limit greatest(1, least(coalesce(p_limit, 200), 1000));
end $$;
revoke all on function public.admin_log_list(int) from public, anon;
grant execute on function public.admin_log_list(int) to authenticated;

-- 💾 Sauvegarde complète (propriétaire) : un fichier avec tout le contenu du site
-- (événements, réponses, infos, mode d'emploi, cagnotte, inventaire, sondages, idées, séances, pronos, quiz, tournois, défis).
-- Jamais : clés et mots de passe (réglages tmdb, régie), abonnements aux notifications, comptes.
-- Restauration : remet ce qui manque, sans rien écraser ni dupliquer.
create or replace function public.backup_tables() returns text[] language sql immutable as $$
  select array['events', 'responses', 'proposals', 'announcements', 'guide_articles', 'pot_entries', 'inventory_groups', 'inventory_items',
               'polls', 'cinema_sessions', 'bet_config', 'bets', 'quizzes', 'tournaments', 'challenges', 'settings'];
$$;

create or replace function public.admin_backup()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare t text; v jsonb; out jsonb := jsonb_build_object('app', 'leone', 'version', 1, 'at', now());
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  foreach t in array public.backup_tables() loop
    if to_regclass('public.' || t) is null then continue; end if;
    if t = 'settings' then
      select coalesce(jsonb_agg(to_jsonb(x)), '[]'::jsonb) into v from settings x where x.key not in ('tmdb', 'push');
    else
      execute format('select coalesce(jsonb_agg(to_jsonb(x)), ''[]''::jsonb) from public.%I x', t) into v;
    end if;
    out := out || jsonb_build_object(t, v);
  end loop;
  return out;
end $$;

create or replace function public.admin_restore(p_data jsonb)
returns jsonb language plpgsql volatile security definer set search_path = public as $$
declare t text; n int; res jsonb := '{}'::jsonb;
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  if coalesce(p_data->>'app', '') <> 'leone' then raise exception 'INVALID'; end if;
  foreach t in array public.backup_tables() loop  -- ordre : parents avant enfants
    if to_regclass('public.' || t) is null or jsonb_typeof(p_data->t) <> 'array' then continue; end if;
    if t = 'settings' then
      insert into settings select * from jsonb_populate_recordset(null::settings, p_data->t) x where x.key not in ('tmdb', 'push') on conflict do nothing;
    else
      execute format('insert into public.%I select * from jsonb_populate_recordset(null::public.%I, $1) on conflict do nothing', t, t) using p_data->t;
    end if;
    get diagnostics n = row_count;
    res := res || jsonb_build_object(t, n);
  end loop;
  return res;
end $$;
revoke all on function public.admin_backup() from public, anon;
revoke all on function public.admin_restore(jsonb) from public, anon;
grant execute on function public.admin_backup() to authenticated;
grant execute on function public.admin_restore(jsonb) to authenticated;

-- 🔒 Mes liens privés (Organiser, propriétaire seulement) : une liste par compte, que personne d'autre ne peut lire.
-- Aucun accès direct à la table ; absente du journal des actions et des deux sauvegardes.
create table if not exists public.my_links (
  user_id uuid primary key references auth.users(id) on delete cascade,
  data jsonb not null default '[]'::jsonb
);
alter table public.my_links enable row level security;
revoke all on public.my_links from anon, authenticated;
create or replace function public.my_links_get() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  return coalesce((select data from my_links where user_id = auth.uid()), '[]'::jsonb);
end $$;
create or replace function public.my_links_set(p_data jsonb) returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  if p_data is null or jsonb_typeof(p_data) <> 'array' or length(p_data::text) > 40000 then raise exception 'INVALID'; end if;
  insert into my_links (user_id, data) values (auth.uid(), p_data) on conflict (user_id) do update set data = excluded.data;
end $$;
revoke all on function public.my_links_get() from public, anon;
revoke all on function public.my_links_set(jsonb) from public, anon;
grant execute on function public.my_links_get() to authenticated;
grant execute on function public.my_links_set(jsonb) to authenticated;

-- 🏢 Voisins par étage (Organiser, propriétaire seulement) : plan de chaque étage et qui habite où.
-- Une ligne par compte et par étage : personne d'autre ne peut la lire, pas même un autre organisateur.
-- Aucun accès direct à la table ; absente du journal des actions et des deux sauvegardes.
create table if not exists public.floor_plans (
  user_id uuid not null references auth.users(id) on delete cascade,
  n smallint not null check (n between -5 and 60),
  flats jsonb not null default '[]'::jsonb,
  img text,
  primary key (user_id, n)
);
alter table public.floor_plans enable row level security;
revoke all on public.floor_plans from anon, authenticated;
create or replace function public.floors_get() returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('n', n, 'flats', flats, 'img', img is not null) order by n) from floor_plans where user_id = auth.uid()), '[]'::jsonb);
end $$;
create or replace function public.floor_img_get(p_n int) returns text language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  return (select img from floor_plans where user_id = auth.uid() and n = p_n);
end $$;
create or replace function public.floor_set(p_n int, p_flats jsonb) returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  if p_n is null or p_n not between -5 and 60 or p_flats is null or jsonb_typeof(p_flats) <> 'array' or length(p_flats::text) > 40000 then raise exception 'INVALID'; end if;
  insert into floor_plans (user_id, n, flats) values (auth.uid(), p_n, p_flats) on conflict (user_id, n) do update set flats = excluded.flats;
end $$;
create or replace function public.floor_img_set(p_n int, p_img text) returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  if p_img is not null and (length(p_img) > 3000000 or p_img !~ '^data:image/jpeg;base64,[A-Za-z0-9+/=]+$') then raise exception 'INVALID'; end if;
  update floor_plans set img = p_img where user_id = auth.uid() and n = p_n;
  if not found then raise exception 'NOT_FOUND'; end if;
end $$;
create or replace function public.floor_del(p_n int) returns void language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_owner() then raise exception 'FORBIDDEN'; end if;
  delete from floor_plans where user_id = auth.uid() and n = p_n;
end $$;
revoke all on function public.floors_get(), public.floor_img_get(int), public.floor_set(int, jsonb), public.floor_img_set(int, text), public.floor_del(int) from public, anon;
grant execute on function public.floors_get(), public.floor_img_get(int), public.floor_set(int, jsonb), public.floor_img_set(int, text), public.floor_del(int) to authenticated;

-- =============================================================
-- CINÉMA C1 : Mes films, rappel à 18 h le jour de la séance
-- =============================================================
alter table public.cinema_sessions add column if not exists reminded_day_at timestamptz;

-- 🍿 Mes films : séances où je viens, films vus, mes notes, mes envies (propositions que j'ai aimées)
create or replace function public.cinema_my_films(p_device text)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare dev text;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  return jsonb_build_object(
    'upcoming', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'title', s.title, 'starts_at', s.starts_at, 'poster', s.poster_url, 'seats', b.seats) order by s.starts_at), '[]'::jsonb)
                 from cinema_bookings b join cinema_sessions s on s.id = b.session_id
                 where b.device_hash = dev and s.status = 'scheduled' and s.starts_at + make_interval(mins => s.duration_min) > now()),
    'seen', (select coalesce(jsonb_agg(x order by x->>'starts_at' desc), '[]'::jsonb) from (
               select jsonb_build_object('id', s.id, 'title', s.title, 'year', s.year, 'genre', s.genre, 'starts_at', s.starts_at, 'poster', s.poster_url,
                        'stars', (select r.stars from cinema_ratings r where r.session_id = s.id and r.device_hash = dev),
                        'comment', (select r.comment from cinema_ratings r where r.session_id = s.id and r.device_hash = dev)) x
               from cinema_sessions s
               where s.status = 'scheduled' and s.starts_at < now()
                 and (exists (select 1 from cinema_bookings b where b.session_id = s.id and b.device_hash = dev)
                      or exists (select 1 from cinema_ratings r where r.session_id = s.id and r.device_hash = dev))) t),
    'wish', (select coalesce(jsonb_agg(jsonb_build_object('id', g.id, 'title', g.title, 'year', g.year, 'poster', g.poster, 'status', g.status,
                        'votes', (select count(*) from cinema_suggestion_votes v2 where v2.suggestion_id = g.id)) order by g.created_at desc), '[]'::jsonb)
             from cinema_suggestions g
             where g.status <> 'rejected' and (g.device_hash = dev or exists (select 1 from cinema_suggestion_votes v where v.suggestion_id = g.id and v.device_hash = dev))));
end $$;
grant execute on function public.cinema_my_films(text) to anon, authenticated;

-- 🕕 Rappel à 18 h (heure de Paris) le jour d'une séance du soir, pour ceux qui ont cliqué « Je viens »
create or replace function public.cinema_reminders_day(p_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare out jsonb; v_now timestamp := now() at time zone 'Europe/Paris';
begin
  if p_key is null or length(p_key) < 32 or not exists (select 1 from cinema_regie where key_hash = public.leone_hash('regie:' || p_key)) then
    raise exception 'AUTH';
  end if;
  if extract(hour from v_now) < 18 or extract(hour from v_now) >= 21 then return '[]'::jsonb; end if;
  with due as (
    update cinema_sessions set reminded_day_at = now()
     where status = 'scheduled' and reminded_day_at is null
       and (starts_at at time zone 'Europe/Paris')::date = v_now::date
       and starts_at > now() + interval '75 minutes'
    returning id, title, starts_at)
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'title', d.title, 'starts_at', d.starts_at,
           'devices', (select coalesce(jsonb_agg(b.device_hash), '[]'::jsonb) from cinema_bookings b where b.session_id = d.id))), '[]'::jsonb)
    into out from due d;
  return out;
end $$;
revoke all on function public.cinema_reminders_day(text) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.cinema_reminders_day(text) to service_role; end if; end $$;

-- =============================================================
-- CINÉMA C2 : pilote automatique (vote du film du mois, soirées à thème), cycles, fiche TMDB des séances
-- =============================================================
alter table public.cinema_sessions add column if not exists tmdb_id int;
alter table public.cinema_sessions add column if not exists media text not null default 'movie';
alter table public.cinema_polls add column if not exists auto_key text;
create unique index if not exists cinema_polls_auto_key on public.cinema_polls (auto_key) where auto_key is not null;

-- la séance gagnante d'un vote garde la fiche TMDB (pour vérifier la plateforme la veille)
create or replace function public.cinema_poll_tmdb_trg() returns trigger language plpgsql security definer set search_path = public as $$
declare c jsonb;
begin
  if new.session_id is not null and new.winner is not null and (old.session_id is distinct from new.session_id) then
    c := new.candidates -> new.winner;
    if (c->>'tmdb') ~ '^\d{1,9}$' then
      update cinema_sessions set tmdb_id = (c->>'tmdb')::int, media = case when c->>'media' = 'tv' then 'tv' else 'movie' end where id = new.session_id;
    end if;
  end if;
  return new;
end $$;
drop trigger if exists cinema_poll_tmdb on public.cinema_polls;
create trigger cinema_poll_tmdb after update on public.cinema_polls for each row execute function public.cinema_poll_tmdb_trg();

-- 🎞️ Cycles / festivals (« Mois Pixar », « Marvel dans l'ordre »…)
create table if not exists public.cinema_cycles (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (length(title) between 1 and 80),
  emoji       text not null default '🎞️' check (length(emoji) <= 16),
  description text not null default '' check (length(description) <= 400),
  created_at  timestamptz not null default now()
);
alter table public.cinema_cycles enable row level security;
drop policy if exists "cinema cycles read" on public.cinema_cycles;
drop policy if exists "cinema cycles admin" on public.cinema_cycles;
create policy "cinema cycles read" on public.cinema_cycles for select using (true);
create policy "cinema cycles admin" on public.cinema_cycles for all using (public.is_admin()) with check (public.is_admin());
grant select on public.cinema_cycles to anon, authenticated;
alter table public.cinema_sessions add column if not exists cycle_id uuid references public.cinema_cycles(id) on delete set null;

-- cycles avec leurs séances, ce que j'ai vu, et le badge « cycle complet »
create or replace function public.cinema_cycles_public(p_device text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(x order by x->>'last' desc), '[]'::jsonb) from (
    select jsonb_build_object('id', cy.id, 'title', cy.title, 'emoji', cy.emoji, 'description', cy.description,
      'sessions', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'title', s.title, 'year', s.year, 'starts_at', s.starts_at, 'poster', s.poster_url,
                      'seen', s.starts_at < now() and coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$'
                              and (exists (select 1 from cinema_bookings b where b.session_id = s.id and b.device_hash = public.leone_hash(p_device))
                                   or exists (select 1 from cinema_ratings r where r.session_id = s.id and r.device_hash = public.leone_hash(p_device))))
                    order by s.starts_at), '[]'::jsonb)
                   from cinema_sessions s where s.cycle_id = cy.id and s.status = 'scheduled'),
      'last', (select max(s.starts_at) from cinema_sessions s where s.cycle_id = cy.id and s.status = 'scheduled')) x
    from cinema_cycles cy
    where exists (select 1 from cinema_sessions s where s.cycle_id = cy.id and s.status = 'scheduled' and s.starts_at > now() - interval '12 months')) t;
$$;
grant execute on function public.cinema_cycles_public(text) to anon, authenticated;

-- 🤖 Réglages du pilote automatique (Organiser → Cinéma)
insert into public.settings (key, data) values ('cinema_auto',
  '{"vote": {"on": false, "nth": 1, "weekday": 5, "time": "20:30", "cands": 4, "from_day": 10}, "themes": {"on": false, "halloween": true, "noel": true, "valentin": true, "musique": true}}'::jsonb)
  on conflict (key) do nothing;

-- sélections des soirées à thème (proposées au vote 30 jours avant)
create or replace function public.cinema_theme_list() returns jsonb language sql immutable as $$
  select '{
    "halloween": {"md": "10-31", "title": "🎃 Soirée Halloween : quel film ?", "c": [
      {"title": "L''Étrange Noël de monsieur Jack", "year": 1993, "runtime": 76, "genre": "Animation · Fantastique", "age": "tp", "platform": "disney"},
      {"title": "Coco", "year": 2017, "runtime": 105, "genre": "Animation · Famille", "age": "tp", "platform": "disney"},
      {"title": "Hôtel Transylvanie", "year": 2012, "runtime": 91, "genre": "Animation · Comédie", "age": "tp", "platform": "netflix"},
      {"title": "Beetlejuice", "year": 1988, "runtime": 92, "genre": "Comédie · Fantastique", "age": "10", "platform": "other"}]},
    "noel": {"md": "12-20", "title": "🎄 Soirée de Noël : quel film ?", "c": [
      {"title": "Maman, j''ai raté l''avion !", "year": 1990, "runtime": 103, "genre": "Comédie · Famille", "age": "tp", "platform": "disney"},
      {"title": "Le Pôle express", "year": 2004, "runtime": 100, "genre": "Animation · Aventure", "age": "tp", "platform": "other"},
      {"title": "Klaus", "year": 2019, "runtime": 96, "genre": "Animation · Comédie", "age": "tp", "platform": "netflix"},
      {"title": "Elfe", "year": 2003, "runtime": 97, "genre": "Comédie · Famille", "age": "tp", "platform": "other"}]},
    "valentin": {"md": "02-14", "title": "💘 Saint-Valentin : quel film ?", "c": [
      {"title": "Le Fabuleux Destin d''Amélie Poulain", "year": 2001, "runtime": 122, "genre": "Comédie · Romance", "age": "tp", "platform": "other"},
      {"title": "Coup de foudre à Notting Hill", "year": 1999, "runtime": 124, "genre": "Comédie · Romance", "age": "tp", "platform": "other"},
      {"title": "La La Land", "year": 2016, "runtime": 128, "genre": "Comédie musicale · Romance", "age": "tp", "platform": "other"},
      {"title": "Love Actually", "year": 2003, "runtime": 135, "genre": "Comédie · Romance", "age": "tp", "platform": "other"}]},
    "musique": {"md": "06-21", "title": "🎶 Fête de la musique : quel film ?", "c": [
      {"title": "Bohemian Rhapsody", "year": 2018, "runtime": 134, "genre": "Biopic · Musique", "age": "tp", "platform": "disney"},
      {"title": "Mamma Mia !", "year": 2008, "runtime": 108, "genre": "Comédie musicale", "age": "tp", "platform": "other"},
      {"title": "Tous en scène", "year": 2016, "runtime": 108, "genre": "Animation · Musique", "age": "tp", "platform": "netflix"},
      {"title": "Rocketman", "year": 2019, "runtime": 121, "genre": "Biopic · Musique", "age": "12", "platform": "other"}]}
  }'::jsonb;
$$;

-- n-ième jour de semaine d'un mois (weekday : 1 = lundi … 7 = dimanche ; nth 5 = le dernier)
create or replace function public.leone_nth_weekday(p_month date, p_nth int, p_weekday int) returns date language plpgsql immutable as $$
declare d date := date_trunc('month', p_month)::date; last date := (date_trunc('month', p_month) + interval '1 month - 1 day')::date;
begin
  if p_nth >= 5 then
    d := last; while extract(isodow from d) <> p_weekday loop d := d - 1; end loop; return d;
  end if;
  while extract(isodow from d) <> p_weekday loop d := d + 1; end loop;
  return d + 7 * (greatest(p_nth, 1) - 1);
end $$;

-- Le moteur : crée tout seul le vote du film du mois suivant et les votes des soirées à thème.
-- Sans risque : appelé souvent (visites, régie, tâche minute), il ne crée jamais deux fois la même chose.
create or replace function public.cinema_auto_tick(p_force boolean default false)
returns int language plpgsql volatile security definer set search_path = public as $$
declare cfg jsonb; v jsonb; th jsonb; k text; t jsonb; n int := 0; rc int; v_now timestamp := now() at time zone 'Europe/Paris';
  m date; slot timestamptz; cands jsonb; akey text; months text[] := array['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
  d date; hh int; mm int;
begin
  if not pg_try_advisory_xact_lock(424243) then return 0; end if;
  select st.data into cfg from settings st where st.key = 'cinema_auto';
  if cfg is null then return 0; end if;
  -- 🗳️ film du mois
  v := cfg->'vote';
  if coalesce((v->>'on')::boolean, false) and (p_force or extract(day from v_now) >= coalesce((v->>'from_day')::int, 10)) then
    m := (date_trunc('month', v_now) + interval '1 month')::date;
    akey := 'month:' || to_char(m, 'YYYY-MM');
    if not exists (select 1 from cinema_polls where auto_key = akey) then
      hh := coalesce(nullif(split_part(v->>'time', ':', 1), '')::int, 20); mm := coalesce(nullif(split_part(v->>'time', ':', 2), '')::int, 30);
      d := public.leone_nth_weekday(m, coalesce((v->>'nth')::int, 1), coalesce((v->>'weekday')::int, 5));
      slot := (d + make_time(least(23, greatest(0, hh)), least(59, greatest(0, mm)), 0)) at time zone 'Europe/Paris';
      select coalesce(jsonb_agg(x), '[]'::jsonb) into cands from (
        select jsonb_build_object('title', g.title, 'year', g.year, 'runtime', coalesce(g.runtime, 120), 'overview', g.overview, 'poster', g.poster,
                                  'tmdb', g.tmdb_id, 'media', g.media, 'age', 'tp', 'genre', '') x
        from cinema_suggestions g where g.status = 'new' and g.media = 'movie'
        order by (select count(*) from cinema_suggestion_votes sv where sv.suggestion_id = g.id) desc, g.created_at
        limit least(4, greatest(2, coalesce((v->>'cands')::int, 4)))) z;
      if jsonb_array_length(cands) >= 2 and slot > now() + interval '4 days' then
        insert into cinema_polls (title, slot, closes_at, candidates, auto_key)
        values ('🏆 Film du mois de ' || months[extract(month from m)::int], slot, slot - interval '3 days', cands, akey)
        on conflict do nothing;
        n := n + 1;
      end if;
    end if;
  end if;
  -- 🎃🎄💘🎶 soirées à thème : vote ouvert 30 jours avant, fermé 3 jours avant
  th := cfg->'themes';
  if coalesce((th->>'on')::boolean, false) then
    for k, t in select * from jsonb_each(public.cinema_theme_list()) loop
      if coalesce((th->>k)::boolean, true) is false then continue; end if;
      d := make_date(extract(year from v_now)::int, split_part(t->>'md', '-', 1)::int, split_part(t->>'md', '-', 2)::int);
      if d < v_now::date then d := (d + interval '1 year')::date; end if;
      if d - v_now::date > 30 or d - v_now::date < 6 then continue; end if;
      akey := 'theme:' || k || ':' || extract(year from d);
      if exists (select 1 from cinema_polls where auto_key = akey) then continue; end if;
      slot := (d + time '20:30') at time zone 'Europe/Paris';
      insert into cinema_polls (title, slot, closes_at, candidates, auto_key)
      values (t->>'title', slot, slot - interval '3 days', t->'c', akey) on conflict do nothing;
      n := n + 1;
    end loop;
  end if;
  -- 🔊 VF ou VOSTFR selon les langues des spectateurs (dans les 3 h avant la séance) : VOSTFR dès qu'1 spectateur sur 4 ne parle pas français
  if coalesce((cfg->'vo'->>'on')::boolean, false) then
    with x as (select b.session_id, sum(b.seats) tot, coalesce(sum(b.seats) filter (where b.lang not in ('fr', 'gcf')), 0) other
               from cinema_bookings b where b.lang <> '' group by b.session_id)
    update cinema_sessions s set audio = case when x.other * 4 >= x.tot then 'vostfr' else 'vf' end
    from x where x.session_id = s.id and s.status = 'scheduled' and s.audio <> 'vo' and x.tot > 0
      and s.starts_at between now() and now() + interval '3 hours'
      and s.audio <> case when x.other * 4 >= x.tot then 'vostfr' else 'vf' end;
    get diagnostics rc = row_count; n := n + rc;
  end if;
  return n;
end $$;
revoke all on function public.cinema_auto_tick(boolean) from public, anon, authenticated;

-- Organiser : « Lancer maintenant » (crée tout de suite le vote du mois prochain s'il manque)
create or replace function public.cinema_auto_run()
returns int language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  return public.cinema_auto_tick(true);
end $$;
revoke all on function public.cinema_auto_run() from public, anon;
grant execute on function public.cinema_auto_run() to authenticated;

-- =============================================================
-- 🍿 CINÉMA EN DIRECT : commandes à la buvette et réactions à l'écran
-- =============================================================
-- Buvette : pendant la séance (30 min avant → fin), un spectateur commande depuis son téléphone ;
-- la régie (Organiser → Régie) voit la commande et la marque « servie ». Gratuit, entre voisins.
create table if not exists public.cinema_orders (
  id          uuid primary key default gen_random_uuid(),
  session_id  uuid not null references public.cinema_sessions(id) on delete cascade,
  device_hash text not null,
  name        text not null default '' check (length(name) <= 40),
  items       text not null check (length(items) between 1 and 120),
  status      text not null default 'new' check (status in ('new', 'done', 'cancelled')),
  created_at  timestamptz not null default now(),
  done_at     timestamptz
);
create index if not exists cinema_orders_session on public.cinema_orders (session_id, created_at);
alter table public.cinema_orders enable row level security;
drop policy if exists "cinema orders admin" on public.cinema_orders;
create policy "cinema orders admin" on public.cinema_orders for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.cinema_orders from anon;

-- Erreurs : INVALID, NOT_FOUND, CLOSED, RATE_LIMIT
create or replace function public.cinema_order(p_session uuid, p_device text, p_name text, p_items text)
returns uuid language plpgsql volatile security definer set search_path = public as $$
declare s cinema_sessions; dev text; it text := regexp_replace(trim(coalesce(p_items, '')), '\s+', ' ', 'g'); nm text := left(regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'), 40); rid uuid;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or length(it) not between 1 and 120 then raise exception 'INVALID'; end if;
  select * into s from cinema_sessions where id = p_session and status = 'scheduled';
  if s.id is null then raise exception 'NOT_FOUND'; end if;
  if now() < s.starts_at - interval '30 minutes' or now() > s.starts_at + make_interval(mins => s.duration_min) then raise exception 'CLOSED'; end if;
  dev := public.leone_hash(p_device);
  if (select count(*) from cinema_orders where session_id = s.id and device_hash = dev and status = 'new') >= 3
     or (select count(*) from cinema_orders where device_hash = dev and created_at > now() - interval '1 hour') >= 10 then raise exception 'RATE_LIMIT'; end if;
  insert into cinema_orders (session_id, device_hash, name, items) values (s.id, dev, nm, it) returning id into rid;
  delete from cinema_orders where created_at < now() - interval '30 days';
  return rid;
end $$;
create or replace function public.cinema_order_cancel(p_id uuid, p_device text)
returns boolean language plpgsql volatile security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  update cinema_orders set status = 'cancelled' where id = p_id and device_hash = public.leone_hash(p_device) and status = 'new';
  return found;
end $$;
-- mes commandes d'une séance (et leur état)
create or replace function public.cinema_my_orders(p_session uuid, p_device text)
returns jsonb language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', o.id, 'items', o.items, 'status', o.status, 'at', o.created_at) order by o.created_at), '[]'::jsonb)
  from cinema_orders o where o.session_id = p_session and p_device ~ '^[0-9a-f]{32,128}$' and o.device_hash = public.leone_hash(p_device) and o.status <> 'cancelled';
$$;
-- régie : les commandes de la séance + la marquer servie
create or replace function public.cinema_orders_admin(p_session uuid)
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'name', o.name, 'items', o.items, 'status', o.status, 'at', o.created_at) order by o.status = 'done', o.created_at)
    from cinema_orders o where o.session_id = p_session and o.status <> 'cancelled'), '[]'::jsonb);
end $$;
create or replace function public.cinema_order_set(p_id uuid, p_status text)
returns boolean language plpgsql volatile security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  if p_status not in ('new', 'done', 'cancelled') then raise exception 'INVALID'; end if;
  update cinema_orders set status = p_status, done_at = case when p_status = 'done' then now() end where id = p_id;
  return found;
end $$;

-- Réactions : des émojis envoyés depuis les téléphones s'envolent sur l'écran de la salle
-- (1 h avant → 15 min après la séance). Désactivables : Organiser → Cinéma → Avant-séance.
create table if not exists public.cinema_reactions (
  id          bigserial primary key,
  session_id  uuid not null references public.cinema_sessions(id) on delete cascade,
  emoji       text not null,
  device_hash text not null,
  created_at  timestamptz not null default now()
);
create index if not exists cinema_reactions_session on public.cinema_reactions (session_id, id);
alter table public.cinema_reactions enable row level security;
revoke all on public.cinema_reactions from anon;

create or replace function public.cinema_react(p_session uuid, p_device text, p_emoji text)
returns boolean language plpgsql volatile security definer set search_path = public as $$
declare s cinema_sessions; dev text;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or p_emoji is null or p_emoji not in ('👏', '😂', '😱', '❤️', '🔥', '🍿', '😢', '🤯') then raise exception 'INVALID'; end if;
  if (select st.data->>'reactions' from settings st where st.key = 'cinema') = 'false' then raise exception 'CLOSED'; end if;
  select * into s from cinema_sessions where id = p_session and status = 'scheduled';
  if s.id is null then raise exception 'NOT_FOUND'; end if;
  if now() < s.starts_at - interval '1 hour' or now() > s.starts_at + make_interval(mins => s.duration_min) + interval '15 minutes' then raise exception 'CLOSED'; end if;
  dev := public.leone_hash(p_device);
  if (select count(*) from cinema_reactions where device_hash = dev and created_at > now() - interval '10 seconds') >= 4 then raise exception 'RATE_LIMIT'; end if;
  insert into cinema_reactions (session_id, emoji, device_hash) values (s.id, p_emoji, dev);
  if random() < 0.05 then delete from cinema_reactions where created_at < now() - interval '1 day'; end if;
  return true;
end $$;
-- l'écran demande les réactions arrivées depuis la dernière fois (et le total par émoji)
create or replace function public.cinema_reactions_since(p_session uuid, p_after bigint default 0)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'last', coalesce((select max(id) from cinema_reactions where session_id = p_session), 0),
    'list', coalesce((select jsonb_agg(z.emoji order by z.id) from (select id, emoji from cinema_reactions where session_id = p_session and id > coalesce(p_after, 0) order by id desc limit 40) z), '[]'::jsonb),
    'counts', coalesce((select jsonb_object_agg(c.emoji, c.n) from (select emoji, count(*) n from cinema_reactions where session_id = p_session group by emoji) c), '{}'::jsonb),
    'on', coalesce((select st.data->>'reactions' from settings st where st.key = 'cinema'), 'true') <> 'false');
$$;

do $$
declare f text;
begin
  foreach f in array array['cinema_order(uuid, text, text, text)', 'cinema_order_cancel(uuid, text)', 'cinema_my_orders(uuid, text)',
    'cinema_react(uuid, text, text)', 'cinema_reactions_since(uuid, bigint)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
  foreach f in array array['cinema_orders_admin(uuid)', 'cinema_order_set(uuid, text)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- =============================================================
-- 📊 CINÉMA : sondage du lendemain, chiffres de la salle, critique de la semaine
-- =============================================================
alter table public.cinema_sessions add column if not exists surveyed_at timestamptz;
-- Sondage du lendemain (appelé par la régie via « notify ») : entre 10 h et 20 h, pour les séances d'hier,
-- les spectateurs qui n'ont pas encore noté le film reçoivent « Tu as aimé ? Note-le » (une seule fois).
create or replace function public.cinema_survey_due(p_key text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare out jsonb; v_now timestamp := now() at time zone 'Europe/Paris';
begin
  if p_key is null or length(p_key) < 32 or not exists (select 1 from cinema_regie where key_hash = public.leone_hash('regie:' || p_key)) then
    raise exception 'AUTH';
  end if;
  if extract(hour from v_now) < 10 or extract(hour from v_now) >= 20 then return '[]'::jsonb; end if;
  with due as (
    update cinema_sessions set surveyed_at = now()
     where status = 'scheduled' and surveyed_at is null
       and (starts_at at time zone 'Europe/Paris')::date = v_now::date - 1
       and starts_at + make_interval(mins => duration_min) < now()
    returning id, title, starts_at)
  select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'title', d.title, 'starts_at', d.starts_at,
           'devices', (select coalesce(jsonb_agg(b.device_hash), '[]'::jsonb) from cinema_bookings b
                        where b.session_id = d.id and not exists (select 1 from cinema_ratings r where r.session_id = d.id and r.device_hash = b.device_hash)))), '[]'::jsonb)
    into out from due d;
  return out;
end $$;
revoke all on function public.cinema_survey_due(text) from public, anon, authenticated;
do $$ begin if exists (select 1 from pg_roles where rolname = 'service_role') then grant execute on function public.cinema_survey_due(text) to service_role; end if; end $$;

-- Les chiffres de la salle (publics, sans aucun nom) : année en cours + depuis le début
create or replace function public.cinema_stats_public()
returns jsonb language sql stable security definer set search_path = public as $$
  with past as (
    select s.*, (select coalesce(sum(b.seats), 0) from cinema_bookings b where b.session_id = s.id) seats,
           (select round(avg(r.stars)::numeric, 1) from cinema_ratings r where r.session_id = s.id and not r.hidden) avg,
           (select count(*) from cinema_ratings r where r.session_id = s.id and not r.hidden) n
    from cinema_sessions s where s.status = 'scheduled' and s.starts_at < now() and s.starts_at > now() - interval '18 months'),
  yr as (select * from past where date_trunc('year', starts_at at time zone 'Europe/Paris') = date_trunc('year', now() at time zone 'Europe/Paris'))
  select jsonb_build_object(
    'year', extract(year from now() at time zone 'Europe/Paris')::int,
    'sessions', (select count(*) from yr), 'viewers', (select coalesce(sum(seats), 0) from yr),
    'ratings', (select coalesce(sum(n), 0) from yr), 'avg', (select round(avg(r.stars)::numeric, 1) from cinema_ratings r join yr on yr.id = r.session_id where not r.hidden),
    'minutes', (select coalesce(sum(duration_min), 0) from yr),
    'top', (select coalesce(jsonb_agg(jsonb_build_object('title', title, 'avg', avg, 'n', n) order by avg desc, n desc), '[]'::jsonb)
            from (select title, avg, n from yr where n >= 2 order by avg desc, n desc limit 3) z),
    'crowd', (select jsonb_build_object('title', title, 'seats', seats) from yr where seats > 0 order by seats desc limit 1),
    'genres', (select coalesce(jsonb_agg(jsonb_build_object('g', g, 'n', c) order by c desc), '[]'::jsonb)
               from (select trim(x) g, count(*) c from yr, regexp_split_to_table(genre, '\s*[·,/]\s*') x where trim(x) <> '' group by trim(x) order by c desc limit 4) z),
    'weekday', (select extract(isodow from starts_at at time zone 'Europe/Paris')::int from yr group by 1 order by sum(seats) desc, count(*) desc limit 1));
$$;

-- ✍️ La critique de la semaine : le plus bel avis des 7 derniers jours (4 ★ ou plus, avec un commentaire)
create or replace function public.cinema_review_week()
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object('title', s.title, 'poster', s.poster_url, 'stars', r.stars, 'comment', r.comment, 'name', r.name)
  from cinema_ratings r join cinema_sessions s on s.id = r.session_id
  where not r.hidden and r.stars >= 4 and length(r.comment) >= 15 and r.updated_at > now() - interval '7 days'
  order by r.stars desc, length(r.comment) desc, r.updated_at desc limit 1;
$$;
do $$
declare f text;
begin
  foreach f in array array['cinema_stats_public()', 'cinema_review_week()'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- =====================================================================
-- Cinéma : ⚽ matchs de foot (deux équipes avec leur logo, compétition, chaîne)
-- teams = { home: { name, badge }, away: { name, badge }, comp, channel } — logos TheSportsDB ou Wikimedia uniquement
-- =====================================================================
alter table public.cinema_sessions add column if not exists teams jsonb not null default '{}'::jsonb;
create or replace function public.leone_valid_teams(t jsonb)
returns boolean language sql immutable as $$
  select jsonb_typeof(t) = 'object' and (t = '{}'::jsonb or (
    jsonb_typeof(t->'home') = 'object' and jsonb_typeof(t->'away') = 'object'
    and length(trim(coalesce(t->'home'->>'name', ''))) between 1 and 60 and length(trim(coalesce(t->'away'->>'name', ''))) between 1 and 60
    and coalesce(t->'home'->>'badge', '') ~ '^(|https://((www\.|r2\.)?thesportsdb\.com|upload\.wikimedia\.org)/[^\s"<>'']+)$' and length(coalesce(t->'home'->>'badge', '')) <= 500
    and coalesce(t->'away'->>'badge', '') ~ '^(|https://((www\.|r2\.)?thesportsdb\.com|upload\.wikimedia\.org)/[^\s"<>'']+)$' and length(coalesce(t->'away'->>'badge', '')) <= 500
    and length(coalesce(t->>'comp', '')) <= 60 and length(coalesce(t->>'channel', '')) <= 40));
$$;
alter table public.cinema_sessions drop constraint if exists cinema_sessions_teams_check;
alter table public.cinema_sessions add constraint cinema_sessions_teams_check check (public.leone_valid_teams(teams));

-- ⚽ recherche des équipes et de leur logo PAR LA BASE (le navigateur ne peut pas appeler TheSportsDB directement).
-- Utilise l'extension « http » de Supabase ; résultats gardés 7 jours ; 30 nouvelles recherches / heure / connexion.
do $$ begin create extension if not exists http with schema extensions; exception when others then raise notice 'http indisponible : %', sqlerrm; end $$;
create table if not exists public.sports_team_cache (
  q text primary key, data jsonb not null default '[]'::jsonb, ip_hash text, at timestamptz not null default now()
);
alter table public.sports_team_cache enable row level security;
revoke all on public.sports_team_cache from anon, authenticated;
create or replace function public.sports_search_teams(p_q text)
returns jsonb language plpgsql security definer set search_path = public, extensions as $$
declare qq text := lower(regexp_replace(trim(coalesce(p_q, '')), '\s+', ' ', 'g')); iph text := public.leone_client_ip_hash();
  k text; r record; j jsonb; res jsonb;
begin
  if length(qq) not between 2 and 40 then raise exception 'INVALID'; end if;
  select data into res from sports_team_cache where sports_team_cache.q = qq and at > now() - interval '7 days';
  if found then return res; end if;
  if iph is not null and (select count(*) from sports_team_cache where ip_hash = iph and at > now() - interval '1 hour') >= 30 then raise exception 'RATE_LIMIT'; end if;
  begin perform http_set_curlopt('CURLOPT_TIMEOUT', '6'); exception when others then null; end;
  foreach k in array array['123', '3'] loop
    begin
      select * into r from http_get('https://www.thesportsdb.com/api/v1/json/' || k || '/searchteams.php?t=' || urlencode(qq));
      if r.status = 200 and r.content is not null then j := r.content::jsonb; exit; end if;
    exception when others then j := null;
    end;
  end loop;
  if j is null then raise exception 'NETWORK'; end if;
  select coalesce(jsonb_agg(x), '[]'::jsonb) into res from (
    select jsonb_build_object('name', left(t->>'strTeam', 60), 'league', coalesce(t->>'strLeague', ''), 'country', coalesce(t->>'strCountry', ''),
                              'badge', coalesce(nullif(t->>'strBadge', ''), t->>'strTeamBadge', '')) as x
    from jsonb_array_elements(case when jsonb_typeof(j->'teams') = 'array' then j->'teams' else '[]'::jsonb end) t
    where coalesce(t->>'strSport', 'Soccer') = 'Soccer' and coalesce(t->>'strTeam', '') <> '' limit 8) s;
  insert into sports_team_cache (q, data, ip_hash, at) values (qq, res, iph, now())
    on conflict (q) do update set data = excluded.data, ip_hash = excluded.ip_hash, at = excluded.at;
  return res;
end;
$$;
revoke all on function public.sports_search_teams(text) from public;
grant execute on function public.sports_search_teams(text) to anon, authenticated;

-- un voisin programme un match (mêmes règles qu'un film : créneau libre, 3 séances à venir max par appareil)
create or replace function public.cinema_program_match(p_device text, p_home text, p_home_badge text, p_away text, p_away_badge text,
  p_comp text, p_channel text, p_start timestamptz, p_duration int, p_name text)
returns uuid language plpgsql security definer set search_path = public as $$
declare dev text; sid uuid; iph text := public.leone_client_ip_hash(); dur int := case when p_duration between 60 and 240 then p_duration else 120 end;
  h text := left(regexp_replace(trim(coalesce(p_home, '')), '\s+', ' ', 'g'), 60); a text := left(regexp_replace(trim(coalesce(p_away, '')), '\s+', ' ', 'g'), 60);
  t jsonb;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or h = '' or a = ''
     or p_start is null or p_start < now() + interval '10 minutes' or p_start > now() + interval '120 days' then raise exception 'INVALID'; end if;
  t := jsonb_build_object('home', jsonb_build_object('name', h, 'badge', coalesce(p_home_badge, '')),
                          'away', jsonb_build_object('name', a, 'badge', coalesce(p_away_badge, '')),
                          'comp', left(trim(coalesce(p_comp, '')), 60), 'channel', left(trim(coalesce(p_channel, '')), 40));
  if not public.leone_valid_teams(t) then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  if exists (select 1 from cinema_sessions s where s.status = 'scheduled'
               and tstzrange(s.starts_at - make_interval(mins => s.preshow_min), s.starts_at + make_interval(mins => s.duration_min))
                   && tstzrange(p_start - interval '15 minutes', p_start + make_interval(mins => dur)))
     or exists (select 1 from cinema_room_requests r where r.status = 'approved'
               and tstzrange(r.starts_at, r.ends_at) && tstzrange(p_start - interval '15 minutes', p_start + make_interval(mins => dur))) then
    raise exception 'BUSY';
  end if;
  if (select count(*) from cinema_session_owners o join cinema_sessions s on s.id = o.session_id
       where o.device_hash = dev and s.status = 'scheduled' and s.starts_at > now()) >= 3 then raise exception 'LIMIT'; end if;
  if iph is not null and (select count(*) from cinema_session_owners where ip_hash = iph and created_at > now() - interval '1 day') >= 8 then raise exception 'RATE_LIMIT'; end if;
  insert into cinema_sessions (title, duration_min, genre, age, synopsis, platform, starts_at, preshow_min, kind, audio, host_name, capacity, teams)
  values (left(h || ' – ' || a, 120), dur, left(coalesce(nullif(t->>'comp', ''), 'Football'), 60), 'tp', '', 'other', p_start, 15, 'match', 'vf',
          left(regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g'), 40), 0, t)
  returning id into sid;
  insert into cinema_session_owners (session_id, device_hash, ip_hash) values (sid, dev, iph);
  return sid;
end;
$$;
revoke all on function public.cinema_program_match(text, text, text, text, text, text, text, timestamptz, int, text) from public;
grant execute on function public.cinema_program_match(text, text, text, text, text, text, text, timestamptz, int, text) to anon, authenticated;

-- -------------------------------------------------------------
-- Donner les droits PROPRIÉTAIRE (une seule fois, pour ton propre compte).
-- Ensuite, crée les admins délégués et maîtres du jeu directement dans Organiser → 👥 Équipe.
-- 1. Authentication > Users > Add user (email + mot de passe)
-- 2. Exécuter, en remplaçant l'email :
--    insert into public.admins (user_id)
--    select id from auth.users where email = 'organisateur@exemple.fr'
--    on conflict do nothing;
-- Maître du jeu (accès à Organiser → Paris & pronos uniquement) : même chose avec game_masters :
--    insert into public.game_masters (user_id)
--    select id from auth.users where email = 'maitre-du-jeu@exemple.fr'
--    on conflict do nothing;
-- Pense à désactiver les inscriptions publiques :
--    Authentication > Providers > Email > "Allow new users to sign up" = off
-- -------------------------------------------------------------

-- =============================================================
-- 🖨️ IMPRIMANTE CANON PIXMA TS4150i — état en direct + alertes
-- Un petit « hub » (script Python sur un appareil toujours allumé, branché au Wi-Fi Leone R+1)
-- interroge l'imprimante (192.168.1.115) et envoie son état ici avec une clé secrète.
-- Le site affiche l'état (encre, papier, en ligne) ; les nouveaux problèmes partent en notification.
-- =============================================================
update public.settings
   set data = '{"name": "Imprimante LEONE", "model": "Canon PIXMA TS4150i", "ip": "192.168.1.115", "wifi": "Leone R+1"}'::jsonb
 where key = 'printer' and (data = '{}'::jsonb or data is null);

create table if not exists public.printer_status (
  id      boolean primary key default true check (id),
  data    jsonb not null default '{}'::jsonb,
  alerts  text[] not null default '{}',
  seen_at timestamptz
);
alter table public.printer_status enable row level security;
drop policy if exists "printer status read" on public.printer_status;
create policy "printer status read" on public.printer_status for select using (true);
revoke insert, update, delete on public.printer_status from anon, authenticated;
insert into public.printer_status (id) values (true) on conflict (id) do nothing;

-- clé du hub (seulement son empreinte ; jamais lisible depuis le site)
create table if not exists public.printer_agent (
  id         boolean primary key default true check (id),
  token_hash text not null default '',
  created_at timestamptz not null default now()
);
alter table public.printer_agent enable row level security;
revoke all on public.printer_agent from anon, authenticated;

-- Organiser : crée (ou remplace) la clé du hub ; elle n'est montrée qu'une fois
create or replace function public.printer_agent_token() returns text
language plpgsql security definer set search_path = public, extensions as $$
declare v text;
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  v := encode(extensions.gen_random_bytes(24), 'hex');
  insert into printer_agent (id, token_hash, created_at) values (true, public.leone_hash(v), now())
  on conflict (id) do update set token_hash = excluded.token_hash, created_at = now();
  return v;
end $$;
revoke execute on function public.printer_agent_token() from public, anon;
grant execute on function public.printer_agent_token() to authenticated;

-- Le hub envoie l'état : { state, reasons[], markers[{name,color,level,low}], firmware, pages, scan, hub }
create or replace function public.printer_report(p_token text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  v_hash text; v_prev printer_status%rowtype; v_clean jsonb; v_reasons text[]; v_markers jsonb := '[]'::jsonb;
  m jsonb; v_base text[]; v_lvl int; v_low int; v_alerts text[] := '{}'; v_new text[]; v_titles text[]; a text; v_state text; v_fw text;
begin
  select token_hash into v_hash from printer_agent where id;
  if v_hash is null or v_hash = '' or p_token is null or public.leone_hash(p_token) <> v_hash then raise exception 'AUTH'; end if;
  select * into v_prev from printer_status where id;
  if v_prev.seen_at is not null and v_prev.seen_at > now() - interval '20 seconds' then return jsonb_build_object('ok', true, 'skipped', true); end if;
  if jsonb_typeof(p_data) <> 'object' then raise exception 'INVALID'; end if;

  v_state := coalesce(p_data->>'state', 'offline');
  if v_state not in ('idle', 'processing', 'stopped', 'offline') then v_state := 'offline'; end if;
  select coalesce(array_agg(distinct r), '{}') into v_reasons
    from (select lower(x) r from jsonb_array_elements_text(case when jsonb_typeof(p_data->'reasons') = 'array' then p_data->'reasons' else '[]'::jsonb end) x limit 20) z
   where r ~ '^[a-z0-9-]{1,60}$' and r <> 'none';
  for m in select * from jsonb_array_elements(case when jsonb_typeof(p_data->'markers') = 'array' then p_data->'markers' else '[]'::jsonb end) limit 8 loop
    v_lvl := case when (m->>'level') ~ '^-?\d{1,3}$' then least(100, greatest(-3, (m->>'level')::int)) else -2 end;
    v_low := case when (m->>'low') ~ '^\d{1,3}$' then least(100, (m->>'low')::int) else 15 end;
    v_markers := v_markers || jsonb_build_object('name', left(coalesce(m->>'name', '?'), 40),
      'color', case when coalesce(m->>'color', '') ~ '^#[0-9A-Fa-f]{6}(#[0-9A-Fa-f]{6}){0,3}$' then m->>'color' else '#888888' end,
      'level', v_lvl, 'low', v_low);
    if v_lvl between 0 and v_low then v_alerts := v_alerts || ('ink:' || left(coalesce(m->>'name', '?'), 40)); end if;
  end loop;
  v_fw := left(coalesce(p_data->>'firmware', ''), 60);
  v_clean := jsonb_build_object('state', v_state, 'reasons', to_jsonb(v_reasons), 'markers', v_markers, 'firmware', v_fw,
    'pages', case when (p_data->>'pages') ~ '^\d{1,9}$' then (p_data->>'pages')::int else null end,
    'scan', coalesce((p_data->>'scan')::boolean, false), 'hub', left(coalesce(p_data->>'hub', ''), 30));

  -- les raisons IPP peuvent finir par -report / -warning / -error : on compare sur le nom de base
  v_base := array(select regexp_replace(r, '-(report|warning|error)$', '') from unnest(v_reasons) r);
  if v_state = 'offline' then v_alerts := v_alerts || 'offline'::text; end if;
  if v_base && array['media-empty', 'media-needed'] then v_alerts := v_alerts || 'paper'::text; end if;
  if v_base && array['media-jam'] then v_alerts := v_alerts || 'jam'::text; end if;
  if v_base && array['cover-open', 'door-open'] then v_alerts := v_alerts || 'cover'::text; end if;
  if exists (select 1 from unnest(v_base) r where r = 'marker-supply-empty') then v_alerts := v_alerts || 'ink-empty'::text; end if;
  if v_prev.data->>'firmware' is not null and v_prev.data->>'firmware' <> '' and v_fw <> '' and v_fw <> v_prev.data->>'firmware' then
    v_alerts := v_alerts || ('fw:' || v_fw);
  end if;

  update printer_status set data = v_clean, alerts = (select array_agg(x) filter (where x not like 'fw:%') from unnest(v_alerts) x), seen_at = now() where id;

  -- notifications : seulement les problèmes qui viennent d'apparaître
  select coalesce(array_agg(x), '{}') into v_new from unnest(v_alerts) x where not (x = any (coalesce(v_prev.alerts, '{}')));
  if cardinality(v_new) > 0 then
    v_titles := '{}';
    foreach a in array v_new loop
      v_titles := v_titles || case
        when a like 'ink:%' then '🖍️ Encre bientôt vide (' || substr(a, 5) || ') · Ink running low'
        when a = 'ink-empty' then '🖍️ Cartouche vide · Ink cartridge empty'
        when a = 'paper' then '📄 Plus de papier · Out of paper'
        when a = 'jam' then '⚠️ Bourrage papier · Paper jam'
        when a = 'cover' then '⚠️ Capot ouvert · Cover open'
        when a = 'offline' then '📴 Imprimante hors ligne · Printer offline'
        when a like 'fw:%' then '⬆️ Mise à jour installée (' || substr(a, 4) || ') · Firmware updated'
        else a end;
    end loop;
    perform public.push_queue('printer', 'infos',
      (select array_agg('printer:' || x || ':' || to_char(now(), 'YYYYMMDDHH24MI')) from unnest(v_new) x), v_titles,
      '🖨️ Imprimante LEONE', '{t}', '🖨️ LEONE printer', '{t}',
      '🖨️ Imprimante : {n} alertes', '🖨️ Printer: {n} alerts', '#/printer', '#/printer', 21600);
  end if;
  return jsonb_build_object('ok', true, 'alerts', to_jsonb(v_alerts));
end $$;
revoke execute on function public.printer_report(text, jsonb) from public;
grant execute on function public.printer_report(text, jsonb) to anon, authenticated;

-- =============================================================
-- PROJECTEUR + : bandeau enrichi (titre, progression), statistiques d'utilisation de la salle,
-- télécommande des résidents (code affiché sur l'écran d'accueil du projecteur), rappel d'entretien.
-- =============================================================

-- état de la régie plus détaillé (titre, position, heures d'allumage…)
alter table public.cinema_regie drop constraint if exists cinema_regie_status_check;
alter table public.cinema_regie add constraint cinema_regie_status_check check (length(status) <= 1500);
alter table public.cinema_regie add column if not exists remote_hash text;
alter table public.cinema_regie add column if not exists remote_until timestamptz;
alter table public.cinema_regie add column if not exists remote_fail int not null default 0;
alter table public.cinema_regie add column if not exists remote_fail_at timestamptz;

-- commandes : origine (organisateur ou télécommande des résidents) + « entretien fait »
alter table public.cinema_commands add column if not exists src text not null default 'admin';
alter table public.cinema_commands drop constraint if exists cinema_commands_src_check;
alter table public.cinema_commands add constraint cinema_commands_src_check check (src in ('admin', 'remote'));
alter table public.cinema_commands drop constraint if exists cinema_commands_cmd_check;
alter table public.cinema_commands add constraint cinema_commands_cmd_check check (cmd in (
  'preshow', 'test', 'film', 'lobby',
  'playpause', 'stop', 'rewind', 'forward', 'up', 'down', 'left', 'right', 'ok', 'back', 'home', 'menu',
  'volup', 'voldown', 'volset', 'mute', 'unmute', 'wake', 'sleep', 'app', 'openurl', 'next', 'screenshot', 'endscreen',
  'maintdone'));

-- nom lisible d'une appli Android (bandeau, statistiques)
create or replace function public.cinema_app_label(p_app text)
returns text language sql immutable set search_path = public as $$
  select case
    when a like '%netflix%' then 'Netflix'
    when a like '%disney%' then 'Disney+'
    when a like '%amazon%' or a like '%primevideo%' then 'Prime Video'
    when a like '%youtube%' or a like '%smarttube%' or a like '%videomanager%' then 'YouTube'
    when a like '%jellyfin%' then 'Médiathèque LEONE'
    when a like '%canal%' then 'Canal+'
    when a like '%crunchyroll%' then 'Crunchyroll'
    when a like '%molotov%' then 'Molotov'
    when a like '%twitch%' then 'Twitch'
    when a like '%spotify%' then 'Spotify'
    when a like '%vlc%' then 'VLC'
    when a like '%kodi%' or a like '%xbmc%' then 'Kodi'
    when a like '%fully%' then 'Écran LEONE'
    when a like '%chrome%' or a like '%browser%' or a like '%webview%' then 'Navigateur'
    when a ~ '(launcher|systemui|settings|setupwizard|screensaver|dream|packageinstaller|^android$)' then 'Menu'
    else 'Autre' end
  from (select lower(coalesce(p_app, '')) as a) x;
$$;

-- régie : signe de vie (état jusqu'à 1500 caractères) ; les commandes partent avec leur origine
create or replace function public.cinema_regie_poll(p_key text, p_status text default '', p_done jsonb default '[]'::jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare cmds jsonb;
begin
  if p_key is null or length(p_key) < 32 or not exists (select 1 from cinema_regie where key_hash = public.leone_hash('regie:' || p_key)) then
    raise exception 'AUTH';
  end if;
  update cinema_regie set last_seen = now(), status = left(coalesce(p_status, ''), 1500) where id;
  if exists (select 1 from cinema_polls where status = 'open' and closes_at <= now()) then perform public.cinema_polls_close(); end if;
  begin perform public.cinema_auto_tick(false); exception when undefined_function then null; end;
  if jsonb_typeof(p_done) = 'array' then
    update cinema_commands c set done_at = now(), ok = coalesce((d->>'ok')::boolean, true), result = left(coalesce(d->>'msg', ''), 200)
      from jsonb_array_elements(p_done) d
     where d ? 'id' and c.id = (d->>'id')::bigint and c.done_at is null;
  end if;
  with t as (
    update cinema_commands set taken_at = now()
     where taken_at is null and created_at > now() - interval '2 minutes'
    returning id, cmd, arg, src)
  select coalesce(jsonb_agg(jsonb_build_object('id', id, 'cmd', cmd, 'arg', arg, 'src', src) order by id), '[]'::jsonb) into cmds from t;
  return jsonb_build_object('commands', cmds, 'now', now());
end;
$$;

-- 🔴 salle en cours de visionnage : + titre (si la régie l'autorise), position, durée prévue
create or replace function public.cinema_salle_live()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r record; s jsonb; app text; lbl text; res jsonb;
begin
  select last_seen, status into r from cinema_regie where id;
  if r.last_seen is null or r.last_seen < now() - interval '90 seconds' then
    return jsonb_build_object('live', false, 'online', false);
  end if;
  begin s := r.status::jsonb; exception when others then s := '{}'::jsonb; end;
  if jsonb_typeof(s) <> 'object' or coalesce(s->>'adb', 'false') <> 'true' or coalesce(s->>'screen', '') <> 'Awake' then
    return jsonb_build_object('live', false, 'online', true);
  end if;
  app := lower(coalesce(s->>'app', ''));
  lbl := public.cinema_app_label(app);
  -- menu du projecteur ou écran d'accueil LEONE : salle allumée mais libre
  if app = '' or lbl in ('Menu', 'Écran LEONE') then
    return jsonb_build_object('live', false, 'online', true, 'awake', true);
  end if;
  res := jsonb_build_object('live', true, 'online', true, 'app', nullif(lbl, 'Autre'),
    'paused', coalesce(s->>'play', '') ilike '%pause%', 'seance', s ? 'live', 'at', r.last_seen);
  if s ? 't' and coalesce(s->>'pt', '1') <> '0' then
    res := res || jsonb_build_object('title', left(s->>'t', 90));
    if coalesce(s->>'pos', '') ~ '^[0-9]{1,6}$' then res := res || jsonb_build_object('pos', (s->>'pos')::int); end if;
  end if;
  if coalesce(s->>'dur', '') ~ '^[0-9]{1,6}$' then res := res || jsonb_build_object('dur', (s->>'dur')::int); end if;
  return res;
end;
$$;
revoke all on function public.cinema_salle_live() from public;
grant execute on function public.cinema_salle_live() to anon, authenticated;

-- 📊 utilisation de la salle : secondes d'allumage par jour, heure et appli (envoyées par la régie)
create table if not exists public.cinema_usage (
  day  date not null,
  hour smallint not null check (hour between 0 and 23),
  app  text not null check (app ~ '^[A-Za-z0-9_.]{1,120}$'),
  sec  int not null default 0 check (sec between 0 and 3600),
  primary key (day, hour, app)
);
alter table public.cinema_usage enable row level security;
revoke all on public.cinema_usage from anon, authenticated;

create or replace function public.cinema_regie_usage(p_key text, p_rows jsonb)
returns int language plpgsql security definer set search_path = public as $$
declare n int := 0; d jsonb;
begin
  if p_key is null or length(p_key) < 32 or not exists (select 1 from cinema_regie where key_hash = public.leone_hash('regie:' || p_key)) then
    raise exception 'AUTH';
  end if;
  if jsonb_typeof(p_rows) <> 'array' or jsonb_array_length(p_rows) > 500 then raise exception 'INVALID'; end if;
  for d in select * from jsonb_array_elements(p_rows) loop
    if coalesce(d->>'d', '') !~ '^\d{4}-\d{2}-\d{2}$' or coalesce(d->>'h', '') !~ '^\d{1,2}$'
       or coalesce(d->>'app', '') !~ '^[A-Za-z0-9_.]{1,120}$' or coalesce(d->>'s', '') !~ '^\d{1,6}$' then continue; end if;
    if (d->>'d')::date not between current_date - 30 and current_date + 1 or (d->>'h')::int > 23 then continue; end if;
    insert into cinema_usage (day, hour, app, sec) values ((d->>'d')::date, (d->>'h')::int, d->>'app', least(3600, (d->>'s')::int))
      on conflict (day, hour, app) do update set sec = least(3600, cinema_usage.sec + excluded.sec);
    n := n + 1;
  end loop;
  delete from cinema_usage where day < current_date - 400;
  return n;
end;
$$;
revoke all on function public.cinema_regie_usage(text, jsonb) from public;
grant execute on function public.cinema_regie_usage(text, jsonb) to anon, authenticated;

-- public : chiffres agrégés seulement (jamais qui regarde)
create or replace function public.cinema_usage_stats(p_days int default 30)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare dd int := greatest(7, least(coalesce(p_days, 30), 365));
begin
  return (with u as (
      select day, hour, public.cinema_app_label(app) as lbl, sec from cinema_usage where day > current_date - dd)
    select jsonb_build_object(
      'days', dd,
      'hours', round(coalesce(sum(sec), 0) / 3600.0, 1),
      'activeDays', count(distinct day),
      'apps', coalesce((select jsonb_agg(jsonb_build_object('app', lbl, 'h', h) order by h desc) from (
          select lbl, round(sum(sec) / 3600.0, 1) as h from u where lbl not in ('Menu', 'Écran LEONE') group by lbl having sum(sec) >= 360) a), '[]'::jsonb),
      'dow', coalesce((select jsonb_agg(jsonb_build_object('d', dw, 'h', h) order by dw) from (
          select extract(isodow from day)::int as dw, round(sum(sec) / 3600.0, 1) as h from u group by 1) w), '[]'::jsonb),
      'hour', coalesce((select jsonb_agg(jsonb_build_object('hr', hour, 'h', h) order by hour) from (
          select hour, round(sum(sec) / 3600.0, 1) as h from u group by hour) x), '[]'::jsonb))
    from u);
end;
$$;
revoke all on function public.cinema_usage_stats(int) from public;
grant execute on function public.cinema_usage_stats(int) to anon, authenticated;

-- 📱 télécommande des résidents : la régie dépose l'empreinte du code affiché sur le projecteur (vide = désactivée)
create or replace function public.cinema_regie_remote(p_key text, p_code text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_key is null or length(p_key) < 32 or not exists (select 1 from cinema_regie where key_hash = public.leone_hash('regie:' || p_key)) then
    raise exception 'AUTH';
  end if;
  if coalesce(p_code, '') = '' then
    update cinema_regie set remote_hash = null, remote_until = null where id;
  elsif p_code ~ '^\d{6}$' then
    update cinema_regie set remote_hash = public.leone_hash('remote:' || p_code), remote_until = now() + interval '6 hours',
      remote_fail = 0 where id;
  else
    raise exception 'INVALID';
  end if;
  return true;
end;
$$;
revoke all on function public.cinema_regie_remote(text, text) from public;
grant execute on function public.cinema_regie_remote(text, text) to anon, authenticated;

-- vérifie le code (10 essais ratés → bloqué 15 min pour tout le monde) ; renvoie '' si bon, sinon le motif
-- (pas d'exception : le compteur d'essais ratés doit rester enregistré)
create or replace function public.cinema_remote_check(p_code text)
returns text language plpgsql security definer set search_path = public as $$
declare r record;
begin
  select * into r from cinema_regie where id for update;
  if r.remote_fail >= 10 and r.remote_fail_at > now() - interval '15 minutes' then return 'LOCKED'; end if;
  if r.last_seen is null or r.last_seen < now() - interval '60 seconds' then return 'OFFLINE'; end if;
  if r.remote_hash is null or r.remote_until < now() then return 'NO_REMOTE'; end if;
  if coalesce(p_code, '') !~ '^\d{6}$' or public.leone_hash('remote:' || p_code) <> r.remote_hash then
    update cinema_regie set remote_fail = case when remote_fail_at > now() - interval '15 minutes' then remote_fail + 1 else 1 end,
      remote_fail_at = now() where id;
    return 'BAD_CODE';
  end if;
  return '';
end;
$$;
revoke all on function public.cinema_remote_check(text) from public;
revoke all on function public.cinema_remote_check(text) from anon, authenticated;

create or replace function public.cinema_remote(p_code text, p_cmd text, p_arg text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare a text := coalesce(p_arg, ''); rid bigint; err text;
begin
  err := public.cinema_remote_check(p_code);
  if err <> '' then return jsonb_build_object('error', err); end if;
  if p_cmd not in ('playpause', 'stop', 'rewind', 'forward', 'up', 'down', 'left', 'right', 'ok', 'back', 'home', 'menu',
                   'volup', 'voldown', 'mute', 'unmute', 'sleep', 'app') then raise exception 'INVALID'; end if;
  if p_cmd = 'app' and a not in ('disney', 'netflix', 'prime', 'youtube') then raise exception 'INVALID'; end if;
  if p_cmd <> 'app' then a := ''; end if;
  if (select count(*) from cinema_commands where src = 'remote' and created_at > now() - interval '1 minute') >= 40 then
    return jsonb_build_object('error', 'RATE');
  end if;
  delete from cinema_commands where created_at < now() - interval '1 day';
  insert into cinema_commands (cmd, arg, src) values (p_cmd, a, 'remote') returning id into rid;
  return jsonb_build_object('id', rid);
end;
$$;
revoke all on function public.cinema_remote(text, text, text) from public;
grant execute on function public.cinema_remote(text, text, text) to anon, authenticated;

-- état pour la télécommande (avec le bon code seulement) + résultat d'une commande envoyée
create or replace function public.cinema_remote_state(p_code text, p_id bigint default null)
returns jsonb language plpgsql security definer set search_path = public as $$
declare s jsonb; res jsonb; c record; err text;
begin
  err := public.cinema_remote_check(p_code);
  if err <> '' then return jsonb_build_object('error', err); end if;
  begin s := (select status from cinema_regie where id)::jsonb; exception when others then s := '{}'::jsonb; end;
  res := jsonb_build_object('ok', true, 'screen', s->>'screen', 'app', public.cinema_app_label(s->>'app'),
    'vol', s->'vol', 'max', s->'max', 'muted', s->'muted', 'play', s->>'play', 'seance', s ? 'live',
    'title', case when coalesce(s->>'pt', '1') <> '0' then s->>'t' end);
  if p_id is not null then
    select done_at, ok, result into c from cinema_commands where id = p_id and src = 'remote';
    if found then res := res || jsonb_build_object('cmd', jsonb_build_object('done', c.done_at is not null, 'ok', c.ok, 'msg', c.result)); end if;
  end if;
  return res;
end;
$$;
revoke all on function public.cinema_remote_state(text, bigint) from public;
grant execute on function public.cinema_remote_state(text, bigint) to anon, authenticated;

-- =============================================================
-- SOIRÉE (blind test, quiz, karaoké) et DÉPÔT DE MÉDIAS : pont entre le site et la passerelle de la résidence
-- Le site (HTTPS) ne peut pas joindre la passerelle (réseau local, HTTP) : tout passe par ces tables.
-- La passerelle s'authentifie avec la clé de régie (cinema_regie), le site en anonyme avec l'identifiant de l'appareil.
-- =============================================================
create table if not exists public.soiree_live (
  k text primary key check (k in ('etat', 'kara')),
  data jsonb not null default '{}'::jsonb,
  ver bigint not null default 0,
  at timestamptz not null default now()
);
create table if not exists public.soiree_inbox (
  id bigserial primary key,
  at timestamptz not null default clock_timestamp(),
  pid text not null,
  op text not null,
  arg jsonb not null default '{}'::jsonb
);
create index if not exists soiree_inbox_pid_at on public.soiree_inbox (pid, at);
create table if not exists public.soiree_depot (
  id uuid primary key default gen_random_uuid(),
  dev_hash text not null,
  nom text not null,
  taille bigint not null,
  de text not null default '',
  note text not null default '',
  dossier text not null default '',
  morceaux int not null,
  recus int not null default 0,
  lus int not null default 0,
  etat text not null default 'envoi' check (etat in ('envoi', 'recu', 'erreur', 'annule')),
  created_at timestamptz not null default now(),
  at timestamptz not null default now()
);
create index if not exists soiree_depot_dev on public.soiree_depot (dev_hash, created_at);
create table if not exists public.soiree_depot_morceau (
  depot uuid not null references public.soiree_depot (id) on delete cascade,
  n int not null,
  data bytea not null,
  primary key (depot, n)
);
alter table public.soiree_live enable row level security;
alter table public.soiree_inbox enable row level security;
alter table public.soiree_depot enable row level security;
alter table public.soiree_depot_morceau enable row level security;
revoke all on public.soiree_live, public.soiree_inbox, public.soiree_depot, public.soiree_depot_morceau from anon, authenticated;

create or replace function public.soiree_hub_ok(p_key text) returns boolean
language sql stable security definer set search_path = public as $$
  select p_key is not null and length(p_key) >= 32
    and exists (select 1 from cinema_regie where key_hash = public.leone_hash('regie:' || p_key));
$$;

create or replace function public.soiree_online() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from soiree_live where k = 'etat' and at > now() - interval '30 seconds');
$$;

-- État public de la soirée (aucune réponse avant la révélation : c'est la passerelle qui filtre)
create or replace function public.soiree_etat(p_ver bigint default -1) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((
    select case when l.ver = p_ver
      then jsonb_build_object('ver', l.ver, 'same', true, 'online', l.at > now() - interval '30 seconds')
      else l.data || jsonb_build_object('ver', l.ver, 'online', l.at > now() - interval '30 seconds',
                                        'srv', extract(epoch from now()))
    end
    from soiree_live l where l.k = 'etat'), jsonb_build_object('online', false));
$$;

create or replace function public.soiree_kara() returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select data from soiree_live where k = 'kara'), '{"items": []}'::jsonb);
$$;

-- Identifiant public d'un appareil (le secret ne quitte jamais la base)
create or replace function public.soiree_pid(p_dev text) returns text
language sql immutable set search_path = public as $$
  select left(encode(sha256(convert_to(p_dev, 'UTF8')), 'hex'), 16);
$$;

create or replace function public.soiree_envoyer(p_dev text, p_op text, p_arg jsonb default '{}'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v_pid text;
begin
  if coalesce(p_dev, '') !~ '^[0-9a-f]{64}$' or p_op not in ('rejoindre', 'buzz', 'repondre', 'kara_ajout', 'kara_retirer')
     or p_arg is null or jsonb_typeof(p_arg) <> 'object' or length(p_arg::text) > 300 then
    raise exception 'INVALID';
  end if;
  if not public.soiree_online() then raise exception 'HORS_LIGNE'; end if;
  v_pid := public.soiree_pid(p_dev);
  if (select count(*) from soiree_inbox where pid = v_pid and at > now() - interval '10 seconds') >= 15 then
    raise exception 'RATE_LIMIT';
  end if;
  insert into soiree_inbox (pid, op, arg) values (v_pid, p_op, p_arg);
  return jsonb_build_object('ok', true, 'pid', v_pid);
end;
$$;

-- La passerelle : publie l'état (si changé), le catalogue karaoké (si changé), et récupère les actions des joueurs
create or replace function public.soiree_hub(p_key text, p_after bigint, p_etat jsonb default null, p_kara jsonb default null) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.soiree_hub_ok(p_key) then raise exception 'AUTH'; end if;
  if p_etat is not null then
    if length(p_etat::text) > 200000 then raise exception 'INVALID'; end if;
    insert into soiree_live (k, data, ver, at) values ('etat', p_etat, 1, now())
      on conflict (k) do update set data = excluded.data, ver = soiree_live.ver + 1, at = now();
  else
    insert into soiree_live (k, at) values ('etat', now()) on conflict (k) do update set at = now();
  end if;
  if p_kara is not null then
    if length(p_kara::text) > 3000000 then raise exception 'INVALID'; end if;
    insert into soiree_live (k, data, ver, at) values ('kara', p_kara, 1, now())
      on conflict (k) do update set data = excluded.data, ver = soiree_live.ver + 1, at = now();
  end if;
  delete from soiree_inbox where at < now() - interval '10 minutes';
  return jsonb_build_object(
    'now', extract(epoch from clock_timestamp()),
    'msgs', coalesce((select jsonb_agg(jsonb_build_object('id', id, 'at', extract(epoch from at), 'pid', pid, 'op', op, 'arg', arg) order by id)
                      from (select * from soiree_inbox where id > coalesce(p_after, 0) order by id limit 300) s), '[]'::jsonb),
    'last', coalesce((select max(id) from soiree_inbox), 0),
    'depot', exists (select 1 from soiree_depot_morceau));
end;
$$;

-- La passerelle s'arrête : la soirée passe hors ligne tout de suite
create or replace function public.soiree_hub_fin(p_key text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.soiree_hub_ok(p_key) then raise exception 'AUTH'; end if;
  update soiree_live set at = now() - interval '1 hour' where k = 'etat';
  return true;
end;
$$;

-- ---------- Dépôt de médias par morceaux de 2 Mo (le résident envoie, la passerelle récupère et efface aussitôt)
create or replace function public.soiree_depot_debut(p_dev text, p_nom text, p_taille bigint, p_de text default '', p_note text default '', p_dossier text default '')
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_h text; v_n int; c_chunk constant int := 2097152;
begin
  if coalesce(p_dev, '') !~ '^[0-9a-f]{64}$' or coalesce(p_nom, '') = '' or length(p_nom) > 120 or p_nom ~ '[\x00-\x1f/\\<>:"|?*]'
     or lower(p_nom) !~ '\.(mp4|m4v|webm|mkv|mov|jpg|jpeg|png|gif|webp|heic|mp3|m4a|aac|ogg|opus|flac|wav)$' then
    raise exception 'INVALID';
  end if;
  if p_taille is null or p_taille < 1 or p_taille > 1073741824 then raise exception 'TOO_BIG'; end if;
  if not public.soiree_online() then raise exception 'HORS_LIGNE'; end if;
  v_h := public.soiree_pid(p_dev);
  if (select count(*) from soiree_depot where dev_hash = v_h and created_at > now() - interval '1 day') >= 40 then
    raise exception 'RATE_LIMIT';
  end if;
  if (select coalesce(sum(taille), 0) from soiree_depot where created_at > now() - interval '1 day' and etat <> 'annule') + p_taille > 4294967296 then
    raise exception 'QUOTA';
  end if;
  v_n := ceil(p_taille::numeric / c_chunk)::int;
  insert into soiree_depot (dev_hash, nom, taille, de, note, dossier, morceaux)
    values (v_h, p_nom, p_taille, left(coalesce(p_de, ''), 30), left(coalesce(p_note, ''), 200),
            case when p_dossier in ('Videos', 'Photos', 'Musique', 'Blind-test', 'Jeux', 'Karaoke') then p_dossier else '' end, v_n)
    returning id into v_id;
  return jsonb_build_object('id', v_id, 'morceau', c_chunk, 'morceaux', v_n);
end;
$$;

create or replace function public.soiree_depot_morceau(p_id uuid, p_dev text, p_n int, p_data text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d soiree_depot; b bytea; c_chunk constant int := 2097152;
begin
  select * into d from soiree_depot where id = p_id and dev_hash = public.soiree_pid(coalesce(p_dev, '')) for update;
  if not found or d.etat <> 'envoi' then raise exception 'NOT_FOUND'; end if;
  if p_n < d.recus then return jsonb_build_object('ok', true, 'recus', d.recus); end if;   -- déjà reçu (nouvel essai)
  if p_n <> d.recus or p_n >= d.morceaux then raise exception 'INVALID'; end if;
  -- au plus 6 morceaux en attente pour cet envoi et 30 au total (la passerelle doit suivre)
  if (select count(*) from soiree_depot_morceau where depot = p_id) >= 6 or (select count(*) from soiree_depot_morceau) >= 30 then
    return jsonb_build_object('wait', true, 'recus', d.recus);
  end if;
  b := decode(p_data, 'base64');
  if length(b) <> (case when p_n = d.morceaux - 1 then d.taille - p_n::bigint * c_chunk else c_chunk end) then
    raise exception 'INVALID';
  end if;
  insert into soiree_depot_morceau (depot, n, data) values (p_id, p_n, b);
  update soiree_depot set recus = p_n + 1, at = now() where id = p_id;
  return jsonb_build_object('ok', true, 'recus', p_n + 1);
end;
$$;

create or replace function public.soiree_depot_etat(p_id uuid, p_dev text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce((select jsonb_build_object('recus', recus, 'lus', lus, 'morceaux', morceaux, 'etat', etat)
    from soiree_depot where id = p_id and dev_hash = public.soiree_pid(coalesce(p_dev, ''))), jsonb_build_object('etat', 'inconnu'));
$$;

create or replace function public.soiree_depot_annuler(p_id uuid, p_dev text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  update soiree_depot set etat = 'annule', at = now() where id = p_id and dev_hash = public.soiree_pid(coalesce(p_dev, '')) and etat = 'envoi';
  delete from soiree_depot_morceau where depot = p_id and exists (select 1 from soiree_depot where id = p_id and etat = 'annule');
  return true;
end;
$$;

-- La passerelle : confirme le morceau écrit sur son disque (p_ack/p_ack_n), puis reçoit le suivant
create or replace function public.soiree_hub_depot(p_key text, p_ack uuid default null, p_ack_n int default -1, p_fin text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  if not public.soiree_hub_ok(p_key) then raise exception 'AUTH'; end if;
  if p_ack is not null then
    delete from soiree_depot_morceau where depot = p_ack and n <= p_ack_n;
    update soiree_depot set lus = greatest(lus, p_ack_n + 1), at = now(),
      etat = case when p_fin in ('recu', 'erreur') then p_fin else etat end
      where id = p_ack;
    if p_fin = 'erreur' then delete from soiree_depot_morceau where depot = p_ack; end if;
  end if;
  -- envois abandonnés (page fermée) : effacés au bout d'une heure ; historique gardé 7 jours
  update soiree_depot set etat = 'erreur' where etat = 'envoi' and at < now() - interval '1 hour';
  delete from soiree_depot_morceau m using soiree_depot d where m.depot = d.id and d.etat <> 'envoi';
  delete from soiree_depot where created_at < now() - interval '7 days';
  select m.depot, m.n, m.data, d.nom, d.taille, d.de, d.note, d.dossier, d.morceaux, d.lus, d.created_at into r
    from soiree_depot_morceau m join soiree_depot d on d.id = m.depot
    where d.etat = 'envoi' order by d.created_at, m.n limit 1;
  if not found then
    return jsonb_build_object('rien', true, 'annules', coalesce((select jsonb_agg(id) from soiree_depot where etat in ('annule', 'erreur') and at > now() - interval '2 hours'), '[]'::jsonb));
  end if;
  return jsonb_build_object('id', r.depot, 'n', r.n, 'data', encode(r.data, 'base64'), 'nom', r.nom, 'taille', r.taille,
    'de', r.de, 'note', r.note, 'dossier', r.dossier, 'morceaux', r.morceaux, 'lus', r.lus, 'date', to_char(r.created_at at time zone 'Europe/Paris', 'YYYY-MM-DD HH24:MI:SS'));
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['soiree_etat(bigint)', 'soiree_kara()', 'soiree_envoyer(text, text, jsonb)', 'soiree_hub(text, bigint, jsonb, jsonb)',
    'soiree_hub_fin(text)', 'soiree_depot_debut(text, text, bigint, text, text, text)', 'soiree_depot_morceau(uuid, text, int, text)',
    'soiree_depot_etat(uuid, text)', 'soiree_depot_annuler(uuid, text)', 'soiree_hub_depot(text, uuid, int, text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
  foreach f in array array['soiree_hub_ok(text)', 'soiree_online()', 'soiree_pid(text)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
end $$;


-- =============================================================
-- 💬 Discussion d'un événement : questions et petits messages avant / après la soirée.
-- Pseudo facultatif (jamais d'appartement). L'auteur retire son message depuis son appareil,
-- les organisateurs peuvent tout retirer. 5 messages par heure et par appareil.
-- =============================================================
create table if not exists public.event_comments (
  id          uuid primary key default gen_random_uuid(),
  event_id    text not null references public.events(id) on delete cascade,
  name        text not null default '' check (length(name) <= 30),
  body        text not null check (length(body) between 1 and 300),
  device_hash text not null,
  ip_hash     text,
  created_at  timestamptz not null default now()
);
create index if not exists event_comments_ev_idx on public.event_comments(event_id, created_at);
alter table public.event_comments enable row level security;
revoke all on public.event_comments from anon;
drop policy if exists "event comments admin" on public.event_comments;
create policy "event comments admin" on public.event_comments for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.public_event_comments(p_event text, p_device text default null)
returns table (id uuid, name text, body text, created_at timestamptz, is_mine boolean)
language sql stable security definer set search_path = public as $$
  select c.id, c.name, c.body, c.created_at,
         (coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and c.device_hash = public.leone_hash(p_device))
  from event_comments c where c.event_id = p_event order by c.created_at limit 200;
$$;

create or replace function public.post_event_comment(p_event text, p_device text, p_name text, p_body text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; ip text; rid uuid;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  if not exists (select 1 from events where id = p_event) then raise exception 'EVENT_NOT_FOUND'; end if;
  p_body := left(trim(regexp_replace(coalesce(p_body, ''), '[[:space:]]+', ' ', 'g')), 300);
  if length(p_body) < 1 then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  if (select count(*) from event_comments where device_hash = dev and created_at > now() - interval '1 hour') >= 5 then raise exception 'RATE_LIMIT'; end if;
  ip := public.leone_client_ip_hash();
  if ip is not null and (select count(*) from event_comments where ip_hash = ip and created_at > now() - interval '1 hour') >= 20 then raise exception 'RATE_LIMIT'; end if;
  insert into event_comments (event_id, name, body, device_hash, ip_hash)
  values (p_event, left(trim(coalesce(p_name, '')), 30), p_body, dev, ip) returning id into rid;
  return jsonb_build_object('id', rid);
end;
$$;

create or replace function public.remove_event_comment(p_id uuid, p_device text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  delete from event_comments where id = p_id and (device_hash = public.leone_hash(p_device) or public.is_admin());
  if not found then raise exception 'NOT_FOUND'; end if;
  return true;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['public_event_comments(text, text)', 'post_event_comment(text, text, text, text)', 'remove_event_comment(uuid, text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;


-- =============================================================
-- 🏓 Ligue de la résidence : matchs ping-pong, baby-foot, Mario Kart… (classement Elo calculé sur le site)
-- Pseudos seulement. 10 matchs par heure et par appareil ; l'auteur peut annuler son match pendant 1 h.
-- =============================================================
create table if not exists public.league_matches (
  id          uuid primary key default gen_random_uuid(),
  game        text not null check (game in ('pingpong', 'babyfoot', 'billard', 'mariokart', 'fifa', 'echecs', 'flechettes', 'smash')),
  player_a    text not null check (length(player_a) between 1 and 30),
  player_b    text not null check (length(player_b) between 1 and 30),
  result      text not null check (result in ('a', 'b', 'draw')),
  score       text not null default '' check (length(score) <= 20),
  device_hash text not null,
  ip_hash     text,
  created_at  timestamptz not null default now()
);
create index if not exists league_matches_game_idx on public.league_matches(game, created_at);
alter table public.league_matches enable row level security;
revoke all on public.league_matches from anon;
drop policy if exists "league admin" on public.league_matches;
create policy "league admin" on public.league_matches for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.public_league(p_game text, p_device text default null)
returns table (id uuid, player_a text, player_b text, result text, score text, created_at timestamptz, can_undo boolean)
language sql stable security definer set search_path = public as $$
  select m.id, m.player_a, m.player_b, m.result, m.score, m.created_at,
         (coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and m.device_hash = public.leone_hash(p_device) and m.created_at > now() - interval '1 hour')
  from league_matches m where m.game = p_game and m.created_at > now() - interval '400 days' order by m.created_at limit 2000;
$$;

create or replace function public.post_league_match(p_device text, p_game text, p_a text, p_b text, p_result text, p_score text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; ip text; rid uuid;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  p_a := left(trim(regexp_replace(coalesce(p_a, ''), '[[:space:]]+', ' ', 'g')), 30);
  p_b := left(trim(regexp_replace(coalesce(p_b, ''), '[[:space:]]+', ' ', 'g')), 30);
  if p_a = '' or p_b = '' or lower(p_a) = lower(p_b) or p_result not in ('a', 'b', 'draw')
     or p_game not in ('pingpong', 'babyfoot', 'billard', 'mariokart', 'fifa', 'echecs', 'flechettes', 'smash') then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  if (select count(*) from league_matches where device_hash = dev and created_at > now() - interval '1 hour') >= 10 then raise exception 'RATE_LIMIT'; end if;
  ip := public.leone_client_ip_hash();
  if ip is not null and (select count(*) from league_matches where ip_hash = ip and created_at > now() - interval '1 hour') >= 30 then raise exception 'RATE_LIMIT'; end if;
  insert into league_matches (game, player_a, player_b, result, score, device_hash, ip_hash)
  values (p_game, p_a, p_b, p_result, left(trim(coalesce(p_score, '')), 20), dev, ip) returning id into rid;
  return jsonb_build_object('id', rid);
end;
$$;

create or replace function public.undo_league_match(p_id uuid, p_device text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  delete from league_matches where id = p_id and ((device_hash = public.leone_hash(p_device) and created_at > now() - interval '1 hour') or public.is_admin());
  if not found then raise exception 'NOT_FOUND'; end if;
  return true;
end;
$$;

-- =============================================================
-- 👟 Défi de pas de la résidence : chacun ajoute ses pas du jour (un total par appareil et par jour, 0 à 60 000).
-- Le site affiche le total de la semaine, l'objectif commun (réglage steps_goal) et le top 10 des pseudos.
-- =============================================================
create table if not exists public.steps_log (
  day         date not null,
  device_hash text not null,
  name        text not null default '' check (length(name) <= 30),
  steps       int  not null check (steps between 0 and 60000),
  updated_at  timestamptz not null default now(),
  primary key (day, device_hash)
);
alter table public.steps_log enable row level security;
revoke all on public.steps_log from anon;
drop policy if exists "steps admin" on public.steps_log;
create policy "steps admin" on public.steps_log for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.post_steps(p_device text, p_name text, p_steps int)
returns jsonb language plpgsql security definer set search_path = public as $$
declare d date := (now() at time zone 'Europe/Paris')::date;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or p_steps is null or p_steps not between 0 and 60000 then raise exception 'INVALID'; end if;
  insert into steps_log (day, device_hash, name, steps) values (d, public.leone_hash(p_device), left(trim(coalesce(p_name, '')), 30), p_steps)
  on conflict (day, device_hash) do update set steps = excluded.steps, name = excluded.name, updated_at = now();
  delete from steps_log where day < d - 400;
  return jsonb_build_object('day', d, 'steps', p_steps);
end;
$$;

create or replace function public.public_steps(p_device text default null)
returns jsonb language sql stable security definer set search_path = public as $$
  with w as (select date_trunc('week', (now() at time zone 'Europe/Paris'))::date as mon),
  cur as (select s.* from steps_log s, w where s.day >= w.mon),
  me as (select public.leone_hash(p_device) as h where coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$')
  select jsonb_build_object(
    'week', (select mon from w),
    'total', coalesce((select sum(steps) from cur), 0),
    'people', (select count(distinct device_hash) from cur),
    'goal', coalesce((select (data #>> '{}')::bigint from settings where key = 'steps_goal'), 500000),
    'top', coalesce((select jsonb_agg(x order by (x->>'steps')::bigint desc) from (
        select jsonb_build_object('name', coalesce(nullif(max(name), ''), 'Anonyme'), 'steps', sum(steps)) as x
        from cur group by device_hash order by sum(steps) desc limit 10) t), '[]'::jsonb),
    'mineToday', coalesce((select steps from steps_log, me where device_hash = me.h and day = (now() at time zone 'Europe/Paris')::date), 0),
    'mineWeek', coalesce((select sum(steps) from cur, me where device_hash = me.h), 0),
    'lastWeek', coalesce((select sum(steps) from steps_log, w where day >= w.mon - 7 and day < w.mon), 0));
$$;

do $$
declare f text;
begin
  foreach f in array array['public_league(text, text)', 'post_league_match(text, text, text, text, text, text)', 'undo_league_match(uuid, text)',
                           'post_steps(text, text, int)', 'public_steps(text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;


-- =============================================================
-- 👩‍🍳 Recettes des résidents (onglet Cuisine → Ensemble). Pseudo facultatif ; l'auteur retire la sienne,
-- les organisateurs retirent tout. 3 recettes par jour et par appareil.
-- =============================================================
create table if not exists public.resident_recipes (
  id          uuid primary key default gen_random_uuid(),
  title       text not null check (length(title) between 3 and 80),
  emoji       text not null default '🍽️' check (length(emoji) <= 8),
  cat         text not null default 'plat' check (cat in ('apero', 'entree', 'plat', 'dessert', 'boisson', 'petitdej')),
  serves      int  not null default 4 check (serves between 1 and 30),
  minutes     int  not null default 30 check (minutes between 1 and 1440),
  ingredients text not null check (length(ingredients) between 3 and 1500),
  steps       text not null check (length(steps) between 3 and 3000),
  origin      text not null default '' check (length(origin) <= 40),
  name        text not null default '' check (length(name) <= 30),
  device_hash text not null,
  ip_hash     text,
  created_at  timestamptz not null default now()
);
alter table public.resident_recipes enable row level security;
revoke all on public.resident_recipes from anon;
drop policy if exists "resident recipes admin" on public.resident_recipes;
create policy "resident recipes admin" on public.resident_recipes for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.public_resident_recipes(p_device text default null)
returns table (id uuid, title text, emoji text, cat text, serves int, minutes int, ingredients text, steps text, origin text, name text, created_at timestamptz, is_mine boolean)
language sql stable security definer set search_path = public as $$
  select r.id, r.title, r.emoji, r.cat, r.serves, r.minutes, r.ingredients, r.steps, r.origin, r.name, r.created_at,
         (coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and r.device_hash = public.leone_hash(p_device))
  from resident_recipes r order by r.created_at desc limit 300;
$$;

create or replace function public.post_resident_recipe(p_device text, p_title text, p_emoji text, p_cat text, p_serves int, p_minutes int,
                                                      p_ingredients text, p_steps text, p_origin text, p_name text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; ip text; rid uuid;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  p_title := trim(regexp_replace(coalesce(p_title, ''), '[[:space:]]+', ' ', 'g'));
  if length(p_title) not between 3 and 80 or p_cat not in ('apero', 'entree', 'plat', 'dessert', 'boisson', 'petitdej')
     or length(trim(coalesce(p_ingredients, ''))) < 3 or length(trim(coalesce(p_steps, ''))) < 3 then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  if (select count(*) from resident_recipes where device_hash = dev and created_at > now() - interval '24 hours') >= 3 then raise exception 'RATE_LIMIT'; end if;
  ip := public.leone_client_ip_hash();
  if ip is not null and (select count(*) from resident_recipes where ip_hash = ip and created_at > now() - interval '1 hour') >= 10 then raise exception 'RATE_LIMIT'; end if;
  insert into resident_recipes (title, emoji, cat, serves, minutes, ingredients, steps, origin, name, device_hash, ip_hash)
  values (p_title, left(coalesce(nullif(trim(p_emoji), ''), '🍽️'), 8), p_cat, greatest(1, least(30, coalesce(p_serves, 4))), greatest(1, least(1440, coalesce(p_minutes, 30))),
          left(trim(p_ingredients), 1500), left(trim(p_steps), 3000), left(trim(coalesce(p_origin, '')), 40), left(trim(coalesce(p_name, '')), 30), dev, ip)
  returning id into rid;
  return jsonb_build_object('id', rid);
end;
$$;

create or replace function public.remove_resident_recipe(p_id uuid, p_device text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  delete from resident_recipes where id = p_id and (device_hash = public.leone_hash(p_device) or public.is_admin());
  if not found then raise exception 'NOT_FOUND'; end if;
  return true;
end;
$$;

-- =============================================================
-- ⏲️ Minuteurs de la cuisine commune : « four occupé jusqu'à 19 h 40 », visibles par tous (et sur la TV).
-- 1 à 240 minutes, 3 minuteurs actifs par appareil ; effacés 1 h après la fin.
-- =============================================================
create table if not exists public.kitchen_timers (
  id          uuid primary key default gen_random_uuid(),
  label       text not null check (length(label) between 1 and 40),
  name        text not null default '' check (length(name) <= 30),
  ends_at     timestamptz not null,
  device_hash text not null,
  created_at  timestamptz not null default now()
);
alter table public.kitchen_timers enable row level security;
revoke all on public.kitchen_timers from anon;
drop policy if exists "kitchen timers admin" on public.kitchen_timers;
create policy "kitchen timers admin" on public.kitchen_timers for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.public_kitchen_timers(p_device text default null)
returns table (id uuid, label text, name text, ends_at timestamptz, is_mine boolean)
language sql stable security definer set search_path = public as $$
  select t.id, t.label, t.name, t.ends_at, (coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and t.device_hash = public.leone_hash(p_device))
  from kitchen_timers t where t.ends_at > now() - interval '10 minutes' order by t.ends_at limit 30;
$$;

create or replace function public.post_kitchen_timer(p_device text, p_label text, p_minutes int, p_name text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; rid uuid;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or p_minutes is null or p_minutes not between 1 and 240 then raise exception 'INVALID'; end if;
  p_label := left(trim(regexp_replace(coalesce(p_label, ''), '[[:space:]]+', ' ', 'g')), 40);
  if p_label = '' then raise exception 'INVALID'; end if;
  delete from kitchen_timers where ends_at < now() - interval '1 hour';
  dev := public.leone_hash(p_device);
  if (select count(*) from kitchen_timers where device_hash = dev and ends_at > now()) >= 3 then raise exception 'RATE_LIMIT'; end if;
  insert into kitchen_timers (label, name, ends_at, device_hash) values (p_label, left(trim(coalesce(p_name, '')), 30), now() + make_interval(mins => p_minutes), dev)
  returning id into rid;
  return jsonb_build_object('id', rid);
end;
$$;

create or replace function public.remove_kitchen_timer(p_id uuid, p_device text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  delete from kitchen_timers where id = p_id and (device_hash = public.leone_hash(p_device) or public.is_admin());
  return found;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['public_resident_recipes(text)', 'post_resident_recipe(text, text, text, text, int, int, text, text, text, text)', 'remove_resident_recipe(uuid, text)',
                           'public_kitchen_timers(text)', 'post_kitchen_timer(text, text, int, text)', 'remove_kitchen_timer(uuid, text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- =============================================================
-- 🛰️ PASSERELLE (PC portable de la résidence) : état du réseau, prévision d'encre, musique de la salle commune,
-- salle occupée et sauvegarde quotidienne. La passerelle s'identifie avec la clé du hub (Organiser → 🖨️ Imprimante).
-- =============================================================
create or replace function public.leone_hub_ok(p_token text) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from printer_agent where id and token_hash <> '' and p_token is not null and token_hash = public.leone_hash(p_token));
$$;
revoke all on function public.leone_hub_ok(text) from public, anon, authenticated;

-- 📶 état du réseau (box, Internet, DNS, Wi-Fi), envoyé toutes les 5 minutes par le hub
create table if not exists public.network_status (
  id      boolean primary key default true check (id),
  data    jsonb not null default '{}'::jsonb,
  seen_at timestamptz
);
alter table public.network_status enable row level security;
drop policy if exists "network status read" on public.network_status;
create policy "network status read" on public.network_status for select using (true);
revoke insert, update, delete on public.network_status from anon, authenticated;
insert into public.network_status (id) values (true) on conflict (id) do nothing;

create or replace function public.network_report(p_token text, p_data jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.leone_hub_ok(p_token) then raise exception 'AUTH'; end if;
  if jsonb_typeof(p_data) <> 'object' then raise exception 'INVALID'; end if;
  v := jsonb_build_object(
    'box', coalesce((p_data->>'box')::boolean, false), 'internet', coalesce((p_data->>'internet')::boolean, false),
    'dns', coalesce((p_data->>'dns')::boolean, false),
    'latency', case when (p_data->>'latency') ~ '^\d{1,5}$' then (p_data->>'latency')::int end,
    'ssid', left(coalesce(p_data->>'ssid', ''), 40),
    'signal', case when (p_data->>'signal') ~ '^\d{1,3}$' then least(100, (p_data->>'signal')::int) end);
  update network_status set data = v, seen_at = now() where id;
  return jsonb_build_object('ok', true);
end $$;
revoke all on function public.network_report(text, jsonb) from public;
grant execute on function public.network_report(text, jsonb) to anon, authenticated;

-- 🖍️ historique des niveaux d'encre (un point par jour et par cartouche) et prévision « encre à commander »
create table if not exists public.printer_ink_history (
  day   date not null,
  name  text not null,
  level int  not null,
  low   int  not null default 15,
  primary key (day, name)
);
alter table public.printer_ink_history enable row level security;
revoke all on public.printer_ink_history from anon, authenticated;

create or replace function public.printer_ink_track() returns trigger
language plpgsql security definer set search_path = public as $$
declare m jsonb;
begin
  for m in select * from jsonb_array_elements(coalesce(new.data->'markers', '[]'::jsonb)) loop
    if (m->>'level') ~ '^\d{1,3}$' then
      insert into printer_ink_history (day, name, level, low)
      values ((now() at time zone 'Europe/Paris')::date, left(m->>'name', 40), (m->>'level')::int, coalesce((m->>'low')::int, 15))
      on conflict (day, name) do update set level = excluded.level, low = excluded.low;
    end if;
  end loop;
  delete from printer_ink_history where day < (now() at time zone 'Europe/Paris')::date - 400;
  return new;
end $$;
drop trigger if exists printer_ink_track on public.printer_status;
create trigger printer_ink_track after update of data on public.printer_status for each row execute function public.printer_ink_track();

-- prévision : depuis la dernière cartouche changée (le niveau remonte de 10 points ou plus), pente moyenne par jour
create or replace function public.printer_forecast() returns jsonb
language sql stable security definer set search_path = public as $$
  with h as (
    select name, day, level, low, lag(level) over (partition by name order by day) as prev from printer_ink_history
  ), refill as (
    select name, max(day) filter (where prev is not null and level >= prev + 10) as since from h group by name
  ), pts as (
    select h.name, h.day, h.level, h.low from h join refill r using (name) where r.since is null or h.day >= r.since
  ), agg as (
    select name, min(day) as d0, max(day) as d1,
           (array_agg(level order by day))[1] as l0, (array_agg(level order by day desc))[1] as l1, (array_agg(low order by day desc))[1] as low,
           count(*) as n
    from pts group by name
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'name', name, 'level', l1, 'low', low, 'days', n,
      'perDay', case when d1 > d0 and l0 > l1 then round(((l0 - l1)::numeric / (d1 - d0)), 2) end,
      'daysLeft', case when d1 > d0 and l0 > l1 then greatest(0, floor((l1 - low) / ((l0 - l1)::numeric / (d1 - d0))))::int end,
      'history', (select jsonb_agg(jsonb_build_array(p.day, p.level) order by p.day) from printer_ink_history p where p.name = agg.name and p.day > current_date - 90)
    ) order by name), '[]'::jsonb)
  from agg;
$$;
revoke all on function public.printer_forecast() from public;
grant execute on function public.printer_forecast() to anon, authenticated;

-- 🚪 salle occupée (soirée privée, révisions, réunion…), jusqu'à 6 h ; affichée sur le site et la TV
create table if not exists public.room_busy (
  id          uuid primary key default gen_random_uuid(),
  room        text not null check (room in ('commune', 'cinema', 'cuisine', 'etude')),
  label       text not null default '' check (length(label) <= 60),
  name        text not null default '' check (length(name) <= 30),
  until       timestamptz not null,
  device_hash text not null,
  created_at  timestamptz not null default now()
);
alter table public.room_busy enable row level security;
revoke all on public.room_busy from anon;
drop policy if exists "room busy admin" on public.room_busy;
create policy "room busy admin" on public.room_busy for all using (public.is_admin()) with check (public.is_admin());

create or replace function public.public_room_busy(p_device text default null)
returns table (id uuid, room text, label text, name text, until timestamptz, is_mine boolean)
language sql stable security definer set search_path = public as $$
  select b.id, b.room, b.label, b.name, b.until, (coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and b.device_hash = public.leone_hash(p_device))
  from room_busy b where b.until > now() order by b.until limit 20;
$$;
create or replace function public.post_room_busy(p_device text, p_room text, p_label text, p_minutes int, p_name text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare dev text; rid uuid;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or p_room not in ('commune', 'cinema', 'cuisine', 'etude')
     or p_minutes is null or p_minutes not between 10 and 360 then raise exception 'INVALID'; end if;
  delete from room_busy where until < now() - interval '1 day';
  dev := public.leone_hash(p_device);
  if (select count(*) from room_busy where device_hash = dev and until > now()) >= 2 then raise exception 'RATE_LIMIT'; end if;
  insert into room_busy (room, label, name, until, device_hash)
  values (p_room, left(trim(coalesce(p_label, '')), 60), left(trim(coalesce(p_name, '')), 30), now() + make_interval(mins => p_minutes), dev) returning id into rid;
  return jsonb_build_object('id', rid);
end $$;
create or replace function public.remove_room_busy(p_id uuid, p_device text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  delete from room_busy where id = p_id and (device_hash = public.leone_hash(p_device) or public.is_admin());
  return found;
end $$;

-- 🎵 musique de la salle commune : la passerelle joue le dossier « musique » (mpv) ; les organisateurs la pilotent depuis le site
create table if not exists public.music_state (
  id      boolean primary key default true check (id),
  data    jsonb not null default '{}'::jsonb,
  seen_at timestamptz
);
alter table public.music_state enable row level security;
drop policy if exists "music state read" on public.music_state;
create policy "music state read" on public.music_state for select using (true);
revoke insert, update, delete on public.music_state from anon, authenticated;
insert into public.music_state (id) values (true) on conflict (id) do nothing;
create table if not exists public.music_cmds (
  id         bigserial primary key,
  cmd        text not null check (cmd in ('play', 'pause', 'next', 'prev', 'stop', 'vol_up', 'vol_down', 'shuffle')),
  created_at timestamptz not null default now(),
  taken      boolean not null default false
);
alter table public.music_cmds enable row level security;
revoke all on public.music_cmds from anon, authenticated;

create or replace function public.music_send(p_cmd text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  if p_cmd not in ('play', 'pause', 'next', 'prev', 'stop', 'vol_up', 'vol_down', 'shuffle') then raise exception 'INVALID'; end if;
  delete from music_cmds where created_at < now() - interval '1 hour';
  insert into music_cmds (cmd) values (p_cmd);
  return true;
end $$;
revoke all on function public.music_send(text) from public, anon;
grant execute on function public.music_send(text) to authenticated;

create or replace function public.music_poll(p_token text, p_state jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  if not public.leone_hub_ok(p_token) then raise exception 'AUTH'; end if;
  if jsonb_typeof(p_state) = 'object' then
    update music_state set seen_at = now(), data = jsonb_build_object(
      'playing', coalesce((p_state->>'playing')::boolean, false), 'title', left(coalesce(p_state->>'title', ''), 120),
      'volume', case when (p_state->>'volume') ~ '^\d{1,3}$' then least(130, (p_state->>'volume')::int) end,
      'tracks', case when (p_state->>'tracks') ~ '^\d{1,6}$' then (p_state->>'tracks')::int end) where id;
  end if;
  with c as (update music_cmds set taken = true where not taken and created_at > now() - interval '2 minutes' returning id, cmd)
  select coalesce(jsonb_agg(cmd order by id), '[]'::jsonb) into v from c;
  return jsonb_build_object('cmds', v);
end $$;
revoke all on function public.music_poll(text, jsonb) from public;
grant execute on function public.music_poll(text, jsonb) to anon, authenticated;

-- 💾 sauvegarde quotidienne par la passerelle : le CONTENU du site (sans données personnelles : ni prénoms des réponses,
-- ni abonnements, ni clés). Gardée 30 jours sur la passerelle (/var/lib/leone/sauvegardes).
create or replace function public.gateway_backup(p_token text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not public.leone_hub_ok(p_token) then raise exception 'AUTH'; end if;
  return jsonb_build_object(
    'at', now(),
    'events', (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'data', data, 'created_at', created_at)), '[]') from events),
    'announcements', (select coalesce(jsonb_agg(to_jsonb(a)), '[]') from announcements a),
    'guide', (select coalesce(jsonb_agg(to_jsonb(g)), '[]') from guide_articles g),
    'inventory_groups', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from inventory_groups x),
    'inventory_items', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from inventory_items x),
    'settings', (select coalesce(jsonb_object_agg(key, data), '{}') from settings where key not in ('tmdb', 'push')),
    'cinema_sessions', (select coalesce(jsonb_agg(to_jsonb(x) - 'device_hash'), '[]') from cinema_sessions x),
    'polls', (select coalesce(jsonb_agg(to_jsonb(x)), '[]') from polls x),
    'resident_recipes', (select coalesce(jsonb_agg(to_jsonb(x) - 'device_hash' - 'ip_hash'), '[]') from resident_recipes x),
    'counts', jsonb_build_object('responses', (select count(*) from responses), 'photos', (select count(*) from event_photos)));
end $$;
revoke all on function public.gateway_backup(text) from public;
grant execute on function public.gateway_backup(text) to anon, authenticated;

do $$
declare f text;
begin
  foreach f in array array['public_room_busy(text)', 'post_room_busy(text, text, text, int, text)', 'remove_room_busy(uuid, text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- =============================================================
-- 🎮 SALONS DE JEU (js/salon.js) : un seul moteur pour tous les jeux « chacun son téléphone »
-- (dessin téléphone, petit bac, puissance 4, morpion géant, échecs, bataille navale, cartes, killer, enquête…).
-- Les règles sont dans le site ; la base garde l'état, vérifie qui joue (place + tour), évite les écrasements (p_ver)
-- et ne donne à chacun QUE sa partie privée (main de cartes, flotte, cible, rôle).
-- =============================================================
create table if not exists public.rooms (
  code       text primary key check (code ~ '^[A-Z]{4}$'),
  kind       text not null check (kind ~ '^[a-z0-9]{2,16}$'),
  status     text not null default 'lobby' check (status in ('lobby', 'play', 'over')),
  state      jsonb not null default '{}'::jsonb,
  turn       int,                       -- place qui doit jouer ; vide = tout le monde
  ver        int not null default 0,
  max_seats  int not null default 12 check (max_seats between 2 and 30),
  host_hash  text not null,
  ip_hash    text,
  phase_at   timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '2 days',
  created_at timestamptz not null default now()
);
create table if not exists public.room_players (
  code        text not null references public.rooms(code) on delete cascade,
  seat        int not null,
  name        text not null check (length(name) between 1 and 24),
  name_key    text not null,
  device_hash text not null,
  priv        jsonb,
  joined_at   timestamptz not null default now(),
  primary key (code, seat),
  unique (code, device_hash),
  unique (code, name_key)
);
create table if not exists public.room_entries (
  code text not null references public.rooms(code) on delete cascade,
  k    text not null check (k ~ '^[a-z0-9:_-]{1,40}$'),
  seat int not null,
  data jsonb not null,
  primary key (code, k, seat)
);
create index if not exists room_players_dev on public.room_players (device_hash);
alter table public.rooms enable row level security;
alter table public.room_players enable row level security;
alter table public.room_entries enable row level security;
revoke all on public.rooms, public.room_players, public.room_entries from anon, authenticated;

create or replace function public.leone_room_days(p_kind text) returns interval language sql immutable as $$
  select case when p_kind = 'echecs' then interval '45 days' when p_kind = 'killer' then interval '21 days'
              when p_kind in ('p4', 'morpion', 'navale') then interval '14 days' else interval '2 days' end;
$$;
create or replace function public.leone_room_join(p_code text, p_dev text, p_name text) returns int
language plpgsql security definer set search_path = public as $$
declare g rooms; s int; nm text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  select * into g from rooms where code = upper(trim(coalesce(p_code, ''))) for update;
  if g.code is null then raise exception 'ROOM_NOT_FOUND'; end if;
  select seat into s from room_players where code = g.code and device_hash = p_dev;
  if s is not null then return s; end if;
  if length(nm) not between 1 and 24 or public.leone_name_key(nm) = '' then raise exception 'INVALID'; end if;
  -- un écran (projecteur) peut se brancher en cours de partie sur « Essaye de ne pas rire »
  if g.status <> 'lobby' and not (g.kind = 'rire' and nm ~ '^Écran( [2-4])?$') then raise exception 'ROOM_STARTED'; end if;
  if (select count(*) from room_players where code = g.code) >= g.max_seats then raise exception 'ROOM_FULL'; end if;
  if exists (select 1 from room_players where code = g.code and name_key = public.leone_name_key(nm)) then raise exception 'ROOM_NAME'; end if;
  select coalesce(max(seat) + 1, 0) into s from room_players where code = g.code;
  insert into room_players (code, seat, name, name_key, device_hash) values (g.code, s, nm, public.leone_name_key(nm), p_dev);
  update rooms set ver = ver + 1 where code = g.code;
  return s;
end $$;

-- Erreurs : INVALID, RATE_LIMIT
create or replace function public.room_create(p_device text, p_kind text, p_name text, p_max int default 12, p_state jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = public as $$
declare c text; i int; dev text; iph text := public.leone_client_ip_hash(); alpha text := 'ABCDEFGHJKMNPQRSTUVWXYZ';
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or coalesce(p_kind, '') !~ '^[a-z0-9]{2,16}$' or p_max not between 2 and 30
     or jsonb_typeof(p_state) is distinct from 'object' or length(p_state::text) > 20000 then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  delete from rooms where expires_at < now();
  if (select count(*) from rooms where host_hash = dev and created_at > now() - interval '1 hour') >= 10
     or (iph is not null and (select count(*) from rooms where ip_hash = iph and created_at > now() - interval '1 hour') >= 40)
     or (select count(*) from rooms) >= 2000 then raise exception 'RATE_LIMIT'; end if;
  loop
    c := ''; for i in 1..4 loop c := c || substr(alpha, 1 + floor(random() * 23)::int, 1); end loop;
    exit when not exists (select 1 from rooms where code = c) and not exists (select 1 from imp_games where code = c) and not exists (select 1 from ww_games where code = c);
  end loop;
  insert into rooms (code, kind, max_seats, host_hash, ip_hash, state, expires_at) values (c, p_kind, p_max, dev, iph, p_state, now() + public.leone_room_days(p_kind));
  perform public.leone_room_join(c, dev, p_name);
  return jsonb_build_object('code', c);
end $$;

-- Erreurs : INVALID, ROOM_NOT_FOUND, ROOM_STARTED, ROOM_FULL, ROOM_NAME
create or replace function public.room_join(p_code text, p_device text, p_name text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  return jsonb_build_object('seat', public.leone_room_join(p_code, public.leone_hash(p_device), p_name));
end $$;

-- état vu par ce téléphone ; réponse minuscule si rien n'a changé depuis p_ver
create or replace function public.room_get(p_code text, p_device text, p_ver int default -1) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare g rooms; me room_players; dev text;
begin
  select * into g from rooms where code = upper(trim(coalesce(p_code, ''))) and expires_at > now();
  if g.code is null then raise exception 'ROOM_NOT_FOUND'; end if;
  if g.ver = p_ver then return jsonb_build_object('ver', g.ver, 'same', true); end if;
  dev := public.leone_hash(coalesce(p_device, ''));
  select * into me from room_players where code = g.code and device_hash = dev;
  return jsonb_build_object('code', g.code, 'kind', g.kind, 'status', g.status, 'ver', g.ver, 'turn', g.turn, 'max', g.max_seats,
    'host', g.host_hash = dev, 'seat', me.seat, 'priv', me.priv,
    'state', case when me.seat is null and g.status <> 'lobby' then null else g.state end,
    'age', round(extract(epoch from now() - g.phase_at) * 1000),
    'players', (select coalesce(jsonb_agg(jsonb_build_object('seat', p.seat, 'name', p.name, 'host', p.device_hash = g.host_hash) order by p.seat), '[]') from room_players p where p.code = g.code),
    'have', case when me.seat is null then '[]'::jsonb else (select coalesce(jsonb_agg(jsonb_build_array(e.k, e.seat)), '[]') from room_entries e where e.code = g.code) end);
end $$;

-- contenus déposés par les joueurs (dessins, réponses) : joueurs du salon seulement
create or replace function public.room_read(p_code text, p_device text, p_keys text[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare v_code text := upper(trim(coalesce(p_code, '')));
begin
  if not exists (select 1 from room_players where code = v_code and device_hash = public.leone_hash(coalesce(p_device, ''))) then raise exception 'ROOM_NOT_FOUND'; end if;
  return (select coalesce(jsonb_agg(jsonb_build_object('k', e.k, 'seat', e.seat, 'data', e.data)), '[]') from room_entries e where e.code = v_code and e.k = any(p_keys[1:60]));
end $$;

create or replace function public.room_put(p_code text, p_device text, p_k text, p_data jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare g rooms; s int;
begin
  select * into g from rooms where code = upper(trim(coalesce(p_code, ''))) for update;
  select seat into s from room_players where code = g.code and device_hash = public.leone_hash(coalesce(p_device, ''));
  if s is null then raise exception 'ROOM_NOT_FOUND'; end if;
  if coalesce(p_k, '') !~ '^[a-z0-9:_-]{1,40}$' or p_data is null or length(p_data::text) > 60000 then raise exception 'INVALID'; end if;
  if (select count(*) from room_entries where code = g.code) >= 1200 then raise exception 'RATE_LIMIT'; end if;
  insert into room_entries (code, k, seat, data) values (g.code, p_k, s, p_data) on conflict (code, k, seat) do update set data = excluded.data;
  update rooms set ver = ver + 1 where code = g.code;
  return true;
end $$;

-- jouer : remplace l'état si personne n'a joué entre-temps. p_priv = { "place": données privées }. p_phase : relance le chrono.
-- Erreurs : ROOM_NOT_FOUND, ROOM_CONFLICT (relire puis rejouer), ROOM_TURN, INVALID
create or replace function public.room_move(p_code text, p_device text, p_ver int, p_state jsonb, p_status text default 'play',
  p_turn int default null, p_priv jsonb default null, p_phase boolean default true, p_clear boolean default false) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g rooms; s int; dev text := public.leone_hash(coalesce(p_device, ''));
begin
  select * into g from rooms where code = upper(trim(coalesce(p_code, ''))) for update;
  select seat into s from room_players where code = g.code and device_hash = dev;
  if s is null then raise exception 'ROOM_NOT_FOUND'; end if;
  if g.ver <> p_ver then raise exception 'ROOM_CONFLICT'; end if;
  if p_status not in ('lobby', 'play', 'over') or jsonb_typeof(p_state) is distinct from 'object' or length(p_state::text) > 120000
     or (p_priv is not null and (jsonb_typeof(p_priv) <> 'object' or length(p_priv::text) > 60000)) then raise exception 'INVALID'; end if;
  if g.status <> 'play' and g.host_hash <> dev then raise exception 'ROOM_TURN'; end if;            -- l'hôte lance et relance
  if g.status = 'play' and g.turn is not null and g.turn <> s and not (g.host_hash = dev and g.phase_at < now() - interval '45 seconds')
     then raise exception 'ROOM_TURN'; end if;                                                        -- l'hôte débloque un joueur parti
  if p_clear then delete from room_entries where code = g.code; end if;
  if p_priv is not null then update room_players set priv = coalesce(priv, '{}'::jsonb) || (p_priv -> seat::text) where code = g.code and p_priv ? seat::text; end if;
  update rooms set state = p_state, status = p_status, turn = p_turn, ver = ver + 1, phase_at = case when p_phase then now() else phase_at end,
    expires_at = now() + public.leone_room_days(kind) where code = g.code returning ver into g.ver;
  return jsonb_build_object('ver', g.ver);
end $$;

-- quitter (ou, pour l'hôte, retirer quelqu'un) ; l'hôte qui part ferme le salon
create or replace function public.room_leave(p_code text, p_device text, p_seat int default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare g rooms; s int; dev text := public.leone_hash(coalesce(p_device, ''));
begin
  select * into g from rooms where code = upper(trim(coalesce(p_code, ''))) for update;
  select seat into s from room_players where code = g.code and device_hash = dev;
  if s is null then return false; end if;
  if p_seat is not null and p_seat <> s then
    if g.host_hash <> dev or g.status = 'play' then raise exception 'ROOM_TURN'; end if;
    delete from room_players where code = g.code and seat = p_seat;
  elsif g.host_hash = dev then delete from rooms where code = g.code; return true;
  elsif g.status = 'play' then raise exception 'ROOM_STARTED';
  else delete from room_players where code = g.code and seat = s; end if;
  update rooms set ver = ver + 1 where code = g.code;
  return true;
end $$;

create or replace function public.room_mine(p_device text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('code', r.code, 'kind', r.kind, 'status', r.status, 'my_turn', r.status = 'play' and r.turn = p.seat,
      'with', (select coalesce(jsonb_agg(o.name order by o.seat), '[]') from room_players o where o.code = r.code and o.seat <> p.seat), 'at', r.phase_at)
      order by (r.status = 'play' and r.turn = p.seat) desc nulls last, r.phase_at desc), '[]')
  from room_players p join rooms r on r.code = p.code
  where coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and p.device_hash = public.leone_hash(p_device) and r.expires_at > now() and (r.status <> 'over' or r.phase_at > now() - interval '1 day');
$$;
-- 📽️ affiche la partie sur le projecteur : l'hôte du salon, avec le code à 6 chiffres du projecteur (inutile pour un organisateur)
-- p_cmd : open (ouvre l'écran du jeu, adresse fixe), ok (touche OK), volup, voldown
create or replace function public.room_projector(p_code text, p_device text, p_remote text, p_cmd text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare g rooms; err text;
begin
  select * into g from rooms where code = upper(trim(coalesce(p_code, ''))) and expires_at > now();
  if g.code is null or g.kind <> 'rire' or coalesce(p_device, '') !~ '^[0-9a-f]{32,128}$' or g.host_hash <> public.leone_hash(p_device) then raise exception 'ROOM_NOT_FOUND'; end if;
  if p_cmd is null or p_cmd not in ('open', 'ok', 'volup', 'voldown') then raise exception 'INVALID'; end if;
  if not public.is_admin() then
    err := public.cinema_remote_check(p_remote);
    if err <> '' then return jsonb_build_object('error', err); end if;
  end if;
  if (select count(*) from cinema_commands where src = 'remote' and created_at > now() - interval '1 minute') >= 40 then return jsonb_build_object('error', 'RATE'); end if;
  insert into cinema_commands (cmd, arg, src) values (case when p_cmd = 'open' then 'openurl' else p_cmd end,
    case when p_cmd = 'open' then 'https://jk-asfc.github.io/portfolio/#/salon/' || g.code || '/ecran' else '' end, 'remote');
  return jsonb_build_object('ok', true);
end $$;

-- 🔗 liens courts « Partager » d'Instagram et de TikTok : la base suit la redirection et ne rend que le numéro de la vidéo
create table if not exists public.video_links (url text primary key, kind text, vid text, ip_hash text, at timestamptz not null default now());
alter table public.video_links enable row level security;
revoke all on public.video_links from anon, authenticated;
create or replace function public.video_link(p_url text) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare u text := trim(coalesce(p_url, '')); iph text := public.leone_client_ip_hash(); v video_links; r record; loc text; m text[];
begin
  if length(u) > 200 or u !~ '^https://((www\.)?instagram\.com/share/[A-Za-z0-9_/-]+|(vm|vt)\.tiktok\.com/[A-Za-z0-9_-]+/?|(www\.|m\.)?tiktok\.com/t/[A-Za-z0-9_-]+/?)$' then raise exception 'INVALID'; end if;
  delete from video_links where at < now() - interval '2 days';
  select * into v from video_links where url = u and vid is not null;
  if v.url is not null then return jsonb_build_object('k', v.kind, 'id', v.vid); end if;
  if (iph is not null and (select count(*) from video_links where ip_hash = iph and at > now() - interval '1 hour') >= 120) or (select count(*) from video_links where at > now() - interval '1 hour') >= 400 then raise exception 'RATE_LIMIT'; end if;
  begin perform http_set_curlopt('CURLOPT_TIMEOUT', '6'); exception when others then null; end;
  begin
    select * into r from http_get(u);
    select string_agg(h.value, ' ') into loc from unnest(r.headers) h where lower(h.field) = 'location';
    if u ~ 'instagram' then m := regexp_match(coalesce(loc, ''), '/(?:reels?|p|tv)/([A-Za-z0-9_-]{5,40})'); if m is not null then v.kind := 'i'; v.vid := m[1]; end if;
    else m := regexp_match(coalesce(loc, ''), '/(?:video|photo|v)/([0-9]{8,25})'); if m is not null then v.kind := 't'; v.vid := m[1]; end if; end if;
  exception when others then null;
  end;
  insert into video_links (url, kind, vid, ip_hash) values (u, v.kind, v.vid, iph) on conflict (url) do update set kind = excluded.kind, vid = excluded.vid, at = now();
  return case when v.vid is null then '{}'::jsonb else jsonb_build_object('k', v.kind, 'id', v.vid) end;
end $$;
revoke all on function public.leone_room_join(text, text, text), public.leone_room_days(text) from public, anon, authenticated;
do $$
declare f text;
begin
  foreach f in array array['room_create(text, text, text, int, jsonb)', 'room_join(text, text, text)', 'room_get(text, text, int)', 'room_read(text, text, text[])',
    'room_put(text, text, text, jsonb)', 'room_move(text, text, int, jsonb, text, int, jsonb, boolean, boolean)', 'room_leave(text, text, int)', 'room_mine(text)', 'room_projector(text, text, text, text)', 'video_link(text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- =============================================================
-- 🏆 CONCOURS (js/concours.js) : chips, aliments, cuisine. Dégustation à l'aveugle : le nom d'un numéro n'est donné qu'à la fin.
-- =============================================================
create table if not exists public.contests (
  id uuid primary key default gen_random_uuid(),
  data jsonb not null,                 -- { t, note, blind, crit: [[FR, EN]], items: ["nom du n° 1", …] }
  status text not null default 'open' check (status in ('open', 'done')),
  jury text,                           -- code du jury (facultatif, vu seulement par les organisateurs)
  created_at timestamptz not null default now()
);
create table if not exists public.contest_votes (
  contest_id uuid not null references public.contests(id) on delete cascade,
  device_hash text not null, item int not null, scores int[] not null, guess text, jury boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (contest_id, device_hash, item)
);
alter table public.contests enable row level security;
alter table public.contest_votes enable row level security;
revoke all on public.contests, public.contest_votes from anon, authenticated;

create or replace function public.contests_public(p_device text) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'status', c.status, 'at', c.created_at,
    'data', case when c.status = 'open' and coalesce((c.data->>'blind')::boolean, false) and not public.is_admin() then c.data - 'items' else c.data end,
    'n', jsonb_array_length(c.data->'items'),
    -- les goûts possibles, dans l'ordre alphabétique : ne dit pas quel numéro est quoi
    'names', (select jsonb_agg(x order by x) from jsonb_array_elements_text(c.data->'items') x),
    'has_jury', c.jury is not null, 'jury', case when public.is_admin() then c.jury end,
    'voters', (select count(distinct device_hash) from contest_votes v where v.contest_id = c.id),
    'mine', (select coalesce(jsonb_object_agg(v.item, jsonb_build_object('s', to_jsonb(v.scores), 'g', v.guess)), '{}') from contest_votes v
             where v.contest_id = c.id and coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and v.device_hash = public.leone_hash(p_device)),
    'results', case when c.status = 'done' then (select coalesce(jsonb_agg(r), '[]') from (
        select v.item, count(*)::int n, round(avg(m.a), 2) avg, round(avg(m.a) filter (where v.jury), 2) jury,
               (select jsonb_agg(z.a order by z.o) from (select o, round(avg(s), 1) a from contest_votes w, unnest(w.scores) with ordinality u(s, o) where w.contest_id = c.id and w.item = v.item group by o) z) crit,
               count(v.guess)::int guesses, (count(*) filter (where v.guess = c.data->'items'->>(v.item - 1)))::int good
        from contest_votes v, lateral (select avg(s) a from unnest(v.scores) s) m where v.contest_id = c.id group by v.item) r) end
    ) order by (c.status = 'open') desc, c.created_at desc), '[]')
  from (select * from contests order by (status = 'open') desc, created_at desc limit 20) c;
$$;

create or replace function public.contest_vote(p_id uuid, p_device text, p_item int, p_scores int[], p_guess text, p_jury text) returns boolean
language plpgsql security definer set search_path = public as $$
declare c contests; dev text;
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  select * into c from contests where id = p_id;
  if c.id is null then raise exception 'NOT_FOUND'; end if;
  if c.status <> 'open' then raise exception 'CLOSED'; end if;
  if p_item is null or p_item not between 1 and jsonb_array_length(c.data->'items') or p_scores is null
     or coalesce(array_length(p_scores, 1), 0) <> jsonb_array_length(c.data->'crit') or exists (select 1 from unnest(p_scores) s where s is null or s not between 1 and 5)
     or (p_guess is not null and not exists (select 1 from jsonb_array_elements_text(c.data->'items') x where x = p_guess)) then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  p_jury := upper(trim(coalesce(p_jury, '')));
  if p_jury <> '' and p_jury is distinct from c.jury then raise exception 'NOT_FOUND'; end if;
  if (select count(distinct device_hash) from contest_votes where contest_id = p_id) >= 400 then raise exception 'FULL'; end if;
  insert into contest_votes (contest_id, device_hash, item, scores, guess, jury) values (p_id, dev, p_item, p_scores, p_guess, p_jury <> '')
  on conflict (contest_id, device_hash, item) do update set scores = excluded.scores, guess = excluded.guess, jury = contest_votes.jury or excluded.jury, created_at = now();
  return true;
end $$;

create or replace function public.contest_save(p_data jsonb, p_jury text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v uuid;
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  if jsonb_typeof(p_data) is distinct from 'object' or length(p_data::text) > 8000 or length(trim(coalesce(p_data->>'t', ''))) not between 3 and 80
     or jsonb_typeof(p_data->'items') is distinct from 'array' or jsonb_array_length(p_data->'items') not between 2 and 40
     or jsonb_typeof(p_data->'crit') is distinct from 'array' or jsonb_array_length(p_data->'crit') not between 1 and 6 then raise exception 'INVALID'; end if;
  insert into contests (data, jury) values (p_data, nullif(upper(trim(left(coalesce(p_jury, ''), 12))), '')) returning id into v;
  return v;
end $$;

create or replace function public.contest_set(p_id uuid, p_status text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  if p_status = 'delete' then delete from contests where id = p_id;
  elsif p_status in ('open', 'done') then update contests set status = p_status where id = p_id;
  else raise exception 'INVALID'; end if;
  return true;
end $$;

-- =============================================================
-- 🗣️ ÉCHANGE DE LANGUES et 🌍 MUR DES PAYS (js/voisins.js)
-- =============================================================
create table if not exists public.lang_swaps (
  id uuid primary key default gen_random_uuid(),
  device_hash text not null unique, ip_hash text,
  name text not null check (length(name) between 1 and 24), contact text not null check (length(contact) <= 80), note text not null default '' check (length(note) <= 160),
  speaks text[] not null, wants text[] not null,
  created_at timestamptz not null default now(), expires_at timestamptz not null default now() + interval '180 days'
);
create table if not exists public.country_pins (device_hash text primary key, ip_hash text, cc text not null check (cc ~ '^[A-Z]{2}$'), created_at timestamptz not null default now());
alter table public.lang_swaps enable row level security;
alter table public.country_pins enable row level security;
revoke all on public.lang_swaps, public.country_pins from anon, authenticated;

create or replace function public.swaps_public(p_device text) returns jsonb
language sql stable security definer set search_path = public as $$
  with d as (select case when coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' then public.leone_hash(p_device) end h)
  select jsonb_build_object(
    'swaps', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'name', s.name, 'contact', s.contact, 'note', s.note, 'speaks', to_jsonb(s.speaks), 'wants', to_jsonb(s.wants), 'mine', coalesce(s.device_hash = d.h, false)) order by s.created_at desc), '[]')
              from (select * from lang_swaps where expires_at > now() order by created_at desc limit 200) s, d),
    'countries', (select coalesce(jsonb_object_agg(cc, n), '{}') from (select cc, count(*)::int n from country_pins group by cc) x),
    'cc', (select p.cc from country_pins p, d where p.device_hash = d.h));
$$;

create or replace function public.swap_save(p_device text, p_name text, p_contact text, p_speaks text[], p_wants text[], p_note text) returns boolean
language plpgsql security definer set search_path = public as $$
declare dev text; iph text := public.leone_client_ip_hash();
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device); p_name := trim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g')); p_contact := trim(coalesce(p_contact, ''));
  if length(p_name) not between 1 and 24 or length(p_contact) not between 2 and 80 or coalesce(array_length(p_speaks, 1), 0) not between 1 and 6 or coalesce(array_length(p_wants, 1), 0) not between 1 and 6
     or exists (select 1 from unnest(p_speaks || p_wants) x where x is null or x !~ '^[a-z]{2,4}$') then raise exception 'INVALID'; end if;
  delete from lang_swaps where expires_at < now();
  if iph is not null and not exists (select 1 from lang_swaps where device_hash = dev) and (select count(*) from lang_swaps where ip_hash = iph and created_at > now() - interval '1 hour') >= 15 then raise exception 'RATE_LIMIT'; end if;
  insert into lang_swaps (device_hash, ip_hash, name, contact, note, speaks, wants) values (dev, iph, p_name, p_contact, left(trim(coalesce(p_note, '')), 160), p_speaks, p_wants)
  on conflict (device_hash) do update set name = excluded.name, contact = excluded.contact, note = excluded.note, speaks = excluded.speaks, wants = excluded.wants, expires_at = excluded.expires_at;
  return true;
end $$;

create or replace function public.swap_delete(p_device text, p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from lang_swaps where id = p_id and (public.is_admin() or (coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and device_hash = public.leone_hash(p_device)));
  if not found then raise exception 'NOT_FOUND'; end if;
  return true;
end $$;

create or replace function public.country_set(p_device text, p_cc text) returns boolean
language plpgsql security definer set search_path = public as $$
declare dev text; iph text := public.leone_client_ip_hash();
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or (coalesce(p_cc, '') <> '' and p_cc !~ '^[A-Z]{2}$') then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  if coalesce(p_cc, '') = '' then delete from country_pins where device_hash = dev; return true; end if;
  if iph is not null and not exists (select 1 from country_pins where device_hash = dev) and (select count(*) from country_pins where ip_hash = iph and created_at > now() - interval '1 hour') >= 40 then raise exception 'RATE_LIMIT'; end if;
  insert into country_pins (device_hash, ip_hash, cc) values (dev, iph, p_cc) on conflict (device_hash) do update set cc = excluded.cc;
  return true;
end $$;

-- =============================================================
-- 📺 TÉLÉCOMMANDE DE LA TV et 🎨 DESSINS À L'ÉCRAN (js/ecran.js, js/tv.js)
-- La TV affiche un code ; seuls des ordres fixes passent (jamais de texte libre).
-- =============================================================
create table if not exists public.tv_screens (code text primary key check (code ~ '^[A-Z]{4}$'), seen_at timestamptz not null default now());
create table if not exists public.tv_cmds (id bigserial primary key, code text not null, cmd text not null check (cmd in ('next', 'prev', 'pause', 'wake')), device_hash text not null, created_at timestamptz not null default now());
create table if not exists public.tv_tries (device_hash text not null, ip_hash text, created_at timestamptz not null default now());
create table if not exists public.tv_drawings (
  id uuid primary key default gen_random_uuid(), name text not null default '' check (length(name) <= 24), data jsonb not null,
  status text not null default 'new' check (status in ('new', 'ok')), device_hash text not null, ip_hash text, created_at timestamptz not null default now()
);
alter table public.tv_screens enable row level security;
alter table public.tv_cmds enable row level security;
alter table public.tv_tries enable row level security;
alter table public.tv_drawings enable row level security;
revoke all on public.tv_screens, public.tv_cmds, public.tv_tries, public.tv_drawings from anon, authenticated;

create or replace function public.tv_poll(p_code text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare v jsonb;
begin
  if coalesce(p_code, '') !~ '^[A-Z]{4}$' then raise exception 'INVALID'; end if;
  delete from tv_screens where seen_at < now() - interval '1 hour';
  if not exists (select 1 from tv_screens where code = p_code) and (select count(*) from tv_screens) >= 50 then raise exception 'FULL'; end if;
  insert into tv_screens (code) values (p_code) on conflict (code) do update set seen_at = now();
  with c as (delete from tv_cmds where code = p_code or created_at < now() - interval '1 minute' returning id, code, cmd, created_at)
  select coalesce(jsonb_agg(cmd order by id), '[]') into v from c where code = p_code and created_at > now() - interval '30 seconds';
  return jsonb_build_object('cmds', v);
end $$;

create or replace function public.tv_send(p_device text, p_code text, p_cmd text) returns boolean
language plpgsql security definer set search_path = public as $$
declare dev text; iph text := public.leone_client_ip_hash();
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or p_cmd not in ('next', 'prev', 'pause', 'wake') or p_cmd is null then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device); p_code := upper(trim(coalesce(p_code, '')));
  delete from tv_tries where created_at < now() - interval '10 minutes';
  if (select count(*) from tv_tries where device_hash = dev or (iph is not null and ip_hash = iph)) >= 25 then raise exception 'RATE_LIMIT'; end if;
  if not exists (select 1 from tv_screens where code = p_code and seen_at > now() - interval '40 seconds') then
    insert into tv_tries (device_hash, ip_hash) values (dev, iph); -- code faux : au bout de 25 essais, on attend
    return false;
  end if;
  if (select count(*) from tv_cmds where device_hash = dev and created_at > now() - interval '10 seconds') >= 12 then raise exception 'RATE_LIMIT'; end if;
  insert into tv_cmds (code, cmd, device_hash) values (p_code, p_cmd, dev);
  return true;
end $$;

create or replace function public.drawing_send(p_device text, p_name text, p_data jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare dev text; iph text := public.leone_client_ip_hash();
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or jsonb_typeof(p_data->'s') is distinct from 'array' or jsonb_array_length(p_data->'s') < 1 or length(p_data::text) > 70000 then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  delete from tv_drawings where created_at < now() - interval '60 days';
  if (select count(*) from tv_drawings where device_hash = dev and created_at > now() - interval '1 day') >= 5
     or (iph is not null and (select count(*) from tv_drawings where ip_hash = iph and created_at > now() - interval '1 hour') >= 20)
     or (select count(*) from tv_drawings where status = 'new') >= 200 then raise exception 'RATE_LIMIT'; end if;
  insert into tv_drawings (name, data, device_hash, ip_hash) values (left(trim(coalesce(p_name, '')), 24), jsonb_build_object('s', p_data->'s'), dev, iph);
  return true;
end $$;

-- p_all : en attente aussi (organisateurs)
create or replace function public.drawings_list(p_all boolean default false) returns jsonb
language sql stable security definer set search_path = public as $$
  select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'name', x.name, 'data', x.data, 'status', x.status, 'at', x.created_at)), '[]') from (
    select * from tv_drawings where status = 'ok' or (coalesce(p_all, false) and public.is_admin()) order by (status = 'new') desc, created_at desc limit 12) x;
$$;

create or replace function public.drawing_set(p_id uuid, p_ok boolean) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  if p_ok then update tv_drawings set status = 'ok' where id = p_id; else delete from tv_drawings where id = p_id; end if;
  return true;
end $$;

do $$
declare f text;
begin
  foreach f in array array['contests_public(text)', 'contest_vote(uuid, text, int, int[], text, text)', 'swaps_public(text)', 'swap_save(text, text, text, text[], text[], text)', 'swap_delete(text, uuid)',
    'country_set(text, text)', 'tv_poll(text)', 'tv_send(text, text, text)', 'drawing_send(text, text, jsonb)', 'drawings_list(boolean)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
  foreach f in array array['contest_save(jsonb, text)', 'contest_set(uuid, text)', 'drawing_set(uuid, boolean)'] loop
    execute format('revoke all on function public.%s from public, anon', f);
    execute format('grant execute on function public.%s to authenticated', f);
  end loop;
end $$;

-- =============================================================
-- 📷 PHOTOS DES RECETTES CUISINÉES PAR LES RÉSIDENTS (Cuisine → fiche recette)
-- Invisibles tant qu'un organisateur ne les a pas validées (Organiser → Photos). 6 par jour et par appareil.
-- recipe_id : identifiant d'une recette du site (js/kitchen-*.js), en minuscules, chiffres et tirets.
-- =============================================================
create table if not exists public.recipe_photos (
  id          uuid primary key default gen_random_uuid(),
  recipe_id   text not null check (recipe_id ~ '^[a-z0-9-]{2,60}$'),
  path        text not null unique check (path ~ '^gallery/[0-9]{4}/[0-9a-f-]{36}\.jpg$'),
  caption     text not null default '' check (length(caption) <= 140),
  status      text not null default 'pending' check (status in ('pending', 'approved')),
  device_hash text not null,
  ip_hash     text,
  created_at  timestamptz not null default now()
);
create index if not exists recipe_photos_recipe_idx on public.recipe_photos(recipe_id, status);
alter table public.recipe_photos enable row level security;
drop policy if exists "recipe photos admin" on public.recipe_photos;
create policy "recipe photos admin" on public.recipe_photos for all using (public.is_admin()) with check (public.is_admin());
revoke all on public.recipe_photos from anon;

create or replace function public.public_recipe_photos(p_recipe text)
returns table (id uuid, path text, caption text, created_at timestamptz)
language sql stable security definer set search_path = public as $$
  select p.id, p.path, p.caption, p.created_at from recipe_photos p
  where p.recipe_id = p_recipe and p.status = 'approved' order by p.created_at desc limit 24;
$$;

-- Erreurs : INVALID, RATE_LIMIT
create or replace function public.submit_recipe_photo(p_recipe text, p_device text, p_path text, p_caption text)
returns boolean language plpgsql security definer set search_path = public as $$
declare dev text; iph text := public.leone_client_ip_hash();
begin
  if p_device is null or p_device !~ '^[0-9a-f]{32,128}$' or coalesce(p_recipe, '') !~ '^[a-z0-9-]{2,60}$'
     or coalesce(p_path, '') !~ '^gallery/[0-9]{4}/[0-9a-f-]{36}\.jpg$' or not public.leone_upload_exists(p_path) then raise exception 'INVALID'; end if;
  dev := public.leone_hash(p_device);
  if (select count(*) from recipe_photos where device_hash = dev and created_at > now() - interval '24 hours') >= 6
     or (iph is not null and (select count(*) from recipe_photos where ip_hash = iph and created_at > now() - interval '1 hour') >= 20) then raise exception 'RATE_LIMIT'; end if;
  insert into recipe_photos (recipe_id, path, caption, device_hash, ip_hash)
  values (p_recipe, p_path, left(trim(coalesce(p_caption, '')), 140), dev, iph);
  return true;
end;
$$;

do $$
declare f text;
begin
  foreach f in array array['public_recipe_photos(text)', 'submit_recipe_photo(text, text, text, text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- =============================================================
-- 🎶 PLAYLIST (playlist.html, playlist-ecran.html) : chacun dépose ses musiques, sans compte.
-- Deux listes : « soiree » et « karaoke ». Trois sortes de morceaux : lien YouTube (vérifié tout de suite), fichier audio,
-- ou titre à retrouver sur YouTube (state = 'todo') : la régie de la passerelle le cherche (tools/cinema-regie/playlist_hub.py).
-- Un lien Spotify donne le titre et l'artiste, puis suit le même chemin. Les organisateurs peuvent tout retirer.
-- =============================================================
create table if not exists public.playlist_items (
  id          uuid primary key default gen_random_uuid(),
  list        text not null check (list in ('soiree', 'karaoke')),
  kind        text not null check (kind in ('yt', 'file')),
  state       text not null default 'ok' check (state in ('ok', 'todo', 'ko')),
  title       text not null check (length(title) between 1 and 140),
  artist      text not null default '' check (length(artist) <= 80),
  yt          text check (yt ~ '^[A-Za-z0-9_-]{11}$'),
  alts        text[] not null default '{}',      -- autres vidéos possibles, si la première refuse d'être lue
  path        text,
  dur         int check (dur between 1 and 7200),
  img         text not null default '',
  by_name     text not null default '' check (length(by_name) <= 24),
  device_hash text not null,
  ip_hash     text,
  created_at  timestamptz not null default now(),
  top_at      timestamptz,                       -- « passer ensuite »
  plays       int not null default 0,
  played_at   timestamptz,
  fails       int not null default 0
);
create unique index if not exists playlist_items_yt on public.playlist_items (list, yt) where yt is not null;
create index if not exists playlist_items_dev on public.playlist_items (device_hash, created_at);
create table if not exists public.playlist_ctl (
  id         boolean primary key default true check (id),
  open       boolean not null default true,
  mode       text not null default 'soiree' check (mode in ('soiree', 'karaoke')),
  paused     boolean not null default false,
  skip       int not null default 0,
  key_hash   text,                                -- clé de l'écran en cours (une seule diffusion à la fois)
  now_id     uuid,
  screen_at  timestamptz,
  hub_at     timestamptz
);
insert into public.playlist_ctl (id) values (true) on conflict (id) do nothing;
create table if not exists public.playlist_hits (device_hash text not null, ip_hash text, at timestamptz not null default now());
create index if not exists playlist_hits_at on public.playlist_hits (at);
alter table public.playlist_items enable row level security;
alter table public.playlist_ctl enable row level security;
alter table public.playlist_hits enable row level security;
revoke all on public.playlist_items, public.playlist_ctl, public.playlist_hits from anon, authenticated;

-- fichiers audio : 15 Mo chacun, 150 fichiers et 600 Mo en tout
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('playlist', 'playlist', true, 15728640, array['audio/mpeg', 'audio/mp4', 'audio/aac', 'audio/ogg', 'audio/wav', 'audio/flac'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
create or replace function public.playlist_upload_allowed(p_name text) returns boolean
language sql stable security definer set search_path = public, storage as $$
  select coalesce(p_name, '') ~ '^[0-9a-f-]{36}\.(mp3|m4a|aac|ogg|opus|wav|flac)$'
     and (select open from playlist_ctl)
     and (select count(*) < 150 and coalesce(sum((metadata->>'size')::bigint), 0) < 629145600
            and count(*) filter (where created_at > now() - interval '1 hour') < 60
          from storage.objects where bucket_id = 'playlist');
$$;
drop policy if exists "playlist insert" on storage.objects;
drop policy if exists "playlist admin select" on storage.objects;
drop policy if exists "playlist admin delete" on storage.objects;
create policy "playlist insert" on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'playlist' and public.playlist_upload_allowed(name));
create policy "playlist admin select" on storage.objects for select to authenticated using (bucket_id = 'playlist' and public.is_admin());
create policy "playlist admin delete" on storage.objects for delete to authenticated using (bucket_id = 'playlist' and public.is_admin());

create or replace function public.playlist_clean(p text, n int) returns text
language sql immutable as $$
  select trim(left(trim(regexp_replace(regexp_replace(coalesce(p, ''), '[[:cntrl:]]', ' ', 'g'), '[[:space:]]+', ' ', 'g')), n));
$$;

-- Ordre de passage : « passer ensuite », puis les morceaux jamais joués, un par personne à tour de rôle.
-- Quand tout est passé, la liste de la soirée recommence ; le karaoké, lui, s'arrête.
create or replace function public.playlist_queue(p_list text) returns table (id uuid, pos bigint)
language sql stable security definer set search_path = public as $$
  select q.id, row_number() over (order by (q.top_at is null), q.top_at, q.plays, case when q.plays = 0 then q.tour end, q.played_at nulls first, q.created_at)
  from (select i.*, row_number() over (partition by i.device_hash order by i.created_at) tour
        from playlist_items i where i.list = p_list and i.state = 'ok') q
  where p_list = 'soiree' or q.plays = 0 or q.top_at is not null;
$$;

create or replace function public.playlist_get(p_device text default null) returns jsonb
language sql stable security definer set search_path = public as $$
  select jsonb_build_object('open', c.open, 'mode', c.mode, 'paused', c.paused, 'admin', public.is_admin(),
    'screen', coalesce(c.screen_at > now() - interval '30 seconds', false),
    'hub', coalesce(c.hub_at > now() - interval '3 minutes', false),
    'now', case when c.screen_at > now() - interval '30 seconds' then c.now_id end,
    'items', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'list', i.list, 'kind', i.kind, 'state', i.state, 'title', i.title, 'artist', i.artist,
        'yt', i.yt, 'dur', i.dur, 'img', i.img, 'by', i.by_name, 'played', i.plays > 0, 'pos', q.pos,
        'mine', coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and i.device_hash = public.leone_hash(p_device)) order by i.created_at desc)
      from playlist_items i
      left join (select * from public.playlist_queue('soiree') union all select * from public.playlist_queue('karaoke')) q on q.id = i.id), '[]'::jsonb))
  from playlist_ctl c;
$$;

-- vérifications communes : '' si tout va bien, sinon le code d'erreur. Chaque essai compte (même raté).
create or replace function public.playlist_check(p_device text, p_list text) returns text
language plpgsql security definer set search_path = public as $$
declare dev text; ip text := public.leone_client_ip_hash();
begin
  if coalesce(p_device, '') !~ '^[0-9a-f]{32,128}$' or coalesce(p_list, '') not in ('soiree', 'karaoke') then return 'INVALID'; end if;
  if not (select open from playlist_ctl) and not public.is_admin() then return 'CLOSED'; end if;
  dev := public.leone_hash(p_device);
  delete from playlist_hits where at < now() - interval '1 hour';
  if (select count(*) from playlist_hits where device_hash = dev and at > now() - interval '10 minutes') >= 40
     or (ip is not null and (select count(*) from playlist_hits where ip_hash = ip) >= 300)
     or (select count(*) from playlist_hits) >= 900 then return 'RATE_LIMIT'; end if;
  insert into playlist_hits (device_hash, ip_hash) values (dev, ip);
  if (select count(*) from playlist_items where device_hash = dev and list = p_list) >= 30 then return 'MINE_FULL'; end if;
  if (select count(*) from playlist_items where list = p_list) >= 500 then return 'FULL'; end if;
  return '';
end $$;

-- p_text : lien YouTube, lien Spotify ou titre. p_song : morceau choisi dans les propositions { title, artist, dur, img }.
create or replace function public.playlist_add(p_device text, p_list text, p_name text, p_text text, p_song jsonb default null) returns jsonb
language plpgsql security definer set search_path = public, extensions as $$
declare u text := public.playlist_clean(p_text, 500); err text; m text[]; r record; j jsonb; v playlist_items;
begin
  err := public.playlist_check(p_device, p_list);
  if err <> '' then return jsonb_build_object('error', err); end if;
  v.list := p_list; v.kind := 'yt'; v.artist := ''; v.img := '';
  if jsonb_typeof(p_song) = 'object' then
    v.title := public.playlist_clean(p_song->>'title', 140); v.artist := public.playlist_clean(p_song->>'artist', 80);
    v.dur := case when p_song->>'dur' ~ '^[0-9]{1,4}$' and (p_song->>'dur')::int between 1 and 7200 then (p_song->>'dur')::int end;
    v.img := case when length(p_song->>'img') <= 400 and p_song->>'img' ~ '^https://[a-z0-9.-]+\.mzstatic\.com/[^\s"''<>]+$' then p_song->>'img' else '' end;
  elsif u ~* '^(https?://|www\.|youtu\.be/|(m\.|music\.)?youtube\.com/|open\.spotify\.com/|spotify:)' then
    m := regexp_match(u, '^(?:https?://)?(?:(?:www\.|m\.|music\.)?youtube(?:-nocookie)?\.com/(?:watch\?(?:[^#\s]*&)?v=|embed/|shorts/|live/)|youtu\.be/)([A-Za-z0-9_-]{11})(?![A-Za-z0-9_-])', 'i');
    begin perform http_set_curlopt('CURLOPT_TIMEOUT_MS', '2000'); exception when others then null; end;
    if m is not null then
      v.yt := m[1];
      begin
        select * into r from http_get('https://www.youtube.com/oembed?format=json&url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3D' || v.yt);
      exception when others then perform http_reset_curlopt(); return jsonb_build_object('error', 'RETRY'); end;
      perform http_reset_curlopt();
      if r.status in (400, 401, 403, 404) then return jsonb_build_object('error', 'YT_BLOCKED'); end if;
      if r.status <> 200 then return jsonb_build_object('error', 'RETRY'); end if;
      begin j := r.content::jsonb; exception when others then return jsonb_build_object('error', 'RETRY'); end;
      v.title := coalesce(nullif(public.playlist_clean(j->>'title', 140), ''), 'YouTube'); v.artist := public.playlist_clean(j->>'author_name', 80);
    else
      m := regexp_match(u, '^(?:https?://open\.spotify\.com/(?:intl-[a-z-]{2,5}/)?(?:embed/)?track/|spotify:track:)([A-Za-z0-9]{22})(?![A-Za-z0-9])', 'i');
      if m is null then
        perform http_reset_curlopt();
        return jsonb_build_object('error', case when u ~* 'spotify' then 'SPOTIFY_TRACK' when u ~* 'youtu' then 'YT_LINK' else 'LINK' end);
      end if;
      begin
        select * into r from http_get('https://open.spotify.com/embed/track/' || m[1]);
        j := (regexp_match(r.content, '<script id="__NEXT_DATA__"[^>]*>(.*?)</script>'))[1]::jsonb #> '{props,pageProps,state,data,entity}';
      exception when others then j := null; end;
      perform http_reset_curlopt();
      if nullif(j->>'name', '') is null then return jsonb_build_object('error', 'SPOTIFY'); end if;
      v.title := public.playlist_clean(j->>'name', 140);
      select public.playlist_clean(string_agg(a->>'name', ', '), 80) into v.artist from jsonb_array_elements(case when jsonb_typeof(j->'artists') = 'array' then j->'artists' else '[]'::jsonb end) a;
      v.dur := case when j->>'duration' ~ '^[0-9]{4,7}$' then least(7200, (j->>'duration')::int / 1000) end;
    end if;
  else
    v.title := public.playlist_clean(u, 140);
  end if;
  if length(coalesce(v.title, '')) < 2 then return jsonb_build_object('error', 'INVALID'); end if;
  if exists (select 1 from playlist_items i where i.list = p_list and ((v.yt is not null and i.yt = v.yt)
       or (v.yt is null and lower(i.title) = lower(v.title) and lower(i.artist) = lower(coalesce(v.artist, ''))))) then
    return jsonb_build_object('error', 'DUPLICATE');
  end if;
  insert into playlist_items (list, kind, state, title, artist, yt, dur, img, by_name, device_hash, ip_hash)
    values (v.list, 'yt', case when v.yt is null then 'todo' else 'ok' end, v.title, coalesce(v.artist, ''), v.yt, v.dur, v.img,
            public.playlist_clean(p_name, 24), public.leone_hash(p_device), public.leone_client_ip_hash())
    on conflict do nothing returning * into v;
  if v.id is null then return jsonb_build_object('error', 'DUPLICATE'); end if;
  return jsonb_build_object('id', v.id, 'title', v.title, 'artist', v.artist, 'state', v.state);
end $$;

-- fichier déjà envoyé dans le stockage : on le rattache à la liste
create or replace function public.playlist_add_file(p_device text, p_list text, p_name text, p_title text, p_dur int, p_path text) returns jsonb
language plpgsql security definer set search_path = public, storage as $$
declare err text; t text := public.playlist_clean(p_title, 140); rid uuid;
begin
  err := public.playlist_check(p_device, p_list);
  if err <> '' then return jsonb_build_object('error', err); end if;
  if length(t) < 1 or coalesce(p_path, '') !~ '^[0-9a-f-]{36}\.(mp3|m4a|aac|ogg|opus|wav|flac)$'
     or exists (select 1 from playlist_items where path = p_path)
     or not exists (select 1 from storage.objects where bucket_id = 'playlist' and name = p_path) then return jsonb_build_object('error', 'INVALID'); end if;
  insert into playlist_items (list, kind, title, path, dur, by_name, device_hash, ip_hash)
    values (p_list, 'file', t, p_path, case when p_dur between 1 and 7200 then p_dur end, public.playlist_clean(p_name, 24), public.leone_hash(p_device), public.leone_client_ip_hash())
    returning id into rid;
  return jsonb_build_object('id', rid, 'title', t, 'state', 'ok');
end $$;

create or replace function public.playlist_remove(p_device text, p_id uuid) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  delete from playlist_items where id = p_id
    and (public.is_admin() or (coalesce(p_device, '') ~ '^[0-9a-f]{32,128}$' and device_hash = public.leone_hash(p_device)));
  return found;
end $$;

-- Organisateurs : ouvrir ou fermer les dépôts, choisir la liste, pause, suivant, « passer ensuite », corriger, lancer l'écran
create or replace function public.playlist_admin(p_op text, p_id uuid default null, p_val text default '') returns jsonb
language plpgsql security definer set search_path = public as $$
declare k text; t timestamptz;
begin
  if not public.is_admin() then raise exception 'AUTH'; end if;
  case p_op
    when 'open' then update playlist_ctl set open = true where id;
    when 'close' then update playlist_ctl set open = false where id;
    when 'soiree', 'karaoke' then update playlist_ctl set mode = p_op, skip = skip + 1, paused = false where id;
    when 'pause' then update playlist_ctl set paused = true where id;
    when 'resume' then update playlist_ctl set paused = false where id;
    when 'next' then update playlist_ctl set skip = skip + 1, paused = false where id;
    when 'top' then update playlist_items set top_at = clock_timestamp() where id = p_id and state = 'ok';
    when 'retry' then update playlist_items set state = 'todo', fails = 0 where id = p_id and kind = 'yt' and yt is null;
    when 'mood' then -- aller à une ambiance de la playlist préparée : ce qui la précède passera après, ce qui a vraiment été joué ne revient pas
      select min(created_at) into t from playlist_items where list = 'soiree' and device_hash = 'nouvel-an' and by_name = 'Ambiance ' || p_val;
      if t is null then raise exception 'INVALID'; end if;
      update playlist_items set plays = case when created_at < t then 1 else 0 end
        where list = 'soiree' and device_hash = 'nouvel-an' and plays <= 1 and played_at is null;
      update playlist_ctl set mode = 'soiree', skip = skip + 1, paused = false where id;
    when 'restart' then update playlist_items set plays = 0, played_at = null, top_at = null, fails = 0,
                          state = case when state = 'ko' and (yt is not null or path is not null) then 'ok' else state end where true;
    when 'fix' then
      if coalesce(p_val, '') !~ '^[A-Za-z0-9_-]{11}$' then raise exception 'INVALID'; end if;
      if exists (select 1 from playlist_items a join playlist_items b on a.list = b.list where a.id = p_id and b.yt = p_val and b.id <> p_id) then return jsonb_build_object('error', 'DUPLICATE'); end if;
      update playlist_items set yt = p_val, alts = '{}', state = 'ok', fails = 0 where id = p_id and kind = 'yt';
    when 'screen' then
      k := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
      update playlist_ctl set key_hash = public.leone_hash('playlist:' || k), paused = false, now_id = null, screen_at = null where id;
      return jsonb_build_object('key', k);
    when 'orphans' then
      return coalesce((select jsonb_agg(o.name) from storage.objects o where o.bucket_id = 'playlist' and o.created_at < now() - interval '1 hour'
                         and not exists (select 1 from playlist_items i where i.path = o.name)), '[]'::jsonb);
    else raise exception 'INVALID';
  end case;
  return jsonb_build_object('ok', true);
end $$;

-- L'écran (projecteur) : dit ce qu'il joue, ce qui est fini ou illisible, et reçoit la suite
create or replace function public.playlist_screen(p_key text, p_now uuid default null, p_end uuid default null, p_fail boolean default false, p_dur int default null) returns jsonb
language plpgsql security definer set search_path = public as $$
declare c playlist_ctl; m text;
begin
  select * into c from playlist_ctl where id for update;
  if coalesce(p_key, '') !~ '^[0-9a-f]{64}$' or c.key_hash is distinct from public.leone_hash('playlist:' || p_key) then return jsonb_build_object('error', 'KEY'); end if;
  if p_end is not null then
    update playlist_items set plays = plays + 1, played_at = now(), top_at = null, fails = case when p_fail then fails + 1 else 0 end,
      state = case when p_fail and fails >= 1 then 'ko' else state end where id = p_end;
  end if;
  if p_now is not null and p_dur between 1 and 7200 then update playlist_items set dur = p_dur where id = p_now and dur is distinct from p_dur; end if;
  m := c.mode;
  if m = 'karaoke' and p_now is null and not exists (select 1 from public.playlist_queue('karaoke')) then m := 'soiree'; end if; -- plus de chanson : la musique reprend
  update playlist_ctl set screen_at = now(), now_id = p_now, mode = m where id;
  return jsonb_build_object('mode', m, 'paused', c.paused, 'skip', c.skip, 'gone', p_now is not null and not exists (select 1 from playlist_items where id = p_now),
    'queue', coalesce((select jsonb_agg(jsonb_build_object('id', i.id, 'kind', i.kind, 'title', i.title, 'artist', i.artist, 'yt', i.yt, 'alts', i.alts,
        'path', i.path, 'img', i.img, 'by', i.by_name) order by q.pos)
      from (select * from public.playlist_queue(m) where id is distinct from p_now order by pos limit 6) q join playlist_items i on i.id = q.id), '[]'::jsonb));
end $$;

-- La régie : la playlist passe-t-elle sur le projecteur ? (pas de mise en veille pendant la soirée)
create or replace function public.playlist_on() returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce((select screen_at > now() - interval '2 minutes' from playlist_ctl), false);
$$;

-- La passerelle : reçoit les titres à retrouver, rend les vidéos trouvées
create or replace function public.playlist_hub(p_key text, p_res jsonb default '[]'::jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare d jsonb; i playlist_items; a text[];
begin
  if not public.soiree_hub_ok(p_key) then raise exception 'AUTH'; end if;
  for d in select * from jsonb_array_elements(case when jsonb_typeof(p_res) = 'array' then p_res else '[]'::jsonb end) limit 20 loop
    select * into i from playlist_items where id::text = d->>'id' and state = 'todo';
    continue when not found;
    if coalesce(d->>'yt', '') ~ '^[A-Za-z0-9_-]{11}$' then
      if exists (select 1 from playlist_items x where x.list = i.list and x.yt = d->>'yt') then
        delete from playlist_items where id = i.id; -- la même vidéo est déjà dans la liste
        continue;
      end if;
      select coalesce(array_agg(x), '{}') into a from (select x from jsonb_array_elements_text(case when jsonb_typeof(d->'alts') = 'array' then d->'alts' else '[]'::jsonb end) x
        where x ~ '^[A-Za-z0-9_-]{11}$' limit 3) s;
      update playlist_items set yt = d->>'yt', alts = a, state = 'ok', fails = 0,
        dur = case when d->>'dur' ~ '^[0-9]{1,4}$' and (d->>'dur')::int between 1 and 7200 then (d->>'dur')::int else dur end where id = i.id;
    else
      update playlist_items set state = 'ko' where id = i.id;
    end if;
  end loop;
  update playlist_ctl set hub_at = now() where id;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'list', list, 'title', title, 'artist', artist, 'dur', dur))
    from (select * from playlist_items where state = 'todo' order by created_at limit 5) t), '[]'::jsonb);
end $$;

do $$
declare f text;
begin
  foreach f in array array['playlist_get(text)', 'playlist_add(text, text, text, text, jsonb)', 'playlist_add_file(text, text, text, text, int, text)', 'playlist_remove(text, uuid)',
    'playlist_screen(text, uuid, uuid, boolean, int)', 'playlist_on()', 'playlist_hub(text, jsonb)', 'playlist_upload_allowed(text)'] loop
    execute format('revoke all on function public.%s from public', f);
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
  foreach f in array array['playlist_queue(text)', 'playlist_check(text, text)', 'playlist_clean(text, int)'] loop
    execute format('revoke all on function public.%s from public, anon, authenticated', f);
  end loop;
  revoke all on function public.playlist_admin(text, uuid, text) from public, anon;
  grant execute on function public.playlist_admin(text, uuid, text) to authenticated;
end $$;
