/** Regras de consulta do mestre — Ordem Paranormal RPG II, Playtest Gamma v1.0.
 * Resumos próprios, com a página do livro em cada um. Sem HTML e sem estado.
 */
export const TEST_DIFFICULTIES=Object.freeze([
 {dt:7,name:'Fácil',who:'Pessoas comuns',example:'Escalar com apoios, nadar em piscina, ouvir conversa atrás da porta, acertar um tiro de perto.'},
 {dt:10,name:'Médio (padrão)',who:'Pessoas talentosas',example:'Escalar um portão, nadar num rio, andar no topo de um muro, achar um documento numa mesa bagunçada, acertar um tiro de longe.'},
 {dt:13,name:'Difícil',who:'Talentosas e preparadas',example:'Escalar um prédio, fechadura comum, hackear um computador pessoal, rastrear em grama ou terra.'},
 {dt:16,name:'Muito difícil',who:'Extremamente talentosas e preparadas',example:'Nadar em alto mar, fechadura reforçada, ouvir sussurros atrás da porta, hackear uma rede profissional.'},
 {dt:20,name:'Extraordinária',who:'O ápice da humanidade',example:'Cofre de banco, servidor militar, ver uma gota de sangue numa floresta.'},
 {dt:25,name:'Lendária',who:'O ápice, com a melhor preparação possível',example:'Escalar um vulcão em erupção, ler um pergaminho quase apagado em língua morta.'},
 {dt:30,name:'Sobrenatural',who:'Só com poderes paranormais',example:'Escalar uma parede lisa, nadar cachoeira acima, ouvir um coração batendo atrás da porta.'}
]);

const range=(from,to,name,text)=>({from,to,name,text});
export const LESIONS=Object.freeze([
 range(1,4,'Morte Súbita','Você morre. Hora de criar um personagem novo.'),
 range(5,10,'Morte Lenta','Recupera 1 PV, acorda se estava inconsciente e pode agir na rodada seguinte. No fim dela, morre, e nada impede isso.'),
 range(11,11,'Laceração Profunda','PV máximos −2. Pode acontecer mais de uma vez e acumula.'),
 range(12,12,'Olho Comprometido','−1 em Percepção e Pontaria.'),
 range(13,13,'Mão Comprometida','Só empunha um item. Tarefas de duas mãos sofrem uma redução de passo ou falham, a critério do mestre.'),
 range(14,14,'Perna Comprometida','Duas reduções de passo em testes de movimentar-se e de perseguição a pé.'),
 range(15,15,'Tendão Comprometido','−2 em Acrobacia.'),
 range(16,16,'Músculo Comprometido','−2 em Atletismo.'),
 range(17,17,'Órgão Interno Comprometido','−2 em Vigor.'),
 range(18,18,'Órgão Sensorial Comprometido','−2 em Percepção.'),
 range(19,19,'Cicatriz Assustadora','−2 em Persuasão (Carisma) e +1 em Intimidar.'),
 range(20,99,'Surto de Adrenalina','Sem sequelas. Recupera 1 PV.')
]);
export const TRAUMAS=Object.freeze([
 range(1,5,'Colapso Total','A mente sucumbe. Hora de criar um personagem novo.'),
 range(6,6,'Transtorno de Estresse Pós-Traumático','Todo dano emocional sofrido aumenta em +1.'),
 range(7,7,'Degradação Cognitiva','−1 em Mente.'),
 range(8,8,'Mácula Psíquica','−1 em Emoção.'),
 range(9,9,'Chaga da Alma','PD máximos −2.'),
 range(10,10,'Retração Defensiva','−2 em Persuasão (Carisma) e Intuição.'),
 range(11,13,'Onda de Medo','Recebe um d6 de pavor até o fim da cena.'),
 range(14,15,'Surto Psicótico','Gasta a próxima ação atacando um ser aleatório da cena com o que estiver empunhando, ou com um soco. Sozinho, perde a ação.'),
 range(16,17,'Confusão','Fica confuso.'),
 range(18,19,'Estupor Catatônico','Perde a próxima ação.'),
 range(20,99,'Injeção de Ânimo','Sem sequelas. Recupera 1 PD.')
]);
export const FUMBLES=Object.freeze([
 range(1,1,'Vexame','O jogador descreve a ação de forma vergonhosa. Sem efeito em regras além da falha.'),
 range(2,2,'Contusão','Físico enfraquecido (−1 passo).'),
 range(3,3,'Desatenção','Mente enfraquecida (−1 passo).'),
 range(4,4,'Irritação','Emoção enfraquecida (−1 passo).'),
 range(5,5,'Acidente','Perde d4 PV.'),
 range(6,6,'Frustração','Perde d4 PD.'),
 range(7,7,'Perda','Perde um item que está carregando ou um espaço de compra disponível.'),
 range(8,8,'Nada','Nenhum efeito adicional.')
]);
export const CONFUSION=Object.freeze([
 range(1,1,'Murmura','Fica parado murmurando palavras desconexas.'),
 range(2,2,'Lado errado','Gasta a próxima ação ajudando um inimigo ou, se não houver, atrapalhando um aliado.'),
 range(3,3,'Derruba','Derruba um objeto empunhado, vestido ou carregado, nessa ordem.'),
 range(4,4,'Vagueia','Se movimenta em uma direção aleatória.'),
 range(5,5,'Ataca','Ataca um ser próximo aleatório com o que estiver empunhando, ou com um soco. Sozinho, ataca a si mesmo.'),
 range(6,6,'Volta a si','A condição termina e pode agir normalmente.')
]);
export const lookup=(table,value)=>table.find(row=>value>=row.from&&value<=row.to)||table[value<table[0].from?0:table.length-1];

