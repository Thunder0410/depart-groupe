-- Remise de la semaine de Plus au chef de file (à lancer sur la base de test : psql -f). Tout est annulé à la fin (rollback).
begin;
insert into auth.users(id,email,raw_user_meta_data) select ('00000000-0000-0000-0000-0000000000'||lpad(g::text,2,'0'))::uuid, 'u'||g||'@t.be', jsonb_build_object('prenom','U'||g) from generate_series(1,20) g;
insert into public.profiles(id,prenom) select id,'U' from auth.users where email like 'u%@t.be' on conflict do nothing;
-- 16 dispos samedi passé (il y a 4 jours), matin, Namur
insert into public.dispos(user_id,sport,jour,slot,lieu,lat,lng,allure) select ('00000000-0000-0000-0000-0000000000'||lpad(g::text,2,'0'))::uuid,'velo',current_date+1,0,'namur',50.46,4.86,28 from generate_series(2,17) g;
-- ride leader u01 : insertion => ratio figé
select set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000001',true);
insert into public.rides(id,sport,leader,lieu,lat,lng,jour,heure,duree,allure,max) values ('10000000-0000-0000-0000-000000000001','velo','00000000-0000-0000-0000-000000000001','namur',50.47,4.87,current_date+1,'09:00',2,28,10);
select 'ratio', supply_ratio from public.rides where id='10000000-0000-0000-0000-000000000001';
insert into public.ride_members(ride_id,user_id) values ('10000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000001') on conflict do nothing;
insert into public.ride_members(ride_id,user_id) select '10000000-0000-0000-0000-000000000001',('00000000-0000-0000-0000-0000000000'||lpad(g::text,2,'0'))::uuid from generate_series(2,4) g;
set session_replication_role=replica; update public.rides set jour=current_date-4; update public.dispos set jour=current_date-4; set session_replication_role=origin;
insert into public.lists(owner,target,kind) select '00000000-0000-0000-0000-000000000001',('00000000-0000-0000-0000-0000000000'||lpad(g::text,2,'0'))::uuid,'fav' from generate_series(2,4) g;
select 'tous favoris', public.sg_award_leaders();
delete from public.lists where target='00000000-0000-0000-0000-000000000004';
select 'un hors favoris', public.sg_award_leaders();
select 'rejoue', public.sg_award_leaders();
select 'outlook', public.sg_supply('velo',current_date-4,'09:30',50.46,4.86,'namur',29,'00000000-0000-0000-0000-000000000018',true);
update public.rides set supply_ratio=1 where id='10000000-0000-0000-0000-000000000001';
select 'ratio non modifiable', supply_ratio from public.rides where id='10000000-0000-0000-0000-000000000001';
rollback;
