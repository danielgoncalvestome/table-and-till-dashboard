# Crumb migration

- [x] Keep reservations and availability live everywhere: public booking, calendar, room, dialogs and dashboard
- [x] Inspect archive and inventory capabilities
- [x] Enable Lovable Cloud and email/password authentication
- [x] Copy application source, assets and tests without credentials
- [x] Apply all 36 original database migrations in order
- [x] Recreate storage buckets and access rules
- [x] Regenerate backend types and resolve compatibility issues
- [x] Run all 155 tests and verify public and signed-out flows
- [x] Verify signed-in reservation creation, deletion and cross-page realtime propagation
- [ ] Verify live Paddle, email delivery and admin AI import — credentials and sender-domain setup pending
- [ ] Import existing application records, user exports and stored files
- [ ] Publish, then update external webhook and callback URLs

- [x] Editor de sala: remover a dependência de "Mesas e zonas", que já não existe
- [x] Salas: zoom predefinido (100%) mais afastado
- [x] Dock: ícone de limpeza na ação rápida selecionada
- [x] Criação de pedidos: opção take-away pré-selecionada, independente das mesas
- [x] Análise: relatório PDF refeito de raiz, um por separador (Menu, Reservas, Pedidos)
- [x] Mesas: pontinho vermelho no ícone quando existem pedidos por entregar, em todas as vistas
- [x] Modo Sala: manter as notificações visíveis
- [x] Definições: configurar todos os tipos de notificações existentes e verificar a persistência
- [x] Reserva: tudo encostado ao topo, botão ao fundo, identificação mais pequena e animada
- [x] Reserva: sem escolhas pré-definidas (data, pessoas, horário só aparecem depois de escolhidos)
- [x] Reserva: cabeçalho "Reservar mesa" fixo, sem piscar ao carregar numa secção
- [x] Reserva (pré-visualização do Design): botão "Pedir reserva" encostado ao fundo
- [x] Reserva: remover as molduras dos campos da identificação
- [x] Reserva: letra dos campos mais pequena e sem "(opcional)"
- [x] Reserva: remover a animação de entrada repetida dos valores do resumo
- [x] Reserva: mostrar ícone de espaço quando não existe logótipo no cabeçalho

- [x] Botão de reservas flutuante: fixo ao fundo na pré-visualização do Design, com escolha de cor e letra ao selecioná-lo
- [x] Interruptor "Botão de reservas" na barra do Design sobrepõe-se aos outros controlos
- [x] Botão de reservas flutuante: sem sombra
- [x] Painel: widget "Pratos" em grelha com ações rápidas, pedidos e avaliação por prato
- [x] Painel: mais ações de controlo no widget "Controlo do menu"
- [x] Painel: widgets de estatísticas do menu, interativos e com gráficos simples
- [x] Painel: widget "Resumo do menu" que junta as estatísticas rápidas, interativo
- [x] Painel: ajustar todos os widgets ao espaço disponível, sem conteúdo cortado nem scroll interno; listas compridas com setas
- [x] Homepage: fixar os três cartões «Mudou um preço?», «Acabou o polvo?» e «Novo menu de jantar?» sempre abertos

## Editor por secções
- [x] Dividir seleção e painel direito em Capa, Cabeçalho, Produtos e Rodapé
- [x] Capa só com imagem/logótipo: altura, tamanho, posições e fixação opcional
- [x] Cabeçalho com chamadas rápidas e elementos reordenáveis; Rodapé com elementos contextuais
- [x] Bloquear edição direta dos produtos e manter opções rápidas/Avançado
- [x] Verificar seleção, controlos, ordem e comportamento no menu público

- [x] Recuperar fundo subtil dos botões do painel ao passar o rato, sem mudar o estado em repouso

- [ ] Confirmar gravação e restauro no espaço real — depende de sessão na pré-visualização; apresentação verificada com dados demonstrativos sem escrever no espaço

## Ajustes agrupados do editor
- [x] Agrupar Texto, Disposição, Imagens e Botões; formatação de texto nos essenciais
- [x] Acrescentar mais fontes visualmente distintas
- [x] Verificar os controlos e a aplicação na pré-visualização

## Fundo e elementos do editor
- [x] Centralizar fundo da página e retirar Aparência das secções
- [x] Mover a lista de elementos para a esquerda da pré-visualização e verificar seleção/reordenação
- [x] Deixar apenas a janela Elementos flutuante e mais larga
- [x] Usar na janela Elementos a cor do painel direito

- [x] Retirar molduras de seleção e desfocar apenas as outras secções no editor de menu.

- [x] Substituir desfoque por moldura minimalista à largura completa da pré-visualização.

- [x] Transformar Paletas em janela flutuante à esquerda com amostras de fundo e tipografia em grelha.

