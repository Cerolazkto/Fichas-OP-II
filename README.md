# Ficha OP II — v0.1.16

Extensão comunitária **não oficial** para Owlbear Rodeo. A v0.1.15 consolidou o novo criador de armas, cards de armas, proteções, consumíveis e itens comuns, além do criador unificado de munições.

## Lanterna única (extensão separada)

A pasta `lanterna/` é outra extensão, com manifesto próprio (`lanterna/manifest.json`). Ela mantém iguais a luz do **Tempest!** e a do **Dynamic Fog**, que continuam instaladas na sala: raio, cone, direção, acender, apagar e remover passam de uma para a outra. As regras ficam em `lanterna/nucleo.js`.

- Quem copia é o navegador do mestre, que precisa estar na sala.
- Só luzes postas com a extensão aberta são juntadas sozinhas. As que já estavam na cena são juntadas pelo menu do token, porque cada luz pesa no Tempest!.
- **Noite e luzes desenhadas pela Lanterna** (ligado de fábrica): a hora do dia sai do Tempest! e passa para o painel da Lanterna, que desenha a noite e as luzes na tela de cada pessoa. O Tempest! confere até 320 trechos de parede em cada ponto da tela, dentro da placa de vídeo; `lanterna/noite.js` calcula as paredes no processador e manda só o alcance em 160 direções por luz. Clima, filtros e a edição das luzes continuam no Tempest!.
- Limites do desenho: 16 luzes acesas por vez; "Keep inside a zone" é ignorado; formas desenhadas iluminam em círculo; durante o arraste a luz só muda de lugar ao soltar o token. A opção "Day and night" das luzes é desligada, porque o Tempest! as desenharia através das paredes. Zonas com hora própria continuam no Tempest!, sem paredes.
- A noite fica na camada `RULER`, por baixo da névoa, com misturas `COLOR` e `MODULATE`. Em `POST_PROCESS` cada efeito recebe a cena sem os outros, e os filtros do Tempest! apagavam a noite num quadrado de 100.000 unidades em volta do token.
- Se houver gravações demais ou falhas seguidas, a cópia para sozinha até recarregar a página.
- Personagens ganham luz primária na névoa; objetos ganham luz secundária.
- Cor, brilho e animação são só do Tempest!; borda e tipo são só do Dynamic Fog.
- Funciona em imagens e círculos. Nas outras formas o Dynamic Fog acende a luz no canto do desenho.
- `obr-sdk.js` é o SDK do Owlbear 3.1.0 empacotado; licenças em `LICENCAS.txt`.

## Regras oficiais — Playtest Gamma v1.0 (24/12/2026)

As fichas novas seguem a criação de personagem oficial, no modo rápido, em três passos: **perfil, vocação e ocupação**. Onde a regra oficial conflita com os homebrews, vale a oficial. Os dados e cálculos ficam em `oficial.js`.

- **Ocupação** (12): define atributos, perícias em d6, PV, PD e natureza. PV e PD máximos são Físico/Emoção + natureza × nível + vocação + ajuste manual.
- **Vocação** (10 oficiais): Robusto, Resoluto, Perito e Cativante entram nos cálculos; as outras mostram custo e bônus do patamar atual. As vocações antigas (Vulcan, Static e da mesa, inclusive Possuído e Traumatizado) saíram da seleção; quem já tem uma fica com ela até escolher outra.
- **Perícias:** Persuasão, Pesquisar e Intimidação passam a se chamar Carisma, Inspecionar e Intimidar (ids internos preservados). Cada campo de Aptidão é uma perícia própria. Limites de dado por patamar viram avisos.
- **Relações:** pontos iguais à metade da Emoção, até 3 por relação, com uso único por missão.
- **Caixinha Ocupação:** aparece em todas as fichas, ao lado de Perfil e Vocação. Numa ficha de regras antigas, escolher uma vocação ou ocupação oficial pergunta antes e passa a ficha para o Playtest Gamma.
- **Riqueza:** sete categorias com espaços de compra I–VI no lugar de PC, em todas as fichas.
- **Carga:** até o Físico sem penalidade e até o dobro ficando lento; armas ocupam 1 espaço, ou 2 se usam as duas mãos.
- **Fichas antigas** continuam em Vulcan ou Static até o jogador apertar **Usar regras oficiais**. Dá para voltar em *Detalhes e regras*.
- **Ainda não publicado no playtest:** modo avançado, poderes gerais, especializações e NEX. Os talentos da mesa cobrem os níveis de poder até lá.

