-- Lien d'invitation à un groupe précis (16/12/2026) : qui peut créer un lien, ce qu'un anonyme voit, l'ajout au groupe.
-- psql -v ON_ERROR_STOP=1 -f test-lien-groupe.sql  →  « OK … » ; une erreur arrête le script sur « FAILLE/ERREUR … ».
-- Tout est annulé à la fin (rollback).
begin;
update public.app_settings set value = value || '{"new_led":99,"new_joined":99,"open_led":99,"open_joined":99,"day_led":99}' where key = 'anti_bot';
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
 ('f0000000-0000-0000-0000-000000000001','l-chef@t.be','{"prenom":"Chef","nom":"Dupont"}', now()),
 ('f0000000-0000-0000-0000-000000000002','l-ami@t.be','{"prenom":"Anne","nom":"Test"}', now()),
 ('f0000000-0000-0000-0000-000000000003','l-nouveau@t.be','{"prenom":"Nouveau"}', now()),
 ('f0000000-0000-0000-0000-000000000004','l-evite@t.be','{"prenom":"Evite"}', now()),
 ('f0000000-0000-0000-0000-000000000005','l-dehors@t.be','{"prenom":"Dehors"}', now()),
 ('f0000000-0000-0000-0000-000000000006','l-quatre@t.be','{"prenom":"Quatre"}', now());
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000001',true);
insert into public.rides(id,sport,leader,nom,lieu,rdv,jour,heure,duree,allure,max,vis) values
 ('d1000000-0000-0000-0000-000000000001','velo','f0000000-0000-0000-0000-000000000001','Boucle du samedi','tournai','Grand-Place',public.sg_today()+2,'09:00',2,26,4,0),
 ('d1000000-0000-0000-0000-000000000002','velo','f0000000-0000-0000-0000-000000000001','Entre nous','tournai','Gare',public.sg_today()+3,'09:00',2,26,8,1);
insert into public.ride_invites(ride_id,user_id) values ('d1000000-0000-0000-0000-000000000002','f0000000-0000-0000-0000-000000000002');
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000002',true);
insert into public.ride_members(ride_id,user_id) values ('d1000000-0000-0000-0000-000000000001','f0000000-0000-0000-0000-000000000002'),
                                                        ('d1000000-0000-0000-0000-000000000002','f0000000-0000-0000-0000-000000000002');
-- le chef de file évite « Evite »
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000001',true);
insert into public.lists(owner,target,kind) values ('f0000000-0000-0000-0000-000000000001','f0000000-0000-0000-0000-000000000004','block');
select set_config('request.jwt.claim.sub','',true);
create temp table t_tok (k text, t text);
grant select, insert on t_tok to anon, authenticated;

set local role authenticated;
-- 1. Anne (participante) crée son lien ; toujours le même ; « Dehors » (pas dans le groupe) ne peut pas
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000002',true);
do $$
declare a text; b text;
begin
  a := public.sg_ride_link('d1000000-0000-0000-0000-000000000001'); b := public.sg_ride_link('d1000000-0000-0000-0000-000000000001');
  if a !~ '^[0-9a-f]{32}$' or a <> b then raise exception 'ERREUR 1 : lien absent ou différent à chaque fois'; end if;
  insert into t_tok values ('pub', a), ('priv', public.sg_ride_link('d1000000-0000-0000-0000-000000000002'));
  begin
    perform token from public.ride_links;
    raise exception 'FAILLE 1b : liens lisibles directement';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 1 : un participant obtient son lien (le même à chaque fois) ; la table des liens est illisible';
end $$;
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000005',true);
do $$ begin
  begin
    perform public.sg_ride_link('d1000000-0000-0000-0000-000000000001');
    raise exception 'FAILLE 1c : lien créé par quelqu''un qui n''est pas dans le groupe';
  exception when insufficient_privilege then null; end;
  begin
    insert into public.ride_links(token,ride_id,inviter) values (md5('x'),'d1000000-0000-0000-0000-000000000001','f0000000-0000-0000-0000-000000000002');
    raise exception 'FAILLE 1d : lien fabriqué au nom d''un autre';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 1c : pas de lien sans être dans le groupe, ni au nom d''un autre';
end $$;
reset role;
-- 2. Aperçu sans compte : sport, groupe, jour, heure, commune, places, prénom de qui invite ; jamais les participants
set local role anon;
do $$
declare j jsonb := public.sg_ride_link_info((select t from t_tok where k = 'pub'));
begin
  if j->>'nom' <> 'Boucle du samedi' or j->>'by' <> 'Anne T.' or (j->>'n')::int <> 2 or (j->>'max')::int <> 4 or j->>'state' <> 'open' or j->>'heure' <> '09:00' then
    raise exception 'ERREUR 2 : aperçu incorrect %', j; end if;
  if j::text ~* 'Dupont|Chef|Grand-Place|l-ami|@' then raise exception 'FAILLE 2b : aperçu qui montre un participant, une adresse ou le point de RDV %', j; end if;
  if public.sg_ride_link_info(repeat('0', 32)) is not null or public.sg_ride_link_info('x'' or 1=1') is not null then raise exception 'FAILLE 2c : faux lien accepté'; end if;
  begin
    perform public.sg_ride_link_join((select t from t_tok where k = 'pub'));
    raise exception 'FAILLE 2d : ajout au groupe sans compte';
  exception when insufficient_privilege then null; end;
  raise notice 'OK 2 : aperçu sans compte sans nom de participant ni point de RDV ; ajout impossible sans compte';
