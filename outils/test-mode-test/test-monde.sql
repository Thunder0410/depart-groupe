-- Ouverture mondiale (28/12/2026) : lieux, fuseaux et rappels à l'heure de chaque membre.
-- psql -v ON_ERROR_STOP=1 -f test-monde.sql  →  chaque ligne « OK … » doit s'afficher. Tout est annulé à la fin.
begin;
update public.app_settings set value = value || '{"new_led":99,"new_joined":99,"open_led":99,"open_joined":99,"day_led":99}' where key = 'anti_bot';
insert into auth.users(id,email,raw_user_meta_data,last_sign_in_at,email_confirmed_at) values
 ('c1000000-0000-0000-0000-000000000001','a@monde.test','{"prenom":"Ana","region":"BE~50.61~3.39~Europe/Brussels~Tournai"}', now(), now()),
 ('c1000000-0000-0000-0000-000000000002','b@monde.test','{"prenom":"Tane","region":"NZ~-36.85~174.76~Pacific/Auckland~Auckland"}', now(), now()),
 ('c1000000-0000-0000-0000-000000000003','c@monde.test','{"prenom":"Faux","region":"NZ~-36.85~174.76~Nulle/Part~Auckland"}', now(), now());
do $$ begin
  if (select region from public.profiles where id = 'c1000000-0000-0000-0000-000000000002') <> 'NZ~-36.85~174.76~Pacific/Auckland~Auckland' then raise exception 'ECHEC 1 : ville du monde perdue à l''inscription'; end if;
  if (select region from public.profiles where id = 'c1000000-0000-0000-0000-000000000003') <> 'namur' then raise exception 'ECHEC 1b : ville invalide gardée'; end if;
  raise notice 'OK 1 : ville du monde gardée à l''inscription, ville invalide remplacée';
end $$;
select set_config('request.jwt.claim.sub','c1000000-0000-0000-0000-000000000001',true);
do $$ declare x public.rides; begin
  -- 9 h un 15 janvier : Lille, Luxembourg et Aix-la-Chapelle sont à la même heure que Bruxelles ; Londres et Auckland non
  insert into public.rides(id,sport,leader,lieu,jour,heure,duree,allure,max) values
   ('c2000000-0000-0000-0000-000000000001','velo',auth.uid(),'FR~50.63~3.06~Europe/Paris~Lille',current_date+3,'09:00',2,28,10),
   ('c2000000-0000-0000-0000-000000000002','velo',auth.uid(),'GB~51.51~-0.13~Europe/London~London',current_date+3,'09:00',2,28,10),
   ('c2000000-0000-0000-0000-000000000003','velo',auth.uid(),'NZ~-36.85~174.76~Pacific/Auckland~Auckland',current_date+3,'09:00',2,28,10),
   ('c2000000-0000-0000-0000-000000000004','velo',auth.uid(),'tournai',current_date+3,'09:00',2,28,10);
  if (select starts_at from public.rides where id = 'c2000000-0000-0000-0000-000000000002') <> (current_date+3 + time '09:00') at time zone 'Europe/London'
     or (select starts_at from public.rides where id = 'c2000000-0000-0000-0000-000000000003') <> (current_date+3 + time '09:00') at time zone 'Pacific/Auckland' then raise exception 'ECHEC 2 : instant de départ'; end if;
  select * into x from public.rides where id = 'c2000000-0000-0000-0000-000000000004';
  if x.ville <> 'Tournai' or x.pays <> 'BE' or x.lat is null then raise exception 'ECHEC 2b : ancienne ville sans coordonnées'; end if;
  raise notice 'OK 2 : départ en temps universel selon le fuseau du lieu, anciennes villes comprises';
end $$;
-- Bornes : « aujourd'hui » est celui du lieu
do $$ declare d date := (now() at time zone 'Pacific/Auckland')::date; begin
  insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max) values ('velo',auth.uid(),'NZ~-36.85~174.76~Pacific/Auckland~Auckland',d+30,'09:00',2,28,10);
  begin insert into public.rides(sport,leader,lieu,jour,heure,duree,allure,max) values ('velo',auth.uid(),'NZ~-36.85~174.76~Pacific/Auckland~Auckland',d-1,'09:00',2,28,10);
    raise exception 'ECHEC 3 : départ hier au lieu de départ accepté';
  exception when check_violation then null; end;
  raise notice 'OK 3 : dates jugées au jour du lieu de départ';
end $$;
-- Rappel de la veille à 19 h chez le membre, avec l'heure de chez lui
insert into public.ride_members(ride_id,user_id) values ('c2000000-0000-0000-0000-000000000003','c1000000-0000-0000-0000-000000000002');
update public.ride_members set created_at = now() - interval '2 days' where ride_id = 'c2000000-0000-0000-0000-000000000003';
insert into public.push_subs(user_id,endpoint,p256dh,auth,sport) values
 ('c1000000-0000-0000-0000-000000000002','https://fcm.googleapis.com/fcm/send/monde2',repeat('p',87),repeat('a',22),'velo');
select set_config('request.jwt.claim.sub','',true), set_config('request.jwt.claims','{"role":"service_role"}',true), set_config('sg.push_test','on',true);
do $$ declare t timestamptz; n int; b text; begin
  t := (current_date+2 + time '15:00') at time zone 'Pacific/Auckland';
  select count(*) into n from public.sg_push_due(t) where payload->>'tag' like 'r:%'; if n <> 0 then raise exception 'ECHEC 4 : rappel envoyé trop tôt'; end if;
  t := (current_date+2 + time '19:10') at time zone 'Pacific/Auckland';
  select count(*), max(payload->>'b') into n, b from public.sg_push_due(t) where payload->>'tag' like 'r:%';
  if n <> 1 or b not like '9 h 00%Auckland%' then raise exception 'ECHEC 4b : rappel de la veille à l''heure du membre (%, %)', n, b; end if;
  raise notice 'OK 4 : rappel la veille à 19 h chez le membre (%)', b;
end $$;
rollback;