### Ferramentas do mestre

O Painel do Mestre tem quatro abas: **Fichas**, **Cena**, **Rolagens** e **Regras**. Regras e tabelas em `gm-rules.js`, cálculos em `gm-scene.js`, botões e campos em `gm-tools.js`, telas em `gm-tools-view.js`.

- **Cena:** combate por fases, furtividade com turno do algoz, perseguição com metas por rodada e investigação com sobrecarga mental. Jogadores que compartilham a ficha entram com os dados atuais; NPCs e monstros entram como cópia, sem alterar a ficha original.
- **Cenas do Obsidian:** importa `.md` com títulos, `Descrição:` e tabelas `Perícia | DT | Informação`. Entram no backup do mestre.
- **Rolagens:** teste com passos, dados bônus, críticos e pavor; tabelas de lesão, trauma, falha crítica e confuso; teste estendido e fechadura.
- **Regras:** resumos do Playtest Gamma com busca e página do livro.
- Tudo fica no navegador do mestre (`ficha-op2-comunidade/v1/mestre-cena`) e nunca é transmitido aos jogadores.
- **Leitura adotada:** na sobrecarga mental Abominável, 3ª rodada, o PDF imprime "10" sem o ícone de dado; foi lido como d10.

### Arsenal da Van

O catálogo é o do PDF *Arsenal da Van* (67 itens em 9 categorias), igual para fichas oficiais, Vulcan, Static e NPCs. Dados e regras em `arsenal.js`, telas em `arsenal-view.js`.

- **Pegar na van** é grátis; **Comprar** gasta um espaço do preço do item (I, II ou III). Itens únicos só podem ser pegos uma vez.
- **Armas** começam descarregadas. Recarregar tira munição dos pacotes compatíveis, Disparar gasta 1 e Rajada gasta 10. Pacote vazio não ocupa espaço, e metade das flechas disparadas pode ser recuperada.
- **Vestuário:** só dois itens vestidos dão benefício. Pontos de armadura reduzem 10 de dano cada. A Mochila vestida dá 2 espaços.
- **Bônus de perícia** dos itens entram nas rolagens, com limite de 2 para mais ou para menos.
- **Laboratório Portátil e Laser de Varredura** aparecem com o aviso de indisponíveis neste playtest.
- **Saíram:** catálogo antigo (inclusive Esotéricos), criadores de armas e munições, compra de modificações, preparo de flechas e PC. Itens antigos já salvos continuam na ficha, marcados como "Item das regras antigas", até o jogador remover.

As seções abaixo são o histórico das versões anteriores; onde falam de PC, catálogo, criadores ou modificações, vale o que está aqui.

## Novidades — v0.1.16 (rascunho para o mestre)

