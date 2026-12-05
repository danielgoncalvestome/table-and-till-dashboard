# Reservas e disponibilidade em tempo real

## Objetivo

Manter reservas, estados, mesas, lista de espera e horários disponíveis sincronizados automaticamente na página pública e em todo o painel, sem esperar pelos intervalos atuais de 10–30 segundos.

## Implementação

1. Criar notificações privadas por espaço na base de dados para alterações em reservas, lista de espera, mesas, zonas e configurações de reserva. O evento não transporta dados de clientes; apenas indica que deve ser feita uma nova leitura através das permissões já existentes.
2. Permitir escuta apenas a visitantes de espaços públicos e a membros autorizados desse espaço.
3. Adicionar um hook comum que atualiza, com um pequeno agrupamento de eventos simultâneos, todas as consultas relacionadas: calendário, sala, pesquisa, pendentes, disponibilidade, estatísticas, lista de espera e página pública.
4. Ligar o hook no painel e na página pública de reservas, remover subscrições duplicadas e substituir os intervalos de atualização redundantes. Reativar os dados depois de uma reconexão.
5. Adicionar testes das regras de invalidação, aplicar a migração, verificar o build e testar uma alteração real propagada entre duas páginas abertas quando houver uma conta disponível.
6. Não esquecer da confirmação de reservas (quando está ativada), a reserva só fica aceite quando é confirmada

## Detalhes técnicos

- Realtime Broadcast privado com o tópico `booking:<slug>`.
- Triggers por instrução, agrupando alterações em massa num único evento por espaço.
- As leituras continuam a usar as RPCs transacionais e as políticas RLS existentes; a disponibilidade nunca é calculada ou autorizada apenas no navegador.