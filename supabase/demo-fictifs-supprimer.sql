-- SportsGroup : supprimer les 20 membres FICTIFS de démonstration (supabase/demo-fictifs.sql)
-- Supabase > SQL Editor : coller et cliquer sur Run. Tout ce qui leur appartient part avec eux
-- (profils, groupes qu'ils ont créés, inscriptions, messages, avis, disponibilités, RDV proposés).
-- Tes groupes de démonstration (nom « (démo… ») sont supprimés aussi ; tes vrais groupes restent.
delete from public.rides where nom like '%(démo%' and leader in (select id from public.profiles where is_admin);
delete from public.rdv_spots where author in (select id from public.demo_users);
delete from public.reports where reporter in (select id from public.demo_users) or target in (select id from public.demo_users);
delete from auth.users where id in (select id from public.demo_users) or email like '%@demo.sportsgroup.invalid';
select count(*) as fictifs_restants from public.demo_users;
