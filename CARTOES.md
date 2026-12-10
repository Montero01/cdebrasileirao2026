# Correção do preenchimento de cartões — 10/12/2026

A interface atual grava cores `yellow` e `red`, mas a restrição `brasileirao_cards_criterion_check` aceitava somente `assiduidade`, `performance` e `seguranca`. A tela alterava os contadores antes do retorno da gravação e ignorava o erro. Por isso um cartão podia aparecer e desaparecer ao consultar novamente.

## Banco e registros existentes

`sql/cartoes_amarelos_vermelhos.sql` acrescenta as duas cores às opções aceitas, mantendo os critérios anteriores para compatibilidade com os dados históricos. O limite de zero a três, a chave do lançamento e as permissões existentes foram preservados. Nenhum registro anterior foi convertido em outra cor ou excluído.

## Tela

- Pontuação e cartões só atualizam o contador e a classificação após a confirmação da gravação no Supabase.
- Uma falha mostra uma mensagem persistente no formulário; não anuncia sucesso nem altera o valor confirmado.
- Durante uma gravação os controles aguardam a resposta, evitando cliques concorrentes com o mesmo valor antigo.
- Leituras de times, pontos e cartões são aplicadas em conjunto. Uma falha mantém os dados anteriores e exige atualização antes de editar novamente.
- As consultas são paginadas e têm ordenação estável; não se limitam aos primeiros mil registros.
- Atualizar mantém a edição selecionada. Uma resposta antiga não substitui a edição escolhida depois.
- Nomes com aspas são tratados como texto nos controles de cartão.
- Registros de critérios antigos e jogadores anteriores permanecem consultáveis no bloco recolhido **Registros anteriores preservados** de cada time/rodada. Não são reinterpretados como amarelos ou vermelhos.

## Endereço de uso

https://montero01.github.io/cdebrasileirao2026/

Uma cópia antiga de `index.html` guardada no computador não recebe alterações da interface automaticamente. Usar o endereço publicado garante o carregamento da versão mantida no repositório. A versão desta correção está identificada no HTML como `20261210-cartoes`.

Lançamentos rejeitados pelo banco na versão anterior podem não ter sido armazenados. Esta correção não inventa nem recupera valores que nunca foram gravados; esses lançamentos precisam ser conferidos e refeitos quando necessário.

## Validação

- `testes/cartoes.sql`: gravação e releitura de amarelo/vermelho com o perfil real do Rodrigo F. L. Campos, upsert sem duplicação, retirada de cartão, limites e preservação do formato anterior. Toda a transação é revertida.
- `node testes/cartoes.mjs`: DOM e API simulada, persistência/releitura, recusa do banco, pontuação, cliques simultâneos, carregamento parcial, mais de mil cartões, respostas fora de ordem, histórico, nomes e controles de edição.

Os testes de DOM não equivalem a login e renderização em um navegador real. O teste SQL usa as tabelas e regras reais sob o papel `authenticated` e não deixa dados de teste.
