-- Relance par e-mail des comptes endormis (16/12/2026) : ce que sg_mail_due() décide d'envoyer, et quand.
-- psql -v ON_ERROR_STOP=1 -f test-relance-email.sql  →  chaque ligne « OK … » doit s'afficher ; une erreur arrête
-- le script sur « ERREUR … ». Tout est annulé à la fin (rollback). Les heures sont celles de Bruxelles.
begin;
set local sg.push_test = 'on';
-- J = mercredi de la semaine prochaine, 10 h (dans la fenêtre d'envoi 9 h - 19 h, hors dimanche)
create temp table t_at as select (date_trunc('week', public.sg_today())::date + 9) as d;
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at) values
 ('e0000000-0000-0000-0000-000000000001','r-trois@t.be','{"prenom":"Trois","lang":"nl","sports":["velo"],"settings":{"mailBack":true}}', now()),
 ('e0000000-0000-0000-0000-000000000002','r-refus@t.be','{"prenom":"Refus","lang":"fr","sports":["velo"],"settings":{"mailBack":false}}', now()),
 ('e0000000-0000-0000-0000-000000000003','r-jeudi@t.be','{"prenom":"Jeudi","lang":"fr","sports":["velo"],"settings":{"mailBack":true,"notifNudge":0}}', now()),
 ('e0000000-0000-0000-0000-000000000004','r-deux@t.be','{"prenom":"Deux","lang":"de","sports":["padel"],"settings":{"mailBack":true}}', now()),
 ('e0000000-0000-0000-0000-000000000005','r-rate@t.be','{"prenom":"Rate","lang":"fr","sports":["velo"],"settings":{"mailBack":true}}', now()),
 ('e0000000-0000-0000-0000-000000000006','r-vieux@t.be','{"prenom":"Vieux","lang":"fr","sports":["velo"],"settings":{"mailBack":true}}', now()),
 ('e0000000-0000-0000-0000-000000000007','r-recent@t.be','{"prenom":"Recent","lang":"fr","sports":["velo"],"settings":{"mailBack":true}}', now()),
 ('e0000000-0000-0000-0000-000000000008','r-inscrit@t.be','{"prenom":"Inscrit","lang":"fr","sports":["velo"],"settings":{"mailBack":true}}', now()),
 ('e0000000-0000-0000-0000-000000000009','r-ancien@t.be','{"prenom":"Ancien","lang":"fr","sports":["velo"]}', now()),
 ('e0000000-0000-0000-0000-000000000010','r-nonconf@t.be','{"prenom":"Nonconf","lang":"fr","sports":["velo"],"settings":{"mailBack":true}}', now());
update auth.users set email_confirmed_at = null where id = 'e0000000-0000-0000-0000-000000000010';
insert into public.member_activity(user_id,last_visit,mail1_at)
select ('e0000000-0000-0000-0000-0000000000' || lpad(n::text, 2, '0'))::uuid, (select d from t_at) - j,
       case when n = 4 then ((select d from t_at) - 40 + time '10:00') at time zone 'Europe/Brussels' end
  from (values (1,25),(2,25),(3,25),(4,65),(5,65),(6,100),(7,10),(8,25),(9,25),(10,25)) v(n,j);
