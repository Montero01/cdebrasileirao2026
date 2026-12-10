-- Teste real do perfil do Rodrigo. Todos os lançamentos de teste são revertidos.
begin;
set local statement_timeout='30s';
set local plpgsql.check_asserts=on;
select set_config('brasi_test.actor',(select id::text from public.profiles where full_name='Rodrigo F. L. Campos'),true);
set local role authenticated;
do $test$
declare edition uuid;team text;player_name text:='QA cartão '||gen_random_uuid()::text;saved int;
begin
 perform set_config('request.jwt.claim.sub',current_setting('brasi_test.actor'),true);
 assert exists(select 1 from public.profiles where id=auth.uid()and role='supervisor'),'Perfil correto do Rodrigo';
 select e.id,t.id::text into strict edition,team from public.brasileirao_editions e join public.brasileirao_teams t on t.edition_id=e.id order by e.created_at desc,t.id limit 1;
 insert into public.brasileirao_cards(edition_id,team_id,round,player,criterion,count)
 values(edition,team,1,player_name,'yellow',1),(edition,team,1,player_name,'red',2),(edition,team,1,player_name,'assiduidade',1);
 assert exists(select 1 from public.brasileirao_cards where edition_id=edition and team_id=team and round=1 and player=player_name and criterion='yellow'and count=1),'Amarelo persistido e relido';
 assert exists(select 1 from public.brasileirao_cards where edition_id=edition and team_id=team and round=1 and player=player_name and criterion='red'and count=2),'Vermelho persistido e relido';
 insert into public.brasileirao_cards(edition_id,team_id,round,player,criterion,count)
 values(edition,team,1,player_name,'yellow',3)
 on conflict(edition_id,team_id,round,player,criterion)do update set count=excluded.count
 returning count into saved;
 assert saved=3,'Upsert devolve a gravação confirmada';
 assert(select count(*)=1 from public.brasileirao_cards where edition_id=edition and team_id=team and round=1 and player=player_name and criterion='yellow'),'Sem duplicação de cartão';
 begin
  insert into public.brasileirao_cards(edition_id,team_id,round,player,criterion,count)values(edition,team,1,player_name,'blue',1);
  raise exception 'Cor inválida aceita';
 exception when check_violation then null;end;
 begin
  update public.brasileirao_cards set count=4 where edition_id=edition and team_id=team and round=1 and player=player_name and criterion='yellow';
  raise exception 'Limite maior que três aceito';
 exception when check_violation then null;end;
 begin
  update public.brasileirao_cards set count=-1 where edition_id=edition and team_id=team and round=1 and player=player_name and criterion='yellow';
  raise exception 'Valor negativo aceito';
 exception when check_violation then null;end;
 update public.brasileirao_cards set count=0 where edition_id=edition and team_id=team and round=1 and player=player_name and criterion='red';
 assert exists(select 1 from public.brasileirao_cards where edition_id=edition and team_id=team and round=1 and player=player_name and criterion='red'and count=0),'Retirada de cartão persistida';
 assert exists(select 1 from public.brasileirao_cards where edition_id=edition and team_id=team and round=1 and player=player_name and criterion='assiduidade'and count=1),'Formato anterior preservado';
end$test$;
rollback;