- [x] Corrigir o alinhamento da pré-visualização com janelas à esquerda.
- [x] Abrir os elementos por baixo do botão, numa lista compacta ajustada ao ecrã, sem substituir os ajustes à direita.
- [x] Retirar da barra do editor do menu os botões «Adicionar elemento» e «Camadas».
- [x] Retirar o botão «Tipografia» da barra do editor do menu.
- [x] Mostrar o nome ao lado do ícone nos botões «Modelos» e «Cores» da barra do editor.
- [x] Passar a janela das Paletas, tal como está, para «Modelos».

## Emails aos clientes
- [x] Emails de reserva confirmada, pedido take-away recebido e pedido pronto, em nome do espaço, com ícones, imagens e botões
- [x] Separador «Emails» no Design com pré-visualização, textos, botões, cores e envio de teste
- [x] Definições «Emails aos clientes»: ligar/desligar cada email, reservas da equipa e endereço de resposta
- [x] Ligar o envio a todas as confirmações de reserva e ao estado «Pronto» dos pedidos; email opcional no fecho do take-away
- [ ] Confirmar a pré-visualização e o envio de teste dentro da conta — depende de sessão iniciada na pré-visualização

## Detalhe do produto
- [x] Editar o detalhe por secções (Cabeçalho, Galeria, Informação) com elementos ordenáveis e adicionáveis no cabeçalho
- [x] Galeria com destaque e miniaturas, carrossel, grelha ou lista
- [ ] Confirmar o editor dentro da conta com produtos reais — depende de sessão iniciada na pré-visualização
- [x] Um só elemento «Avaliação» com vários modelos
- [x] No detalhe, o fundo escolhido num elemento do cabeçalho passa a ser o fundo de todo o cabeçalho
- [x] Botão flutuante de adicionar no detalhe (ícone, texto, ambos, preço e posição)
- [x] Botões de adicionar e carrinho: sempre nos links das mesas; no link geral só com take-away ligado
- [x] Configuração atual do detalhe como predefinição inicial de todos os espaços

## Emails para os espaços
- [x] Definições «Notificações por email»: endereço, escolha das notificações e envio de teste
- [x] Administração «Avisos por email»: envio a todos ou a espaços escolhidos, teste e histórico
- [x] Ligar o envio às reservas online, aos pedidos das mesas e take-away e às respostas do apoio
- [ ] Confirmar os envios dentro da conta — depende de sessão iniciada na pré-visualização

## Controlos das notificações
- [ ] Mover Criar alertas para baixo de todas as notificações
- [ ] Silenciar avisos no ecrã e som com quatro durações e reativação
- [ ] Verificar durações, controlos e manutenção do histórico

## Novo email da Crumb
- [x] Substituir os destinatários privados dos avisos pelo novo Gmail; contactos públicos apenas @crumb.pt
- [x] Verificar os testes dos avisos; confirmar o contacto público na página de privacidade
- [ ] Configurar reencaminhamento de @crumb.pt — depende da criação da conta no ImprovMX pelo proprietário
- [x] Manter o email da conta de acesso, por escolha do proprietário
- [x] Separar o Gmail privado do endereço público @crumb.pt
- [x] Usar suporte@crumb.pt como contacto público por escolha do proprietário

## Pratos do dia
- [x] Mostrar os pratos do dia como categoria na pré-visualização do Design
- [x] Nome predefinido «Especiais do dia»

## Design (Dec 2026)
- [x] Categorias: opção para o menu abrir com todas as categorias seguidas ou uma de cada vez (ajustes de «Categorias» no cabeçalho)
- [x] Barra do Design: trocar o botão «Cores» pelos botões das cores principais do menu
- [x] Ajustes do cabeçalho/rodapé sem efeito (alinhamento, fundo, tamanho) corrigidos; capa e produtos revistos
- [ ] Rever da mesma forma os ajustes dos editores de Reservas e Emails (não testados)
- [x] Edição de produto: galeria de imagens toda no Essencial; a primeira imagem é a principal e as imagens arrastam-se para mudar a ordem.
- [x] Edição de produto: promoção passa a um único campo de preço promocional ao lado do destaque.
- [x] Edição de produto: a pré-visualização mostra a página de produto real, com o aspeto definido no Design.
- [x] Edição de produto: pré-visualização removida da janela.
- [x] Menus: barra de produto reformulada (factos, promoção, disponibilidade com legenda, ações rápidas).
- [x] Menus: cartão ao lado dos especiais do dia com QR do menu público, copiar link e copiar QR.
- [x] Menus: filtros (Todos, Destaques, Esgotados) compactos debaixo do cartão do QR, à altura dos especiais do dia; filtro «Sem fotografia» removido.
- [x] Menus: filtros sem fundo branco.
- [x] Menus: campo do preço na barra do produto mais moderno, com o símbolo do euro apenas indicativo.
- [x] Edição de produto: sem «Descrição detalhada»; há uma só descrição, a do Essencial.
- [x] Menus: campo do preço sem fundo cinzento nem moldura.