const cond=(id,name,text,extra={})=>({id,name,text,...extra});
/** `weaken` reduz o atributo em passos nas rolagens feitas pelo painel. */
export const CONDITIONS=Object.freeze([
 cond('agarrado','Agarrado','Não pode usar movimentar-se, −1 passo em ataques e só ataca com armas pequenas. Se solta com uma ação e um teste de manobra oposto.'),
 cond('alquebrado','Alquebrado','Sempre que perde PD, perde +1 PD.'),
 cond('atordoado','Atordoado','Não pode fazer ações.'),
 cond('caido','Caído','−1 passo em ataques corpo a corpo. Ataques corpo a corpo contra ele recebem +1 passo.'),
 cond('cego','Cego','−2 passos em ataques, Acrobacia, Atletismo e Percepção.'),
 cond('confuso','Confuso','No início de cada rodada, role d6 para definir a ação.'),
 cond('debilitado-fisico','Físico debilitado','Físico −2 passos.',{weaken:{fisico:2}}),
 cond('debilitado-mente','Mente debilitada','Mente −2 passos.',{weaken:{mente:2}}),
 cond('debilitado-emocao','Emoção debilitada','Emoção −2 passos.',{weaken:{emocao:2}}),
 cond('distraido','Distraído','Não pode fazer ações e −2 passos em Percepção. Termina com uma ação hostil ou quando a distração some.'),
 cond('doente','Doente','O efeito depende da doença.'),
 cond('dominado','Dominado','As ações são ditadas pela fonte da condição.'),
 cond('enfraquecido-fisico','Físico enfraquecido','Físico −1 passo. De novo no mesmo atributo: vira debilitado.',{weaken:{fisico:1}}),
 cond('enfraquecido-mente','Mente enfraquecida','Mente −1 passo. De novo no mesmo atributo: vira debilitada.',{weaken:{mente:1}}),
 cond('enfraquecido-emocao','Emoção enfraquecida','Emoção −1 passo. De novo no mesmo atributo: vira debilitada.',{weaken:{emocao:1}}),
 cond('envenenado','Envenenado','O efeito depende do veneno.'),
 cond('exausto','Exausto','Físico debilitado e dados de fôlego em 0. De novo: fica inconsciente.',{weaken:{fisico:2}}),
 cond('fatigado','Fatigado','Físico enfraquecido e −2 dados de fôlego. De novo: fica exausto.',{weaken:{fisico:1}}),
 cond('fustigado','Fustigado','Sofre d6 de dano no fim de cada rodada, ou outro dano definido pelo efeito.'),
 cond('inconsciente','Inconsciente','Caído, indefeso e sem ações. Se foi por 0 PV, acorda ao recuperar 1 PV.'),
 cond('indefeso','Indefeso','Ataques contra ele recebem +d10.'),
 cond('influenciado','Influenciado','A disposição melhora em duas categorias com a fonte da condição.'),
 cond('invisivel','Invisível','Outros sofrem −2 passos em ataques e Percepção contra ele.'),
 cond('lento','Lento','−2 passos em Acrobacia, Atletismo e Luta.'),
 cond('moribundo','Moribundo','Não age. No fim de cada rodada faz um teste de lesão, menos na rodada em que ficou moribundo.'),
 cond('ofuscado','Ofuscado','−1 passo em ataques e Percepção.'),
 cond('paralisado','Paralisado','Indefeso e só faz ações puramente mentais.'),
 cond('surdo','Surdo','−2 passos em Percepção.')
]);
export const getCondition=id=>CONDITIONS.find(c=>c.id===id);