- **Painel do Mestre:** acessível quando o papel no Owlbear é `GM`. Jogadores podem compartilhar voluntariamente sua ficha ativa; o mestre consulta a cópia em modo somente leitura.
- **Compartilhamento de fichas:** transmissão efêmera e criptografada (RSA-OAEP + AES-GCM, com divisão em mensagens compatíveis com os limites da API do Owlbear). Somente um índice de nome/ID fica nos metadados para seleção de vínculo. Não exige backend externo, mas requer GM e jogador online com a extensão aberta; a cópia da ficha **não persiste entre sessões**.
- **Tokens:** menu de contexto “Vincular ficha” exclusivo do mestre e “Acessar ficha” para abrir a consulta do token. O token armazena somente uma referência à ficha, não o conteúdo nem segredos do monstro.
- **Criador de NPC:** PV, vocação, perícias e **inventário integrado ao dos personagens**, em layout próprio com acento neutro/branco, sem perfil. Pode importar, trocar e remover um retrato local (JPG/PNG/WebP). As perícias mostram seu atributo-base, sem adicionar atributos à ficha simplificada.
- **Criador de Monstro:** PV, atributos, perícias, **elementos múltiplos com um principal**, ações, poderes e seção “Enigma do Medo” disponível sempre que Medo estiver entre os elementos (inclusive como secundário). Retrato local e visual por elemento principal: Sangue vermelho, Morte preto, Energia roxo, Medo azul quase branco; Conhecimento dourado. A opção “Outro” foi removida; fichas antigas que a usavam como principal são migradas para Sangue, preservando os demais elementos válidos. Perícias indicam atributo-base e dados, com rolagem manual combinada (perícia + atributo). As informações não são transmitidas aos jogadores.
- **Inventário dos NPCs:** o mestre acessa o mesmo catálogo de equipamentos dos personagens diretamente na ficha do NPC, com categoria, descrição, carga e PC de referência. Há criadores recolhíveis de armas e munições, preparação de flechas e cards de inventário também recolhíveis. São reutilizadas as regras de desgaste de Armadura, Vestir/Guardar, conflitos de proteções, modificações, usos e disparos manuais, além da recarga de foguetes consumindo uma unidade da reserva. O NPC não possui saldo de PC: adicionar equipamentos não desconta dinheiro fictício. Itens antigos digitados à mão são preservados na migração.
- **Persistência local:** NPCs e monstros ficam na chave separada `ficha-op2-comunidade/v1/mestre`, incluída no backup geral do mestre. A chave anterior dos personagens não foi modificada.
- **Prévia de desenvolvimento:** o botão “Prévia Mestre” aparece somente em `localhost`/`127.0.0.1`, para testes locais. Em GitHub Pages e outros hosts públicos, a prévia é ocultada e bloqueada. Dentro do Owlbear, o Painel do Mestre exige o papel `GM` retornado pelo SDK; abrir o site diretamente no navegador não herda a sessão nem o papel da conta Owlbear.

**Retratos:** ficam somente no navegador do mestre e constam no backup JSON do mestre. Fotos são compactadas para reduzir o espaço usado. A importação aceita backups de até 8 MB. Os retratos de NPCs/monstros não são publicados como metadados dos tokens.

**Importante:** a integração com múltiplas contas Owlbear ainda precisa de teste em sala real antes da publicação. O pacote inclui testes automatizados para os modelos, o fluxo local e o envio criptografado entre dois participantes simulados. Consulte `LEIA_RASCUNHO_v0.1.16.txt`. Mantenha backup JSON e não publique este rascunho sem validar.

---

## Histórico — v0.1.15

**Atualizações principais da v0.1.15:**

- **Armas:** criador personalizado com modificações selecionadas antes da compra, cálculo de dano, ataque, custo e carga. Cards recolhidos com dano e Pontaria/Luta visíveis.
- **Proteções:** botão Vestir/Guardar ou Empunhar/Guardar, com trocas automáticas entre itens incompatíveis. Só itens em uso concedem efeitos. Armaduras têm Pontos de Armadura que se gastam; ao zerar, a proteção se perde mediante confirmação. Modificações podem ser compradas antes e depois da proteção.
- **Consumíveis e itens comuns:** cards recolhidos por padrão, controles manuais e notas completas ao expandir.
- **Munições:** criador visual unificado com resumo de disparos, carga, custo e efeito. Preparar flechas Venenosas/Flamejantes fica em seção expansível. **Os cards de munições e reservas existentes no inventário permanecem preservados.**
- **Balas Curtas:** 0 PC por pacote de 10; usam o dano normal da arma.
- **Balas Longas:** 1 PC por pacote de 10; concedem +2 de dano fixo com arma de calibre compatível. Não existe mais a nomenclatura *Balas Grossas*.
- **Cartuchos:** dobro do dano a menos de 4,5 m; normal de 4,5 m a menos de 9 m; metade a partir de 9 m (arredondamento para baixo, antes da RD). Como valor inicial de mesa, pacote de 5 por 1 PC.
- **Foguetes:** lançadores são armas de Fogo Táticas de duas mãos; **10 PC**. Cada foguete custa **3 PC** e é uma munição individual. O lançador precisa ser recarregado após cada disparo: o botão de recarga consome um foguete do inventário, e o botão de disparo marca a arma como descarregada. O alvo principal recebe o dano do ataque; outros seres na explosão fazem Acrobacia e, se passarem, recebem metade do dano; se falharem, dano completo. Inclui aliados na área.
- **Valores de foguete ainda propostos para revisão da mesa:** dano `RA+4d12`, raio de 3 m e Acrobacia DT 10. Estão implementados como valores iniciais; não foram apresentados como decisões definitivamente aprovadas pelo jogador.
- **Flechas universais:** 10 unidades por 1 PC, sem tamanhos obrigatórios, compatíveis com todos os arcos. Podem ser Comuns ou Explosivas (+2 PC por pacote); somente flechas comuns podem ser preparadas com Veneno ou Óleo. **Flechas Explosivas não aceitam qualquer modificação adicional.**