end $$;
reset role;
set local role authenticated;
-- 3. Nouveau ouvre le lien connecté : ajouté, « ajouté par » Anne ; deuxième ouverture = déjà dedans
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000003',true);
do $$
declare j jsonb;
begin
  j := public.sg_ride_link_join((select t from t_tok where k = 'pub'));
  if j->>'state' <> 'joined' or j->>'ride' <> 'd1000000-0000-0000-0000-000000000001' then raise exception 'ERREUR 3 : %', j; end if;
  if (select added_by from public.ride_members where ride_id = 'd1000000-0000-0000-0000-000000000001' and user_id = auth.uid()) <> 'f0000000-0000-0000-0000-000000000002' then
    raise exception 'ERREUR 3b : « ajouté par » absent'; end if;
  if public.sg_ride_link_join((select t from t_tok where k = 'pub'))->>'state' <> 'already' then raise exception 'ERREUR 3c : double ajout'; end if;
  -- il voit maintenant le groupe et peut en sortir en un clic
  if (select count(*) from public.ride_members where ride_id = 'd1000000-0000-0000-0000-000000000001') <> 3 then raise exception 'ERREUR 3d : participants invisibles'; end if;
  delete from public.ride_members where ride_id = 'd1000000-0000-0000-0000-000000000001' and user_id = auth.uid();
  if exists (select 1 from public.ride_members where ride_id = 'd1000000-0000-0000-0000-000000000001' and user_id = auth.uid()) then raise exception 'ERREUR 3e : impossible de sortir'; end if;
  perform public.sg_ride_link_join((select t from t_tok where k = 'pub'));
  raise notice 'OK 3 : ajouté au groupe en ouvrant le lien, « ajouté par » qui l''a partagé, sortie en un clic';
end $$;
-- 4. Sortie sur invitation : le lien d'un participant vaut invitation
do $$ begin
  if public.sg_ride_link_join((select t from t_tok where k = 'priv'))->>'state' <> 'joined' then raise exception 'ERREUR 4 : sortie sur invitation refusée malgré le lien'; end if;
  raise notice 'OK 4 : sortie sur invitation ouverte par le lien d''un participant';
end $$;
-- 5. Quelqu'un que le chef de file évite : refus sans dire pourquoi
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000004',true);
do $$
declare j jsonb := public.sg_ride_link_join((select t from t_tok where k = 'pub'));
begin
  if j->>'state' <> 'refused' or j ? 'ride' or exists (select 1 from public.ride_members where user_id = auth.uid()) then raise exception 'FAILLE 5 : personne évitée ajoutée %', j; end if;
  raise notice 'OK 5 : une personne évitée par un participant n''entre pas (et ne sait pas qui)';
end $$;
-- 6. Groupe complet (4/4) : refus
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000006',true);
do $$ begin
  if public.sg_ride_link_join((select t from t_tok where k = 'pub'))->>'state' <> 'joined' then raise exception 'ERREUR 6 : 4e place refusée'; end if;
end $$;
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000005',true);
do $$ begin
  if public.sg_ride_link_join((select t from t_tok where k = 'pub'))->>'state' <> 'full' then raise exception 'FAILLE 6b : groupe complet dépassé'; end if;
  if public.sg_ride_link_info((select t from t_tok where k = 'pub'))->>'state' <> 'full' then raise exception 'ERREUR 6c : aperçu « complet » absent'; end if;
  raise notice 'OK 6 : groupe complet : plus personne n''entre par le lien';
end $$;
reset role;
-- 7. Sortie partie ou annulée : plus d'ajout ; purge 30 jours après la fin
set local session_replication_role = replica;
update public.rides set cancelled = true where id = 'd1000000-0000-0000-0000-000000000002';
set local session_replication_role = origin;
set local role authenticated;
select set_config('request.jwt.claim.sub','f0000000-0000-0000-0000-000000000005',true);
do $$ begin
  if public.sg_ride_link_join((select t from t_tok where k = 'priv'))->>'state' <> 'cancelled' then raise exception 'FAILLE 7 : ajout à une sortie annulée'; end if;
  raise notice 'OK 7 : sortie annulée : lien sans effet';
end $$;
reset role;
set local session_replication_role = replica;
update public.rides set jour = public.sg_today() - 40 where id = 'd1000000-0000-0000-0000-000000000001';
set local session_replication_role = origin;
select set_config('request.jwt.claim.sub','',true);
do $$ begin
  perform public.sg_purge();
  if exists (select 1 from public.ride_links where ride_id = 'd1000000-0000-0000-0000-000000000001') then raise exception 'ERREUR 8 : lien gardé après 30 jours'; end if;
  raise notice 'OK 8 : liens effacés 30 jours après la sortie (sg_purge)';
end $$;
rollback;