/** Ações do algoz (p. 72). `steps` e `extra` valem para uma procura geral; 8 e 9 dependem do alvo. */
export const HUNTER_ACTIONS=Object.freeze([
 {roll:1,name:'Dois números',text:'O mestre fala dois números à sua escolha. Todos descartam os dados de esconderijo com esses valores.',kind:'numbers'},
 {roll:2,name:'Perto demais',text:'O algoz chega muito perto de um personagem. Parado: perde 2d6 PD (ou a Presença Perturbadora da criatura, se for maior). Saindo: perde todos os dados de esconderijo menos um; se só tinha um, é encontrado.',kind:'close'},
 {roll:3,name:'Procura geral (+2 passos)',text:'Procura todos, com dois aumentos de passo.',kind:'all',steps:2,extra:0},
 {roll:4,name:'Procura geral (+1 passo, +1 dado)',text:'Procura todos, com um aumento de passo e um dado adicional.',kind:'all',steps:1,extra:1},
 {roll:5,name:'Procura geral (+2 dados)',text:'Procura todos, com dois dados adicionais.',kind:'all',steps:0,extra:2},
 {roll:6,name:'Procura geral (+1 passo)',text:'Procura todos, com um aumento de passo.',kind:'all',steps:1,extra:0},
 {roll:7,name:'Procura geral (+1 dado)',text:'Procura todos, com um dado adicional.',kind:'all',steps:0,extra:1},
 {roll:8,name:'Caçada a um personagem (forte)',text:'Procura um personagem com três melhorias, divididas entre passos e dados conforme o maior dado de esconderijo dele.',kind:'one',power:3},
 {roll:9,name:'Caçada a um personagem',text:'Procura um personagem com duas melhorias, divididas entre passos e dados conforme o maior dado de esconderijo dele.',kind:'one',power:2},
 {roll:10,name:'Pausa',text:'O algoz para por um momento e não procura nesta rodada.',kind:'none'}
]);

/** Sobrecarga mental (p. 74): dano emocional no fim da 1ª, 2ª, 3ª, 4ª e 5ª rodada em diante. */
export const OVERLOAD=Object.freeze([
 {id:'normal',name:'Normal',example:'escritório, laboratório',damage:['','','','1','1d4']},
 {id:'desagradavel',name:'Desagradável',example:'beco, açougue',damage:['','','1','1d4','1d6']},
 {id:'perturbador',name:'Perturbador',example:'esgoto, necrotério',damage:['','1','1d4','1d6','2d4']},
 // O PDF imprime “10” na 3ª rodada, sem o ícone de dado. Entre d6 e 2d4, foi lido como d10.
 {id:'abominavel',name:'Abominável',example:'massacre, Membrana enfraquecida',damage:['1d4','1d6','1d10','2d4','2d8']}
]);
export const CHASE_DIFFICULTIES=Object.freeze([
 {dt:7,name:'Propício',example:'pista de atletismo'},{dt:10,name:'Comum',example:'rua, shopping, campo aberto'},
 {dt:13,name:'Adverso',example:'rua esburacada, esgoto, mata fechada'},{dt:16,name:'Muito adverso',example:'neblina e entulho, ruínas, montanha'}
]);
export const EXTENDED_LENGTHS=Object.freeze([
 {goal:20,name:'Curta',example:'arrombar uma porta reforçada'},{goal:35,name:'Média',example:'achar arquivos numa rede corporativa'},{goal:50,name:'Longa',example:'decifrar um livro ancestral'}
]);