**Backup essencial:** exporte um JSON de todas as fichas antes de atualizar. A chave local permanece `ficha-op2-comunidade/v1` e as reservas antigas são migradas sem apagar saldo de disparos, observações e dados já registrados.

---

## Histórico de funcionalidades da v0.1.14

Extensão comunitária e **não oficial** de fichas de Ordem Paranormal II para Owlbear Rodeo. O catálogo geral e algumas habilidades se baseiam em *Homebrews de Ordem II — Vulcan*, v6, 09/11/2026; outras regras foram definidas especificamente para a mesa. Este projeto não representa publicação oficial de Ordem Paranormal.

## Novidades — v0.1.14

- **Famílias de armas:** Brancas, de Disparo e de Fogo, separadas da classificação Improvisada/Simples/Tática. Armas Brancas também distinguem Corte, Perfuração e Impacto.
- **Novos custos de armas (1 mão / 2 mãos):** Improvisadas 0/0 PC; Simples 2/4 PC; Táticas 5/7 PC. O custo não aumenta automaticamente quando a arma é de fogo. Dano e bônus usam a tabela da mesa.
- **Modificações de armas:** Afiada I/II (1 PC cada, Corte e Perfuração), Maciça (2 PC, Corte e Impacto), Letalidade (2 PC, Perfuração e Impacto), Mira Laser (2 PC, Armas de Fogo Simples e Táticas), Calibre Grosso (3 PC, Armas de Fogo) e Precisão I/II (1 PC cada, Armas de Disparo). A ficha impede combinações incompatíveis. Armas improvisadas não recebem modificações.
- **Críticos:** por padrão RA+RB+base; Calibre Grosso acrescenta RB ao dano comum e mais uma RB ao crítico. Mira Laser também considera crítico quando os dois resultados diferem por exatamente 1 e ambos são ao menos 6; no crítico com Calibre Grosso o dado repetido é sempre o menor.
- **Munições (histórico):** a v0.1.14 introduziu reservas manuais, explosivas e preparação de flechas; **a classificação e os tamanhos de pacotes foram atualizados na v0.1.15**, conforme as regras acima.
- **Potes:** Pote de Óleo (1 PC, 0,5 carga, 4 aplicações) e Pote de Veneno (2 PC, 0,5 carga, 4 aplicações). Preparar flechas consome 1 flecha comum e 1 aplicação do pote. Efeitos e durações são descritos, sem rolagem automática de dano. Envenenar armas de Corte ou Perfuração fica para atualização futura, quando a mecânica de aplicação for definida.
- **Esotéricos:** catalisadores Ampliador e Prolongador (1 PC), Perturbador e Potencializador (2 PC), todos com 0,5 carga e uso único, e Componentes Ritualísticos (1 PC, 1 carga, 20 unidades, 5 por ritual). O elemento (Sangue, Morte, Conhecimento ou Energia) é escolhido ao adquirir. Os efeitos em rituais são descritos, sem automação.
- **Proteções:** adicionadas Jaqueta Reforçada (1 PC, 0,5 carga, 1 Ponto de Armadura), Colete Tático (4 PC, 2 cargas, 3 Pontos de Armadura), Escudo Balístico (4 PC, 3 cargas), Máscara de Gás (2 PC, 0,5 carga) e Traje Hazmat (4 PC, 2 cargas). Mantidos Capacete, Colete à Prova de Balas e Escudo Policial. Os efeitos constam do catálogo, incluindo imunidade química conforme funcionamento adequado.
- **Escudo Balístico:** perdendo o teste oposto com resultado >7, reduz a RB e outros 3 de dano à distância; contra golpes corpo a corpo reduz 2 de dano. Sem bônus passivo de Armadura.
- **Modificações de proteção:** Reforçada (+1 Ponto de Armadura e +0,5 carga; 2 PC), Leve (−0,5 carga, mínimo 0,5; 1 PC), Isolante (RD 3 para Fogo, Frio ou Elétrico, +0,5 carga; 2 PC), Empunhadura Estabilizada (escudo defende com >6; 2 PC) e Amortecedora (RD 2 Impacto, +0,5 carga; 2 PC). **Leve e Reforçada não combinam.**
- **Vocações/perícias:** requisitos de perícia d6 atualizados para Assombrado, Diligente, Explorador, Herborista, Vigia, Fotógrafo, Adestrador, Farmacêutico, Sobrevivente, Herdeiro e Ferreiro. Selecionar uma vocação treina a perícia necessária usando um ponto disponível, se for preciso; Diligente permite escolher sua perícia. Textos de habilidades de perfil, vocações e talentos revisados à luz do PDF, preservando adaptações aprovadas da mesa.
- **Possuído e Traumatizado:** vocações de debuff forte e buff grande. Possuído (Ocultismo) tem uma barra de Domínio de 5 espaços, 7 na versão evoluída. Traumatizado (Disciplina) escolhe um trauma permanente e perde 4 PD máximos automaticamente. O aumento de passo nos testes é indicado na ficha, sem alterar as rolagens.
- **Progressão:** pontos iniciais de perícia 4 + faces do dado de Mente na base Vulcan, +6 nos níveis 3, 6 e 9; PV/PD usam 3 pontos de progressão por nível (inclui nível 1) e mostram 15 quadradinhos por linha.
- **Relações:** campo antigo removido de Anotações; textos anteriores migram para uma entrada do verso denominada “Relações anteriores” sem descartar as entradas já criadas.

