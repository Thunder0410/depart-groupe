-- =====================================================================================
-- SportsGroup : 20 membres FICTIFS de démonstration
-- =====================================================================================
-- But : voir le site « rempli » (amis, invitations, groupes, retards, chef de file qui se retire,
-- avis, signalements, RDV habituels, tableau de l'équipe…) pendant la phase de test.
--
-- Garde-fous :
--   * ils ne sont visibles QUE des comptes admin (table demo_users + règles « sg démo » de schema.sql) :
--     un vrai membre ne les voit nulle part, et ils ne comptent dans aucun chiffre public ;
--   * ils ne peuvent pas se connecter (aucun mot de passe, compte bloqué) ;
--   * adresses en « @demo.sportsgroup.invalid » (domaine qui n'existe pas : aucun e-mail ne part) ;
--   * aucune donnée réelle : prénoms et noms inventés.
--
-- Utilisation (Supabase > SQL Editor) :
--   1. coller schema.sql (version du 01/12/2026 ou plus récente) ;
--   2. passer ton compte en admin (une ligne, donnée dans le fil, avec ton adresse) ;
--   3. coller ce fichier et cliquer sur Run. On peut le relancer : il repart de zéro.
-- Pour tout retirer : supabase/demo-fictifs-supprimer.sql
-- =====================================================================================
do $$
declare
  adm uuid;                                    -- le compte admin (toi) : ami des fictifs, invité, membre de groupes
  u uuid[] := array[]::uuid[];                 -- u[1] .. u[20]
  r record; i int; cols text := ''; c text;
  d0 date := public.sg_today();
  t2 timestamp := (now() + interval '150 minutes') at time zone 'Europe/Brussels';   -- départ dans 2 h 30
  t20 timestamp := (now() + interval '20 hours') at time zone 'Europe/Brussels';     -- départ dans 20 h
  p uuid[] := array[]::uuid[];                 -- sorties passées
  x uuid; y uuid; rdv1 uuid; rdv2 uuid; rdv3 uuid; wd int;
begin
  select id into adm from public.profiles where is_admin order by created_at limit 1;
  if adm is null then
    raise exception 'Aucun compte admin. Passe d''abord ton compte en admin (voir le fil), puis relance ce script.';
  end if;

  -- 0. Repartir de zéro (relance du script)
  delete from public.rdv_spots where author in (select id from public.demo_users);
  delete from public.rides where leader = adm and nom like '%(démo%';
  delete from public.reports where reporter in (select id from public.demo_users) or target in (select id from public.demo_users);
  delete from auth.users where id in (select id from public.demo_users) or email like '%@demo.sportsgroup.invalid';

  -- 1. Les 20 comptes
  create temp table if not exists fx (n int, prenom text, nom text, region text, sports text[], cible numeric, age int, agenda boolean) on commit drop;
  truncate fx;
  insert into fx values
    ( 1,'Sophie','Lambert','namur','{velo}',28,320,true),        -- amie (favoris réciproques), agenda partagé
    ( 2,'Karim','Benali','namur','{velo,course}',27,280,true),   -- ami, annonce un retard
    ( 3,'Pieter','Vermeulen','wavre','{velo}',30,250,true),      -- ami, t'invite à une sortie privée
    ( 4,'Elke','Van Damme','bxl','{velo,rando}',26,200,true),    -- amie, « je maintiens »
    ( 5,'Julie','Moreau','namur','{velo,padel}',25,190,false),   -- amie (agenda : personne)
    ( 6,'Antoine','Jacobs','namur','{velo}',29,170,false),       -- ami, chef de file qui s'est retiré
    ( 7,'Céline','Dubois','wavre','{course}',24,150,false),      -- amie, invitation en attente
    ( 8,'Thibault','Renard','namur','{velo}',27,140,false),      -- dans tes favoris (pas réciproque)
    ( 9,'Margot','Leroy','namur','{rando}',24,130,false),        -- dans tes favoris (pas réciproque)
    (10,'Jens','Maes','bxl','{velo}',31,120,false),              -- t'a mis en favori (toi non)
    (11,'Hugo','Etienne','namur','{velo}',28,110,false),
    (12,'Sam','Verhoeven','namur','{velo}',27,100,false),
    (13,'Léa','Fontaine','namur','{velo,natation}',26,90,false),
    (14,'Nicolas','Gérard','namur','{padel}',25,80,false),
    (15,'Inès','Haddad','namur','{padel,muscu}',25,70,false),
    (16,'Lucas','Peeters','wavre','{course}',26,60,false),
    (17,'Emma','Dupont','namur','{natation}',24,50,false),
    (18,'Jean-Luc','Mertens','namur','{velo}',29,45,false),      -- dans tes « évités » : ses groupes te sont cachés
    (19,'Chloé','Simon','namur','{velo}',28,40,false),           -- signalée (avis négatifs, signalement ouvert)
    (20,'Victor','Lemaire','namur','{velo}',27,0,false);         -- tout nouveau (0 sortie)
  for r in select * from fx order by n loop
    x := gen_random_uuid(); u := u || x;
    insert into auth.users (id, email, raw_user_meta_data)
    values (x, 'fictif' || lpad(r.n::text, 2, '0') || '@demo.sportsgroup.invalid',
            jsonb_build_object('prenom', r.prenom, 'nom', r.nom, 'region', r.region, 'sports', to_jsonb(r.sports), 'lang', 'fr',
                               'settings', jsonb_build_object('agendaFriends', r.agenda, 'demo', true)));
    insert into public.demo_users (id) values (x) on conflict do nothing;
    update public.profiles set cibles = (select jsonb_object_agg(s, r.cible) from unnest(r.sports) s), guide_done = r.n % 3 = 0,
           created_at = now() - make_interval(days => r.age) where id = x;
  end loop;
  -- Colonnes propres à Supabase Auth (si elles existent) : compte confirmé mais sans mot de passe et bloqué
  for c in select unnest(array['instance_id','aud','role','encrypted_password','email_confirmed_at','raw_app_meta_data','confirmation_token',
                               'recovery_token','email_change_token_new','email_change','banned_until','created_at','updated_at']) loop
    if exists (select 1 from information_schema.columns where table_schema = 'auth' and table_name = 'users' and column_name = c) then
      cols := cols || case when cols = '' then '' else ', ' end || c || ' = ' || case c
        when 'instance_id' then '''00000000-0000-0000-0000-000000000000''' when 'aud' then '''authenticated''' when 'role' then '''authenticated'''
        when 'encrypted_password' then '''''' when 'email_confirmed_at' then 'now()' when 'raw_app_meta_data' then '''{"provider":"email","providers":["email"],"demo":true}'''
        when 'banned_until' then '''2999-01-01''' when 'created_at' then 'now()' when 'updated_at' then 'now()' else '''''' end;
    end if;
  end loop;
  if cols <> '' then execute 'update auth.users set ' || cols || ' where id = any($1)' using u; end if;

  -- 2. Amis, favoris, évités
  for i in 1..7 loop
    perform set_config('request.jwt.claim.sub', adm::text, true);
    insert into public.lists (owner, target, kind, alert) values (adm, u[i], 'fav', i <= 2) on conflict do nothing;
    perform set_config('request.jwt.claim.sub', u[i]::text, true);
    insert into public.lists (owner, target, kind) values (u[i], adm, 'fav') on conflict do nothing;
  end loop;
  perform set_config('request.jwt.claim.sub', adm::text, true);
  insert into public.lists (owner, target, kind) values (adm, u[8], 'fav'), (adm, u[9], 'fav'), (adm, u[18], 'block') on conflict do nothing;
  perform set_config('request.jwt.claim.sub', u[10]::text, true);
  insert into public.lists (owner, target, kind) values (u[10], adm, 'fav') on conflict do nothing;
  -- quelques favoris entre fictifs
  perform set_config('request.jwt.claim.sub', u[1]::text, true);
  insert into public.lists (owner, target, kind) values (u[1], u[2], 'fav'), (u[1], u[11], 'fav') on conflict do nothing;

  -- 3. Sorties passées (niveaux de confiance, « à évaluer », historique)
  for i in 1..8 loop
    perform set_config('request.jwt.claim.sub', u[(array[1,2,3,11,12,1,13,2])[i]]::text, true);
    insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv)
    values ('velo', 'namur', (array['Boucle de la Meuse','Les côtes du Condroz','Sortie café','Vallée du Samson','Tour des Abbayes','Mardi soir','Plateau de Bouge','Boucle des Fagnes'])[i],
            d0 + 1, '09:00', 2.5, 27 + (i % 3), 12, 'Parking de la Citadelle')
    returning id into x;
    p := p || x;
  end loop;
  perform set_config('request.jwt.claim.sub', '', true);
  -- membres des sorties passées (toi : les deux plus récentes)
  insert into public.ride_members (ride_id, user_id) select p[1], v from unnest(array[adm, u[1], u[2], u[11], u[19], u[12]]) v on conflict do nothing;
  insert into public.ride_members (ride_id, user_id) select p[2], v from unnest(array[adm, u[2], u[3], u[19], u[13]]) v on conflict do nothing;
  insert into public.ride_members (ride_id, user_id) select p[3], v from unnest(array[u[1], u[3], u[4], u[11], u[12]]) v on conflict do nothing;
  insert into public.ride_members (ride_id, user_id) select p[4], v from unnest(array[u[1], u[2], u[4], u[6], u[13]]) v on conflict do nothing;
  insert into public.ride_members (ride_id, user_id) select p[5], v from unnest(array[u[1], u[3], u[6], u[12], u[18]]) v on conflict do nothing;
  insert into public.ride_members (ride_id, user_id) select p[6], v from unnest(array[u[1], u[2], u[3], u[4], u[11], u[6]]) v on conflict do nothing;
  insert into public.ride_members (ride_id, user_id) select p[7], v from unnest(array[u[13], u[11], u[12], u[19], u[8]]) v on conflict do nothing;
  insert into public.ride_members (ride_id, user_id) select p[8], v from unnest(array[u[2], u[1], u[6], u[8], u[3]]) v on conflict do nothing;
  for i in 1..8 loop
    update public.rides set jour = d0 - (array[2,6,10,15,21,28,35,45])[i] where id = p[i];
  end loop;
  -- avis : Chloé signalée « en retard » par deux personnes différentes ; les autres « RAS »
  perform set_config('request.jwt.claim.sub', u[1]::text, true);
  insert into public.reviews (ride_id, target, crits) values (p[1], u[19], '{0}'), (p[1], u[2], '{}'), (p[1], u[11], '{}');
  perform set_config('request.jwt.claim.sub', u[3]::text, true);
  insert into public.reviews (ride_id, target, crits) values (p[2], u[19], '{0,7}'), (p[2], u[2], '{}');
  perform set_config('request.jwt.claim.sub', u[13]::text, true);
  insert into public.reviews (ride_id, target, crits) values (p[2], u[19], '{7}');
  -- signalement ouvert (vue de l'équipe)
  perform set_config('request.jwt.claim.sub', u[1]::text, true);
  insert into public.reports (target, reason) values (u[19], 'FICTIF : coupe les virages en descente, met le groupe en danger.');

  -- 4. Sorties à venir
  -- U1 : ton groupe, après-demain, 3 membres (modifiable, membres prévenus) + un « peut-être »
  perform set_config('request.jwt.claim.sub', adm::text, true);
  -- (tes groupes de démo sont « sur invitation » : un vrai membre ne les voit pas)
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv, vis) values ('velo','namur','Sortie du dimanche (démo)', d0 + 2, '09:00', 2.5, 27, 8, 'Parking de la Citadelle', 1) returning id into x;
  insert into public.ride_invites (ride_id, user_id) values (x, u[1]), (x, u[2]), (x, u[3]), (x, u[20]);
  insert into public.ride_members (ride_id, user_id) values (x, u[1]), (x, u[2]), (x, u[3]);
  insert into public.ride_maybe (ride_id, user_id) values (x, u[20]);
  insert into public.messages (ride_id, user_id, body) values (x, u[1], 'Super, je viens ! On passe par Wépion ?'), (x, u[3], 'Je serai là 10 min avant.');
  -- U5 : ton groupe sur invitation, dans 4 jours : rejoint, peut-être, refusé, en attente
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv, vis) values ('velo','namur','Entre amis (démo, sur invitation)', d0 + 4, '08:30', 3, 28, 6, 'Place d''Armes', 1) returning id into y;
  insert into public.ride_invites (ride_id, user_id) values (y, u[1]), (y, u[2]), (y, u[4]), (y, u[7]);
  insert into public.ride_members (ride_id, user_id) values (y, u[1]);
  insert into public.ride_maybe (ride_id, user_id) values (y, u[2]);
  update public.ride_invites set declined = true where ride_id = y and user_id = u[4];
  -- U2 : Sophie, départ dans 2 h 30 : tu en fais partie, Karim annonce 10 min de retard
  perform set_config('request.jwt.claim.sub', u[1]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv) values ('velo','namur','Sortie express (démo)', t2::date, date_trunc('minute', t2)::time, 2, 27, 8, 'Parking de la Citadelle') returning id into x;
  insert into public.ride_members (ride_id, user_id) values (x, adm), (x, u[2]), (x, u[11]);
  insert into public.ride_late (ride_id, user_id, minutes) values (x, u[2], 10);
  insert into public.messages (ride_id, user_id, body) values (x, u[2], '⏱ J''arrive avec 10 min de retard.');
  -- U3 : Antoine s'est retiré à moins de 24 h ; Elke maintient ; un groupe proche est proposé
  perform set_config('request.jwt.claim.sub', u[6]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv) values ('velo','namur','Boucle du matin (démo)', t20::date, date_trunc('minute', t20)::time, 2.5, 28, 8, 'Parking de la Citadelle') returning id into x;
  insert into public.ride_members (ride_id, user_id) values (x, adm), (x, u[4]), (x, u[11]);
  perform public.sg_leader_leave(x);
  insert into public.ride_keep (ride_id, user_id) values (x, u[4]);
  insert into public.messages (ride_id, user_id, body) values (x, u[4], 'Je maintiens, quelqu''un reprend le rôle ?');
  perform set_config('request.jwt.claim.sub', u[12]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv) values ('velo','namur','Groupe proche (démo)', (t20 + interval '45 minutes')::date, date_trunc('minute', t20 + interval '45 minutes')::time, 2.5, 28, 8, 'Gare de Namur') returning id into y;
  insert into public.ride_members (ride_id, user_id) values (y, u[13]);
  -- U4 : Pieter t'invite à une sortie privée (invitation en attente pour toi)
  perform set_config('request.jwt.claim.sub', u[3]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv, vis) values ('velo','wavre','Gravel entre potes (démo)', d0 + 3, '10:00', 3, 26, 6, 'Gare de Wavre', 1) returning id into x;
  insert into public.ride_invites (ride_id, user_id) values (x, adm), (x, u[2]);
  insert into public.ride_members (ride_id, user_id) values (x, u[2]);
  -- U6 : presque complet (1 place) ; U7 : complet
  perform set_config('request.jwt.claim.sub', u[13]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv) values ('velo','namur','Plus qu''une place (démo)', d0 + 2, '14:00', 2, 26, 6, 'Parking de la Citadelle') returning id into x;
  insert into public.ride_members (ride_id, user_id) values (x, u[11]), (x, u[12]), (x, u[19]), (x, u[20]);
  perform set_config('request.jwt.claim.sub', u[11]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv) values ('velo','namur','Complet (démo)', d0 + 3, '09:30', 2, 29, 4, 'Parking de la Citadelle') returning id into x;
  insert into public.ride_members (ride_id, user_id) values (x, u[12]), (x, u[13]), (x, u[8]);
  -- U8 : Karim a modifié l'heure après ton inscription
  perform set_config('request.jwt.claim.sub', u[2]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv, support) values ('velo','namur','Heure modifiée (démo)', d0 + 5, '09:00', 3, 27, 10, 'Parking de la Citadelle', '{balai,ravito,covoit}') returning id into x;
  insert into public.ride_members (ride_id, user_id) values (x, adm), (x, u[1]);
  update public.rides set heure = '09:30' where id = x;
  -- U9 : groupe de Jean-Luc (évité) : caché pour toi
  perform set_config('request.jwt.claim.sub', u[18]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv) values ('velo','namur','Groupe d''une personne évitée (démo)', d0 + 2, '10:00', 2, 29, 8, 'Parking de la Citadelle');
  -- U10 : sortie de club à identifier (vue de l'équipe)
  perform set_config('request.jwt.claim.sub', u[12]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv, org) values ('velo','namur','Sortie du club (démo)', d0 + 6, '09:00', 3, 28, 20, 'Parking de la Citadelle',
    '{"name":"Cyclo-club fictif","open":true}'::jsonb) returning id into x;
  insert into public.ride_members (ride_id, user_id) values (x, u[19]);
  -- Autres sports
  perform set_config('request.jwt.claim.sub', u[16]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv) values ('course','wavre','Footing du lac (démo)', d0 + 2, '18:30', 1, 26, 10, 'Lac de Genval') returning id into x;
  insert into public.ride_members (ride_id, user_id) values (x, u[7]), (x, u[2]);
  perform set_config('request.jwt.claim.sub', u[9]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv) values ('rando','namur','Rando des crêtes (démo)', d0 + 3, '10:00', 4, 24, 12, 'Citadelle') returning id into x;
  insert into public.ride_members (ride_id, user_id) values (x, u[4]);
  perform set_config('request.jwt.claim.sub', u[14]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv) values ('padel','namur','Padel du jeudi (démo)', d0 + 2, '19:00', 1.5, 25, 4, 'Club de padel') returning id into x;
  insert into public.ride_members (ride_id, user_id) values (x, u[15]), (x, u[5]);
  perform set_config('request.jwt.claim.sub', u[17]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv) values ('natation','namur','Longueurs du matin (démo)', d0 + 1, '07:00', 1, 24, 6, 'Piscine') returning id into x;
  insert into public.ride_members (ride_id, user_id) values (x, u[13]);
  perform set_config('request.jwt.claim.sub', u[15]::text, true);
  insert into public.rides (sport, lieu, nom, jour, heure, duree, allure, max, rdv) values ('muscu','namur','Séance jambes (démo)', d0 + 2, '18:00', 1, 25, 4, 'Salle');

  -- 5. Disponibilités (agenda des amis, comptage par créneau, tableau de l'équipe)
  for i in 1..12 loop
    perform set_config('request.jwt.claim.sub', u[i]::text, true);
    insert into public.dispos (user_id, sport, jour, slot, lieu, lat, lng, allure)
    values (u[i], 'velo', d0 + 3, 0, 'namur', 50.4605, 4.8606, 27) on conflict do nothing;
    if i <= 4 then
      insert into public.dispos (user_id, sport, jour, slot, lieu, lat, lng, allure)
      values (u[i], 'velo', d0 + 5, 1, 'namur', 50.4605, 4.8606, 27) on conflict do nothing;
    end if;
  end loop;

  -- 6. RDV habituels : trois jauges (beaucoup, moyen, peu de monde) et un RDV proposé à valider
  wd := extract(dow from d0 + 2)::int;
  perform set_config('request.jwt.claim.sub', u[1]::text, true);
  insert into public.rdv_spots (sport, ville, spot, wd, h, allure, lat, lng) values ('velo','Namur','Citadelle (démo, plein)', wd, '18:30', 28, 50.4605, 4.8606) returning id into rdv1;
  insert into public.rdv_spots (sport, ville, spot, wd, h, allure, lat, lng) values ('velo','Namur','Gare (démo, moyen)', wd, '09:00', 26, 50.4689, 4.8622) returning id into rdv2;
  insert into public.rdv_spots (sport, ville, spot, wd, h, allure, lat, lng) values ('velo','Namur','Jambes (démo, peu)', wd, '17:00', 25, 50.4600, 4.8730) returning id into rdv3;
  update public.rdv_spots set approved = true where id in (rdv1, rdv2, rdv3);
  for i in 1..9 loop
    perform set_config('request.jwt.claim.sub', u[i]::text, true);
    insert into public.rdv_responses (rdv_id, jour, resp) values (rdv1, d0 + 2, case when i <= 7 then 'yes' else 'maybe' end) on conflict do nothing;
    if i between 2 and 6 then insert into public.rdv_responses (rdv_id, jour, resp) values (rdv2, d0 + 2, case when i <= 4 then 'yes' else 'maybe' end) on conflict do nothing; end if;
    if i = 9 then insert into public.rdv_responses (rdv_id, jour, resp) values (rdv3, d0 + 2, 'yes') on conflict do nothing; end if;
  end loop;
  perform set_config('request.jwt.claim.sub', u[2]::text, true);
  insert into public.rdv_spots (sport, ville, spot, wd, h, allure, lat, lng) values ('velo','Wépion','Rond-point (démo, à valider)', (wd + 1) % 7, '08:00', 27, 50.4180, 4.8650);

  perform set_config('request.jwt.claim.sub', '', true);
  raise notice 'OK : 20 membres fictifs créés (visibles de tes seuls comptes admin).';
end $$;