-- le membre 8 a une sortie prévue (il n'est pas « endormi »)
select set_config('request.jwt.claim.sub','e0000000-0000-0000-0000-000000000008',true);
insert into public.rides(id,sport,leader,nom,lieu,rdv,jour,heure,duree,allure,max) values
 ('d0000000-0000-0000-0000-0000000000e8','velo','e0000000-0000-0000-0000-000000000008','Boucle','namur','Gare',(select d from t_at)+3,'09:00',2,28,10);
select set_config('request.jwt.claim.sub','',true);
create temp table t_out as select * from public.sg_mail_due(((select d from t_at) + time '10:00') at time zone 'Europe/Brussels') limit 0;
create function pg_temp.due(p_h time, p_day int default 0) returns int language plpgsql as $$
declare n int;
begin
  delete from t_out;
  insert into t_out select * from public.sg_mail_due(((select d from t_at) + p_day + p_h) at time zone 'Europe/Brussels');
  get diagnostics n = row_count; return n;
end $$;
do $$
declare n int := pg_temp.due('10:00');
begin
  if n <> 2 then raise exception 'ERREUR 1 : % relances au lieu de 2 (%)', n, (select string_agg(right(user_id::text, 2) || '/' || step, ' ') from t_out); end if;
  if not exists (select 1 from t_out where right(user_id::text, 2) = '01' and step = 1 and lang = 'nl' and sport = 'velo' and email = 'r-trois@t.be' and token ~ '^[0-9a-f]{64}$') then
    raise exception 'ERREUR 1b : relance « 3 semaines » du membre 1 absente ou incomplète'; end if;
  if not exists (select 1 from t_out where right(user_id::text, 2) = '04' and step = 2 and lang = 'de' and sport = 'padel') then
    raise exception 'ERREUR 1c : relance « 2 mois » du membre 4 absente'; end if;
  raise notice 'OK 1 : 3 semaines (1er e-mail) et 2 mois (2e e-mail, seulement après le 1er) ; langue, site et jeton du membre';
  raise notice 'OK 1d : rien pour qui a décoché (2), refusé les relances du jeudi (3), raté le 1er (5), plus de 90 jours (6), venu il y a 10 jours (7), une sortie prévue (8), inscrit avant la case (9), e-mail non confirmé (10)';
  if pg_temp.due('20:00') <> 0 or pg_temp.due('08:30') <> 0 then raise exception 'ERREUR 2 : envoi hors de 9 h - 19 h'; end if;
  if pg_temp.due('10:00', 4) <> 0 then raise exception 'ERREUR 2b : envoi le dimanche'; end if;
  raise notice 'OK 2 : rien avant 9 h, après 19 h ni le dimanche';
end $$;
-- e-mails partis : plus de doublon
do $$ begin
  perform pg_temp.due('10:00');
  perform public.sg_mail_done((select array_agg(user_id order by user_id) from t_out), (select array_agg(step order by user_id) from t_out));
  if pg_temp.due('15:00') <> 0 then raise exception 'ERREUR 3 : relance envoyée deux fois'; end if;
  if pg_temp.due('10:00', 1) <> 0 then raise exception 'ERREUR 3b : relance renvoyée le lendemain'; end if;
  raise notice 'OK 3 : une relance marquée envoyée ne repart pas';
end $$;
-- le membre 1 reste absent : 2e e-mail 35 jours plus tard (60e jour), puis plus rien
do $$
declare n int;
begin
  n := pg_temp.due('10:00', 35);
  -- (le membre 7, venu 10 jours avant J, est alors à 45 jours : il reçoit son 1er e-mail)
  if n <> 2 or not exists (select 1 from t_out where right(user_id::text, 2) = '01' and step = 2)
     or not exists (select 1 from t_out where right(user_id::text, 2) = '07' and step = 1) then
    raise exception 'ERREUR 4 : 2e relance du membre 1 absente au 60e jour'; end if;
  perform public.sg_mail_done((select array_agg(user_id order by user_id) from t_out), (select array_agg(step order by user_id) from t_out));
  perform pg_temp.due('10:00', 36);
  if exists (select 1 from t_out where right(user_id::text, 2) = '01') then raise exception 'ERREUR 4b : relance après la 2e'; end if;
  perform pg_temp.due('10:00', 64);
  if exists (select 1 from t_out where right(user_id::text, 2) = '01') then raise exception 'ERREUR 4c : relance après la 2e'; end if;
  raise notice 'OK 4 : au plus deux e-mails par absence, puis plus rien (jamais jusqu''à la purge des comptes)';
end $$;
-- le membre 1 revient : le compteur repart, et une nouvelle absence peut de nouveau donner une relance
select set_config('request.jwt.claim.sub','e0000000-0000-0000-0000-000000000001',true);
select public.sg_seen();
select set_config('request.jwt.claim.sub','',true);
do $$ begin
  if (select last_visit from public.member_activity where user_id = 'e0000000-0000-0000-0000-000000000001') <> public.sg_today() then
    raise exception 'ERREUR 5 : visite non notée'; end if;
  -- nouvelle absence après cette visite (sg_mail_done date les envois du jour réel : on les replace avant la visite)
  update public.member_activity set last_visit = (select d from t_at) - 22,
         mail1_at = ((select d from t_at) - 30 + time '10:00') at time zone 'Europe/Brussels', mail2_at = ((select d from t_at) - 30 + time '10:00') at time zone 'Europe/Brussels'
   where user_id = 'e0000000-0000-0000-0000-000000000001';
  perform pg_temp.due('10:00');
  if not exists (select 1 from t_out where right(user_id::text, 2) = '01' and step = 1) then raise exception 'ERREUR 5b : nouvelle absence sans relance'; end if;
  raise notice 'OK 5 : une visite remet le compteur à zéro';
end $$;
-- « Ne plus recevoir ces e-mails » : un clic, sans connexion
set local role anon;
do $$
declare t text;
begin
  if public.sg_mail_stop('0000000000000000000000000000000000000000000000000000000000000000') then raise exception 'ERREUR 6 : faux jeton accepté'; end if;
  if public.sg_mail_stop('x'' or true --') then raise exception 'ERREUR 6b : jeton piégé accepté'; end if;
  raise notice 'OK 6 : faux jetons refusés';
end $$;
reset role;
create temp table t_tok as select stop_token from public.member_activity where user_id = 'e0000000-0000-0000-0000-000000000001';
grant select on t_tok to anon;
set local role anon;
do $$ begin
  if not public.sg_mail_stop((select stop_token from t_tok)) then raise exception 'ERREUR 7 : désinscription refusée'; end if;
end $$;
reset role;
do $$ begin
  if (select settings->>'mailBack' from public.private_profiles where id = 'e0000000-0000-0000-0000-000000000001') <> 'false' then
    raise exception 'ERREUR 7b : réglage non coupé'; end if;
  perform pg_temp.due('10:00');
  if exists (select 1 from t_out where right(user_id::text, 2) = '01') then raise exception 'ERREUR 7c : relance après désinscription'; end if;
  raise notice 'OK 7 : le lien de l''e-mail coupe les relances sans connexion';
end $$;
-- purge : un membre resté connecté (dernière connexion ancienne, visite récente) n'est pas effacé
do $$ begin
  update auth.users set last_sign_in_at = now() - interval '4 years', created_at = now() - interval '4 years' where id in ('e0000000-0000-0000-0000-000000000006','e0000000-0000-0000-0000-000000000007');
  update public.member_activity set last_visit = public.sg_today() - 1200 where user_id = 'e0000000-0000-0000-0000-000000000006';
  update public.member_activity set last_visit = public.sg_today() - 3 where user_id = 'e0000000-0000-0000-0000-000000000007';
  perform public.sg_purge();
  if exists (select 1 from auth.users where id = 'e0000000-0000-0000-0000-000000000006') then raise exception 'ERREUR 8 : compte inactif depuis plus de 3 ans gardé'; end if;
  if not exists (select 1 from auth.users where id = 'e0000000-0000-0000-0000-000000000007') then raise exception 'ERREUR 8b : membre qui visite effacé'; end if;
  raise notice 'OK 8 : purge des 3 ans : la dernière visite compte comme une connexion';
end $$;
rollback;
