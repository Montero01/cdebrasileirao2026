-- Compatibilidade com a interface atual sem reinterpretar cartões históricos.
-- Mantém os limites, a chave do lançamento, os dados e as permissões existentes.
alter table public.brasileirao_cards
 drop constraint brasileirao_cards_criterion_check;
alter table public.brasileirao_cards
 add constraint brasileirao_cards_criterion_check
 check(criterion in('yellow','red','assiduidade','performance','seguranca'));