/** Fases do combate (p. 65–67) com as ações de cada uma. */
export const COMBAT_PHASES=Object.freeze([
 {id:'geral',name:'Fase geral',hint:'Tudo que não for ataque.',actions:[
  ['Atrapalhar','Perícia coerente oposta à Percepção de um alvo em alcance curto. Venceu: −1 passo em todos os testes dele até o fim da rodada.'],
  ['Defender-se','Contra um ataque desta rodada: Acrobacia +d6 oposta ao ataque (Luta também vale, se for corpo a corpo). Venceu: não sofre dano.'],
  ['Erguer-se','Levanta. Como ação livre, sofre −1 passo em todos os testes da rodada.'],
  ['Fintar','Enganação oposta à Intuição, em alcance curto. Venceu: +2 passos no próximo ataque contra o alvo, até o fim da próxima rodada.'],
  ['Mirar','Na próxima rodada, +d6 em ataques à distância contra esse alvo.'],
  ['Movimentar-se','Vai a um lugar ou zona vizinha, e só chega no fim da rodada. Se sofrer ataque corpo a corpo, pode evitar com Acrobacia ou Atletismo oposto.'],
  ['Preparar','Define ação e gatilho. Acontece como reação, antes de o gatilho se resolver.'],
  ['Sacar ou guardar','Um item. Como ação livre, sofre −1 passo em todos os testes da rodada.'],
  ['Habilidade ou item','Usa o que precisar ser ativado.']]},
 {id:'distancia',name:'Ataques à distância',hint:'Pontaria DT 7 (alcance longo: DT 10).',actions:[
  ['Agredir','Pontaria DT 7. Alcance longo +3. Cobertura leve +3. Dano: rolagem alta (RA) + arma.'],
  ['Alvo agarrado','Se um dos dados for 1 ou 2, acerta o outro envolvido na manobra.'],
  ['Simultâneo','Tiros da mesma fase saem juntos: quem cai nesta fase ainda atira.']]},
 {id:'corpo',name:'Ataques corpo a corpo',hint:'Luta DT 7, ou oposto se o alvo também atacar.',actions:[
  ['Agredir','Luta DT 7. Se os dois se atacam, o maior resultado acerta. Empate: ambos acertam. Os dois precisam somar pelo menos 7.'],
  ['Agarrar','Só com soco. O alvo fica agarrado. Mantendo a manobra, pode causar impacto igual à RA.'],
  ['Derrubar','O alvo cai. Por 5 ou mais: impacto igual à rolagem baixa (RB).'],
  ['Desarmar','O alvo solta um item. Por 5 ou mais: você pega ou arremessa.'],
  ['Empurrar','Alguns metros para trás. Por 5 ou mais: também cai.'],
  ['Quebrar','Causa o dano do ataque num item empunhado ou vestido.']]}
]);
export const STEALTH_ACTIONS=Object.freeze([
 ['Ação discreta','Com cuidado: −1 passo em todos os testes da rodada.'],
 ['Ação chamativa','Correr, gritar, atacar: descarta um dado de esconderijo.'],
 ['Esconder-se','Furtividade DT 10, +3 a cada uso do mesmo personagem. Passou: um dado rolado vira dado de esconderijo. Falhou: descarta um.'],
 ['Distrair','Enganação oposta à Intuição do algoz. A cada uso na cena, +3 na DT para todos (13 na 2ª vez, 16 na 3ª). Passou: um dado para você ou um aliado. Falhou: descarta um.'],
 ['Chamar atenção','Passa um dado para um aliado e descarta outro.']
]);
export const CHASE_ACTIONS=Object.freeze([
 ['Avançar','Teste contra a DT do ambiente. Passou: PA igual à RA. Falhou: PA igual à RB.'],
 ['Cortar caminho','Como avançar, com −2 passos. Passou: soma as duas maiores rolagens.'],
 ['Esforço extra','+1 passo ao avançar, mas perde d4 PV por uso na cena (d4, 2d4, 3d4…).'],
 ['Carregar outro','Avança com −1 passo. O carregado fica com o seu total. Se ele estava atrás, você volta até ele antes.'],
 ['Recuperar fôlego','+2 dados de fôlego.'],
 ['Atrapalhar','Perícia oposta a Acrobacia ou Atletismo. Venceu: a meta cai na RB, nesta e nas próximas rodadas. Só funciona uma vez por cena.'],
 ['Sabotar (presa)','Avança com −1 passo e faz Luta oposta a Luta ou Acrobacia. Venceu: −2 passos no teste da vítima.']
]);
export const INVESTIGATION_ACTIONS=Object.freeze([
 ['Investigar','1) Escolhe o ponto e uma perícia: recebe tudo com DT até o valor do dado. 2) Observa (outra perícia, do mesmo jeito) ou examina (teste da mesma perícia). Examinar sem achar nada novo custa 1 PD.'],
 ['Interagir','Ação específica descrita pelo jogador. Se acertar o lugar, recebe a informação sem depender do dado.'],
 ['Recapitular','Resume o que o grupo sabe e testa Intuição DT 10. Passou: pista nova. Só funciona uma vez por cena.'],
 ['Compartilhar','Explica uma pista a um aliado, que testa Inspecionar DT 10. Passou: pista nova. Só funciona uma vez por cena.'],
 ['Habilidade ou item','A critério do mestre.']
]);