## Ajustes no Painel do Mestre (rascunho v0.1.16)

- **Jogadores na sala:** cada card agora apresenta miniatura do retrato, PV atual/máximo e PD atual/máximo com indicadores visuais, sem abrir a ficha. A consulta detalhada continua somente leitura. O jogador deve autorizar o compartilhamento na sala. A miniatura (não a foto original) é compactada e transmitida cifrada; URLs externas que bloqueiam o processamento podem mostrar apenas a inicial.
- **NPCs:** passam a ter atributos Físico, Mente e Emoção, usados nas rolagens de perícias (`dado da perícia + dado do atributo`) e identificados em cada perícia. NPCs de backups anteriores recebem d6 nos três atributos, preservando todo o inventário.
- **Monstros de Medo:** fundo escuro como os demais elementos; o azul quase branco aparece nos títulos, molduras e detalhes, sem tela clara forçada.
- A sincronização entre usuários ainda precisa de validação em uma sala real do Owlbear com dois participantes; testes simulados não equivalem a esse teste.

## O que continua manual

Rolagens de dano, duração das condições e aplicação de RD permanecem sob controle da mesa. Vestir/guardar proteções é feito manualmente pelo botão próprio (incompatibilidades automáticas). O gasto de Pontos de Armadura é registrado manualmente no card: 1 ponto absorve até 10 de dano e, ao zerar, o item é perdido (com confirmação). Os atributos de ataque/dano e modificações adquiridas são mostrados nas notas do item. Munições e aplicações de potes não são consumidas por rolagens de dados. O botão **Recarregar** do lança-foguetes consome intencionalmente uma unidade da reserva de foguetes e exige uma ação de combate na mesa.