- [x] Traduções automáticas: retirar as traduções escritas pelo espaço; menu traduzido sozinho para EN, ES, FR, DE, IT.
- [x] Calendário de reservas: retirar o botão «Lista de espera» e pôr no lugar um botão para adicionar um evento personalizado ao calendário.
- [x] Análises: fundir os cartões de números num único cartão com gráficos minimalistas e interativos, próprio de cada separador (menu, reservas, pedidos).
- [x] Design: nos elementos dos produtos, edição própria dos recomendados/destacados, como o bloco de produtos mas independente dele.
- [x] Esconder todas as barras de scroll verticais da app (scroll só com o dedo ou o rato).

- [x] Histórico de notificações: seletor de páginas (números + setas) com limite por página conforme o tamanho do widget
- [x] Painel: widget dos pratos do dia
- [x] Calendário de reservas: dia, pesquisa e vistas sempre na mesma linha
- [x] Barra de topo por cima do menu lateral quando este está ativo
- [x] Menu lateral: compactar os controlos do fundo (modo escuro, notificações, hora, sair, Dock)
- [x] Modo Sala: botão «Sair do Modo Sala» passa para o topo
- [x] Menu lateral: legenda nos ícones compactos do fundo
- [x] Botão «Adicionar Widgets» também com o menu lateral (dock desligada)

- [x] Retirar avisos de «Guardado» e a confirmação dos alergénios, incluindo caixa e alertas pendentes

- [x] Histórico: ícone de limpeza e remoção automática após uma semana, preservando notificações fixadas

- [x] Menu: modernizar o seletor de idiomas

- [x] Notificações: avisos de ações apenas temporários, sem histórico nem painel, incluindo avisos antigos
- [x] Menu: seletor de idiomas minimalista, em cápsula sem moldura, com lista em janela de vidro e marca de seleção à direita
- [x] Reservas: modelos de cartões e paletas de cores no Design, incluindo a paleta «Predefinição» com as cores originais
- [x] Reservas: títulos dos cartões e mensagem editáveis com formatação de texto; cores da página no cabeçalho do editor

## Novos modelos de menu
- [x] Acrescentar Histórias, Jornal, Cartas e Mosaico com as interações reais do menu
- [x] Disponibilizar modelos e ajustes no Design, mantendo edição partilhada
- [x] Verificar interações, apresentação móvel e compatibilidade com os modelos existentes (dados demonstrativos, sem alterar o espaço)

## Edição integrada da sala
- [x] Ativar edição diretamente sobre Modo Sala e eliminar a planta de edição antiga
- [x] Selecionar, arrastar, redimensionar, rodar, duplicar e adicionar mesas/objetos, com cores e ajustes
- [x] Verificar gravação, regresso ao modo operacional e proteção das alterações (dados demonstrativos isolados; sem escrever no espaço real)

## Página exclusiva de Modo Sala
- [x] Abrir a Sala diretamente em Modo Sala, retirando a apresentação antiga
- [x] Regressar à página anterior ao sair, mantendo proteção de alterações
- [x] Verificar entrada, saída e acesso direto (dados demonstrativos)

## Reformulação de Menu Intelligence
- [x] Criar áreas dedicadas e colapsáveis, assuntos visíveis e destaque escolhidos pelo espaço, gráficos e navegação minimalista
- [x] Elaborar dicas fundamentadas nos dados, com imagens, explicação e passos práticos
- [x] Verificar interações, estados sem dados, apresentação móvel e cálculos (dados demonstrativos; sem alterar o espaço)

## Unidades manuais e rótulo de disponibilidade
- [x] Registar unidades manuais por produto e dia e ligá-las à Análise e Menu Intelligence, sem criar pedidos ou valor
- [x] Retirar o título, ícone e subtítulo do Menu Intelligence
- [x] Retirar «Esgotado» de cima da imagem do produto
- [x] Verificar registo, remoção, totais e apresentação dos produtos com dados demonstrativos isolados (sem escrever no espaço real)

## Preparação final do lançamento
- [ ] Notificações: Limpar todas e deslize no telemóvel, preservando fixadas
- [ ] Planos Menu 9 €, Take Away 12 €, Restaurante 18 €: apresentação, pagamentos e acessos sincronizados; sem referências comerciais a dispositivos
- [ ] Período grátis com todas as funções (confirmado)
- [ ] Revisão final: testes automáticos, navegação real, estados de erro, estética e desempenho no computador e telemóvel
- [ ] Publicar e confirmar os três preços no catálogo real (novo plano sincroniza na publicação)
- [ ] Reencaminhamento de suporte@crumb.pt para Gmail privado: aguarda configuração externa