const rule=(id,group,title,page,text,table=null,tags='')=>({id,group,title,page,text,table,tags});
const rows=table=>table.map(r=>[r.from===r.to?String(r.from):r.to===99?`${r.from}+`:`${r.from}\u2060–\u2060${r.to}`,r.name,r.text]);
const acts=(title,list)=>({head:[title,'Como funciona'],rows:list});
export const RULE_GROUPS=Object.freeze(['Testes','Combate','Dano e medo','Furtividade','Investigação','Desafios','Perseguição','Perícias','Equipamento','Personagem']);
export const RULES=Object.freeze([
 rule('dt','Testes','Dificuldade de testes (DT)',50,'Na dúvida, use DT 10. Só peça teste quando há chance real de falha.',{head:['DT','Dificuldade','Exemplos'],rows:TEST_DIFFICULTIES.map(d=>[d.dt,`${d.name}. ${d.who}`,d.example])}),
 rule('oposto','Testes','Teste oposto',49,'Maior resultado vence. Empate: vence a maior RA; se forem iguais, cada um rola de novo o maior dado. Os dois lados podem usar atributos e perícias diferentes.'),
 rule('estendido','Testes','Teste estendido',51,'Um teste por ação. Passou: soma a RA. Falhou: anota uma falha. Vence quem chega à meta de pontuação (MP) antes de três falhas. Em grupo, pontos e falhas são somados. No aberto, os jogadores escolhem as perícias e cada uma só pode ser usada uma vez, até para ajudar.',{head:['Duração','MP','Exemplo'],rows:EXTENDED_LENGTHS.map(l=>[l.name,l.goal,l.example])}),
 rule('criticos','Testes','Sucesso crítico e falha crítica',52,'Sucesso crítico: dois ou mais dados iguais, de valor 6 ou mais. Passa em qualquer DT e, em ataques e testes estendidos, soma as duas maiores rolagens. Falha crítica: todos os dados em 1. Falha em qualquer DT e sofre um efeito.',{head:['d8','Efeito','O que acontece'],rows:rows(FUMBLES)}),
 rule('modificadores','Testes','Passos, bônus e dados bônus',52,'Passos: aumenta ou reduz um dado à escolha, de d4 a D12, no máximo 2 aumentos e sem limite de reduções. Bônus numérico: no máximo +2, sem limite de penalidades; não muda RA nem críticos. Dados bônus: no máximo 2 por teste; com quatro dados, descarta um e soma três.'),
 rule('circunstancias','Testes','Circunstâncias favoráveis e desfavoráveis',53,'Cada situação que ajuda dá +1 passo e cada uma que atrapalha dá −1 passo. Mais de duas favoráveis não acumulam.',null,'vantagem desvantagem'),
 rule('ajuda','Testes','Ajudar',53,'Gasta uma ação e usa uma perícia coerente em que tenha pelo menos d6. Com d6 ou d8 dá +1 passo; com d10 ou D12 dá +2 passos.'),
 rule('resistencia','Testes','Testes de resistência',57,'DT = nível de quem gerou o efeito + valor do atributo-chave. Ex.: nível 4 com Emoção d8 = DT 12. Evita: nada acontece. Parcial: efeito menor. Reduz à metade: metade do efeito.'),
 rule('alcance','Testes','Alcance, área e duração',55,'Curto: cerca de 20 m ou a mesma zona. Longo: cerca de 100 m ou qualquer zona da cena. Área pequena: uma zona. Área grande: a cena toda. Sustentado: 1 PV ou 1 PD no início de cada rodada, só um por vez. Ciclo curto: até o próximo interlúdio. Ciclo longo: até o próximo hiato.'),
 rule('acumulo','Testes','Acumular efeitos',56,'Fontes diferentes acumulam; a mesma fonte, não. Reduções de custo e ações extras nunca acumulam. Custo mínimo de 1 ponto, e no máximo uma ação extra por rodada. Efeitos que mudam o teste entram antes da rolagem; rolar de novo, antes de o mestre dizer se passou.'),

 rule('rodada','Combate','Rodada de combate',65,'Três fases, nesta ordem: geral, ataques à distância, ataques corpo a corpo. Cada um tem uma ação por rodada, e quem age numa fase não age nas seguintes. Dentro da fase tudo é simultâneo; entre fases, não: quem morre à distância não chega a atacar corpo a corpo. NPCs declaram por último.',null,'iniciativa turno ordem'),
 rule('acoes-gerais','Combate','Ações da fase geral',66,'',acts('Ação',COMBAT_PHASES[0].actions)),
 rule('ataque','Combate','Testes de ataque e dano',67,'Luta (corpo a corpo) ou Pontaria (à distância) contra DT 7; alcance longo, DT 10. Se dois se atacam corpo a corpo, o teste vira oposto. Dano: RA + modificador da arma. Crítico: soma as duas maiores rolagens.'),
 rule('manobras','Combate','Manobras de combate',67,'Substitui um ataque: teste de ataque oposto a Acrobacia ou Luta do alvo, ou ao ataque dele se ele também atacar.',acts('Manobra',COMBAT_PHASES[2].actions.slice(1))),
 rule('zonas','Combate','Zonas e movimentação',68,'De uma a três zonas. Corpo a corpo e alcance curto só na mesma zona. Trocar de zona usa movimentar-se e só vale no fim da rodada.'),
 rule('cobertura','Combate','Cobertura e ocultação',68,'Cobertura leve: +3 na DT para acertar. Cobertura total: não pode ser atacado. Ocultação leve (penumbra, neblina): −1 passo no ataque. Ocultação total (escuridão): −2 passos. Vantagem tática, como altura: +1 passo.',null,'escuro escuridão fumaça'),
 rule('objetos','Combate','Atacar objetos',69,'Em movimento ou em alcance longo: +3 na DT cada. Enorme e Colossal: acerto automático em alcance curto e DT 7 em longo. Item na mão de alguém: use a manobra quebrar.',{head:['Objeto','DT','RD','PV'],rows:[['Minúsculo (celular, corda, livro)',10,0,2],['Minúsculo resistente (estatueta, revólver)',10,5,5],['Pequeno (cadeira, computador)',10,0,10],['Pequeno resistente (cofre de hotel, espada)',10,5,10],['Médio (porta de madeira, bicicleta)',7,5,20],['Médio resistente (porta de ferro, moto)',7,10,20],['Grande (portão de madeira)',7,5,50],['Grande resistente (portão de ferro, carro)',7,10,50],['Enorme (casebre)','—',5,100],['Enorme resistente (van)','—',10,100],['Colossal (celeiro)','—',5,200],['Colossal resistente (ônibus)','—',10,200]]},'porta quebrar destruir'),

 rule('lesao','Dano e medo','Teste de lesão (0 PV)',58,'Ao chegar a 0 PV, ou perder PV já em 0: Físico + Vigor DT 7, +3 por teste de lesão já feito na cena. Crítico: recupera 1 PV e sai de inconsciente e moribundo. Passou: inconsciente e moribundo. Falhou: rola na tabela, com +1 por patamar acima de iniciante. Falha crítica: morre. No fim da cena, quem sobreviveu com 0 PV recupera 1 PV.',{head:['d20','Lesão','Efeito'],rows:rows(LESIONS)},'morte morrer ferimento moribundo'),
 rule('nao-letal','Dano e medo','Dano não letal',58,'Anote separado. Se chegar a 0 PV com a soma de letal e não letal, recebe +d6 no teste de lesão e rola 2d20 na tabela, ficando com o melhor. Trocar letal por não letal (ou o contrário) custa −2 passos no ataque.',null,'soco desmaiar'),
 rule('trauma','Dano e medo','Teste de trauma (0 PD)',60,'Ao chegar a 0 PD por efeito externo, ou sofrer dano emocional já em 0: Emoção + Disciplina DT 7, +3 por teste de trauma já feito na cena. Falhou: rola na tabela, com +1 por patamar acima de iniciante.',{head:['d20','Trauma','Efeito'],rows:rows(TRAUMAS)},'susto insanidade'),
 rule('pavor','Dano e medo','Dado de pavor',61,'Começa em d6 e é rolado junto de todo teste. Anula os resultados menores que ele na soma; se anular todos, é falha crítica. Receber de novo aumenta um passo. Tirou 1 no pavor: ele acaba. Antes do teste: 1 PD reduz um passo, 5 PD o transformam em dado bônus.',null,'medo'),
 rule('condicoes','Dano e medo','Condições',61,'Terminam no fim da cena, salvo indicação contrária.',{head:['Condição','Efeito'],rows:CONDITIONS.map(c=>[c.name,c.text])}),
 rule('confuso','Dano e medo','Confuso: tabela de ações',62,'Role no início de cada rodada.',{head:['d6','Ação','O que acontece'],rows:rows(CONFUSION)}),
 rule('tipos-dano','Dano e medo','Tipos de dano',60,'Absorção, corte, eletricidade, emocional (reduz PD), fogo, frio, hemorragia, impacto, perfuração, químico e radiação. Todos podem ser mundanos ou paranormais; o paranormal é ligado a um elemento.'),
 rule('opressao','Dano e medo','Elementos: quem oprime quem',13,'Sangue oprime Conhecimento. Conhecimento oprime Energia. Energia oprime Morte. Morte oprime Sangue. Quem oprime tem vantagem sobre o oprimido.',null,'entidades fraqueza'),

 rule('furtividade','Furtividade','Cena de furtividade',70,'No início, cada um descreve o esconderijo e rola Furtividade sem somar: cada dado fica guardado como dado de esconderijo. Crítico: rola um dado extra. Esconderijo repetido: −1 passo para todos nele. Sem dados, é encontrado. Para despistar uma criatura, 2d4 rodadas costumam bastar.'),
 rule('furt-acoes','Furtividade','Ações de furtividade',71,'',acts('Ação',STEALTH_ACTIONS)),
 rule('algoz','Furtividade','Ações do algoz',72,'O algoz rola só o dado de Percepção e não soma. Quem tiver dados de esconderijo com esse valor os descarta.',{head:['d10','Ação','O que acontece'],rows:HUNTER_ACTIONS.map(a=>[a.roll,a.name,a.text])}),

 rule('investigar','Investigação','Ações de investigação',74,'',acts('Ação',INVESTIGATION_ACTIONS)),
 rule('sobrecarga','Investigação','Sobrecarga mental',74,'Dano emocional no fim de cada rodada para quem continuar na cena. Quem sai antes está seguro. Na linha Abominável, o PDF imprime “10” na 3ª rodada; aqui foi lido como d10.',{head:['Ambiente','1ª','2ª','3ª','4ª','5ª+'],rows:OVERLOAD.map(o=>[`${o.name} (${o.example})`,...o.damage.map(d=>d||'—')])}),
 rule('ferramentas','Investigação','Ferramentas da Ordo',86,'Câmera, laser, lanterna UV, leitor infravermelho, medidor EMF e pó revelador: use a descrição do ponto de interesse. Rádio modificado: entregue conjuntos de palavras embaralhados e faça um teste de Tecnologia para tirar os falsos (6 ou menos: nenhum; 7–9: 2; 10–12: 3; 13+: todos). Termômetro: mais quente, mais frio ou igual ao redor. Laboratório: 4 a 6 dados em sequência crescente, começando em d4, até o dado de Exatas, com rerrolagens iguais à metade da Mente.'),

 rule('destrancar','Desafios','Destrancar fechadura',77,'Role a senha em segredo. A cada tentativa, diga se cada número da senha é mais baixo, mais alto ou exato. Tentativas por ação pelo Crime: d4 1, d6 2, d8 3, d10 4, D12 5. Passou do limite da fechadura: ela emperra. Sem gazua: −2 passos em testes de Crime. O painel tem um simulador em Rolagens.',null,'porta senha crime'),
 rule('arrombar','Desafios','Arrombar',77,'Uma ação e 1 PV: Atletismo contra a DT do objeto. Passou: soma a RA até a MP do objeto. Faz barulho e pode danificar o conteúdo.',null,'porta'),
 rule('alcancar','Desafios','Alcançar um lugar difícil',77,'Seguro: duas ações, depois Acrobacia contra a DT; falhou, sofre a RB e recomeça. Arriscado: uma ação, DT +3; falhou, sofre a RA.',null,'pular saltar'),
 rule('equilibrar','Desafios','Equilibrar-se',78,'Uma ação e 2d10, sem somar. Diferença de até 1: equilibrou. Diferença de 2 ou mais: cai, a menos que some dados de equilíbrio a um dos d10. Reserva: d4 em número igual à metade da Acrobacia, para a travessia toda.'),
 rule('escalar','Desafios','Escalar',78,'Um teste de Atletismo por ação até a MP da superfície. Cauteloso: DT normal, soma a RB. Rápido: DT +3, soma a RA. Falhou por 3 ou mais: cai e sofre dano igual aos pontos acumulados. Para descer, comece da MP e subtraia até 0.'),
 rule('hack-tecnico','Desafios','Hack técnico',79,'Sequência de dados em que cada um precisa ser igual ou maior que o anterior. Começa em d4 e pode subir passos a cada rolagem, até a Mente. Rerrolagens pela Tecnologia: d6 1, d8 2, d10 3, D12 4.',{head:['Segurança','Dados','Exemplo'],rows:[['Baixa',4,'computador doméstico'],['Média',5,'rede corporativa pequena'],['Alta',6,'rede corporativa grande'],['Muito alta',7,'inteligência ou alto comando militar']]},'computador celular hackear'),
 rule('hack-social','Desafios','Hack social',79,'Perguntas sobre quem criou a senha. Tentativas pela Intuição: d4 1, d6 2, d8 3, d10 4, D12 5. Errou todas: esse personagem não tenta de novo, mas outro pode.',null,'senha celular'),
 rule('sustentar','Desafios','Sustentar peso',80,'Uma ação e 1 PV: Atletismo contra a DT do objeto. Para continuar, gaste a ação e teste de novo a cada rodada, com −1 passo cumulativo. Falhou ou soltou: quem estiver embaixo pode ser esmagado.'),

 rule('perseguicao','Perseguição','Como funciona',80,'Cada personagem acumula pontos de avanço (PA) e cada rodada tem uma meta, definida pelo mestre. Fôlego: d6 em número igual à metade do Vigor, usados como dados bônus. Escalas de velocidade diferentes: +2 passos para o mais rápido ou −2 para o mais lento.',{head:['DT','Ambiente','Exemplos'],rows:CHASE_DIFFICULTIES.map(d=>[d.dt,d.name,d.example])},'fuga fugir correr'),
 rule('pers-acoes','Perseguição','Ações de perseguição',81,'Usar item ou atacar é possível, mas não soma pontos na rodada.',acts('Ação',CHASE_ACTIONS)),

 rule('socorros','Perícias','Medicina: primeiros socorros',103,'DT 7, +3 por uso no mesmo personagem na cena. Passou: deixa de estar moribundo e recupera 1 PV. Sem maleta de medicamentos: −2 passos. Cuidados prolongados (treinado, DT 10): no interlúdio, +1 PV por nível ao descansar.',null,'curar cura moribundo'),
 rule('social','Perícias','Mentir, intimidar e disfarçar',102,'Mentir: Enganação oposta à Intuição, com −1 ou −2 passos se for implausível. Intimidar: oposto à Disciplina. Disfarce: o resultado é a DT da Percepção de quem olha; quem conhece a pessoa imitada tem +2 passos. Sem estojo de disfarces: −2 passos.',null,'enganação carisma'),
 rule('crime','Perícias','Furtar, ocultar e falsificar',102,'Furto: Crime oposto à Percepção; se a vítima suspeita, use a manobra desarmar. Ocultar: o resultado é a DT da Percepção, e uma revista dá +2 passos. Falsificar: o resultado é a DT de Inspecionar; documento complexo, −2 passos.'),
 rule('esconder','Perícias','Esconder-se fora da cena de furtividade',102,'Uma ação e Furtividade oposta à Percepção. Quem falha não percebe você (ocultação total). Agir de forma chamativa exige refazer o teste com −3 passos.'),
 rule('ocultismo','Perícias','Ocultismo: identificar',103,'Item amaldiçoado: treinado, DT 13, uma ação de interlúdio. Ritual: treinado, DT 10 + 5 por círculo, ao ver alguém lançar.'),
 rule('percepcao','Perícias','Percepção: casos especiais',104,'Ler lábios: treinado, DT 13. Dormindo: −2 passos, e passar acorda. Ser invisível: DT 13 ou a Furtividade do alvo, o que for maior.'),
 rule('sobrevivencia','Perícias','Sobrevivência: animal e acampamento',104,'Acalmar animal: uma ação, DT 13. Montar acampamento: DT 10, ou 13 a 16 em regiões inóspitas; permite descansar. Sem equipamento de viagem: −2 passos.'),
 rule('folego','Perícias','Vigor: manter o fôlego',104,'No fim de cada rodada, Vigor DT 7, +3 por teste anterior. Falhou: precisa parar.',null,'respiração afogar'),
 rule('tecnologia','Perícias','Tecnologia: desabilitar dispositivo',104,'Treinado. Alarme, câmera ou fechadura eletrônica. Sem decodificador eletrônico: −2 passos.'),

 rule('compras','Equipamento','Riqueza e compras',82,'Um espaço compra um item de preço igual ou menor. Comprar e vender gasta uma ação de interlúdio, ou pode acontecer numa cena de ambientação. Vender recupera o espaço.',{head:['Categoria','I','II','III','IV','V','VI'],rows:[['Pé-rapado',2,'—','—','—','—','—'],['Humilde (inicial)',4,2,'—','—','—','—'],['Classe média',6,3,1,'—','—','—'],['Confortável',8,3,2,1,'—','—'],['Abastado',10,3,3,2,1,'—'],['Rico','∞',3,3,3,2,1],['Magnata','∞',3,3,3,3,2]]},'dinheiro loja'),
 rule('carga','Equipamento','Carga e limites',83,'Carrega até o valor do Físico; até o dobro, fica lento. Consumível: meio espaço. Arma de duas mãos: 2. Muito pesado ou uma pessoa: 5. Um item por mão e no máximo dois itens vestidos dando benefício.',null,'peso inventário'),
 rule('armadura','Equipamento','Pontos de armadura',85,'Ao sofrer dano, gaste 1 ponto (só um) como ação livre para reduzir esse dano em 10. Não se recupera neste playtest.',null,'proteção'),
 rule('rajada','Equipamento','Rajada',85,'Gasta 10 munições. Se acertar, role quantos d4 quiser, um por vez: cada 2 ou mais soma no dano, mas qualquer 1 faz o ataque errar.',null,'metralhadora fuzil'),
 rule('armas','Equipamento','Usar arma sem saber',84,'−2 passos no ataque. Todos sabem usar armas simples. Vestuário que não sabe usar: −2 passos em testes de Físico.'),

 rule('relacoes','Personagem','Relações',109,'Cada relação é usada uma vez por missão. O jogador descreve o sentimento e recebe o benefício. O mestre decide quando uma interação importante permite gastar um ponto de relação.',{head:['Relação','Benefício'],rows:[['Afinidade (1)','+d6 num teste relacionado, ou +d6 ao ajudar a pessoa.'],['Vínculo (2)','+d8 num teste relacionado, +d8 ao ajudar, ou uma ação para a pessoa recuperar 2d4 PD.'],['Devoção (3)','+D12 num teste relacionado, +D12 ao ajudar, uma ação para recuperar 2d8 PD, ou uma ação extra se a pessoa estiver em perigo.']]}),
 rule('patamar','Personagem','Patamares e níveis',106,'O grupo sobe um nível no fim de cada missão completada.',{head:['Patamar','Níveis','Máx. atributo','Máx. perícia','Lesão e trauma'],rows:[['Iniciante','1–2','d10','d6','+0'],['Veterano','3–5','d10','d8','+1'],['Elite','6–8','D12','d10','+2'],['Lenda','9–10','D12','D12','+3']]}),
 rule('temporarios','Personagem','PV e PD temporários',107,'Somam aos atuais e podem passar do máximo. São perdidos primeiro, não se recuperam e acabam no fim da missão.'),
 rule('acoes','Personagem','Ação, ação livre e reação',64,'Uma ação por rodada. Ações livres: quantas quiser, uma de cada tipo. Reações: automáticas, e funcionam mesmo atordoado.')
]);
export const plain=text=>String(text??'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const indexed=RULES.map(r=>({rule:r,title:plain(`${r.title} ${r.tags}`),body:plain(`${r.group} ${r.text} ${(r.table?.rows||[]).flat().join(' ')}`)}));
const startsWord=word=>new RegExp(`(?:^|[^a-z0-9])${word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}`);
/** Todas as palavras precisam aparecer; título e apelidos vêm antes do corpo. */
export function searchRules(query='',group=''){
 const words=plain(query).split(/\s+/).filter(Boolean).map(startsWord);
 return indexed.filter(x=>(!group||x.rule.group===group)&&words.every(w=>w.test(x.title)||w.test(x.body)))
  .map((x,i)=>({x,i,score:words.filter(w=>w.test(x.title)).length})).sort((a,b)=>b.score-a.score||a.i-b.i).map(({x})=>x.rule);
}