## Compatibilidade e backup

O armazenamento local mantém a chave `ficha-op2-comunidade/v1`. Fichas e itens antigos continuam com custos e anotações já gravados; as novas regras afetam compras futuras, sem cobrança retroativa. Modificações e munições novas são incluídas nos backups JSON.

**Antes de atualizar, exporte um backup JSON das fichas!** O conteúdo salvo em `localhost` e em `github.io` não é compartilhado automaticamente entre os dois domínios.

## Testes e desenvolvimento

Requer Node.js 18+ (GitHub Actions usa Node 22):

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

Desenvolvimento local: <http://localhost:5173/> e manifesto <http://localhost:5173/manifest.json>.

## Publicação

O workflow `.github/workflows/deploy-pages.yml` faz testes, build e deploy a cada push para `main`, desde que o repositório esteja com **Settings → Pages → Source: GitHub Actions**. Veja `PUBLICAR_NO_GITHUB.md` para os passos do Windows.

Manifesto público do projeto: <https://cerolazkto.github.io/Fichas-OP-II/manifest.json> (a versão nova só estará disponível depois de publicar no GitHub).

### Auditoria de equipamentos — rascunho 0.1.16 (28/11)

Mochila passa a liberar +4 espaços quando vestida (ou +8 após aprimoramento de +1 PC), sem ocupar carga e sem acumular bônus de mochilas simultâneas. Disponível no inventário dos personagens e NPCs, com preservação de dados antigos. A lista dos 73 equipamentos do PDF, diferenciando funções automáticas, controles parciais e efeitos situacionais ainda manuais, encontra-se em `AUDITORIA_EFEITOS_EQUIPAMENTOS_v0.1.16.md`.

**Importante:** remova qualquer bônus de espaço que tenha sido inserido manualmente para representar a mochila, evitando contagem duplicada.


### Prévia v0.1.16 — edição contextual e tamanho da janela

- **Editar ficha:** os dados de treinamento das perícias podem ser alterados diretamente na ficha; lápis ao lado de PV/PD, atributos, poderes e equipamentos abrem editores contextuais por cima da ficha. O menu inferior com abas mecânicas foi removido; o espaço inferior durante a edição fica reservado a história, condições, anotações e marcos por nível.
- **Notas de regras:** aproxime o cursor ou foque pelo teclado os indicadores `?` ou os dados dos atributos para consultar breves explicações sem interferir nos botões de rolagem.
- **Janela:** seletor Compacta/Média/Ampla altera a escala da interface e, quando a extensão está dentro do Owlbear, solicita ao SDK redimensionamento do popover. Fora do Owlbear, a escala muda, mas o navegador controla o tamanho externo da janela.
- A configuração de tamanho é local ao dispositivo; os dados da ficha continuam na chave de armazenamento anterior.
- Mantidas todas as melhorias da v0.1.16 relativas a NPCs, monstros, mestre, elementos e Mochila.
- Status: **rascunho para testes**, não realizar push antes da aprovação.


### Prévia v0.1.16 — Refinamento visual
Ajuda das perícias apenas no dado; indicação de regra fora das fitas; Diário sempre aberto; cards de equipamento em colunas independentes (sem cards vizinhos esticados); escolha assistida de Perfil e Vocação/Ocupação em modal com descrição, habilidades e aprimoramentos. Mantém todos os dados, regras e a integração do mestre dos rascunhos anteriores.

### Notas de regras — atributos e perícias (revisão 0.1.16)

Os indicadores de ajuda `?` nos cabeçalhos ATRIBUTOS e PERÍCIAS agora concentram as regras de criação e progressão da mesa. Os textos explicativos duplicados foram removidos dos painéis de edição Vulcan. Nenhum cálculo ou regra foi alterado.

## Correção preventiva do GitHub Pages (v0.1.16)
O build verifica automaticamente os módulos locais importados, impedindo deploy com arquivos JS ausentes.
