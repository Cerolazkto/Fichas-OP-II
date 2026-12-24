/** Ordem Paranormal RPG II — Playtest Gamma v1.0 (24/12/2026): criação de personagem no modo rápido.
 * Regras oficiais. Onde conflitam com os homebrews da mesa, estas prevalecem.
 * Ainda não publicados no playtest: modo avançado, poderes gerais, especializações, tabela de itens e NEX.
 */
const steps=[4,6,8,10,12,20];
export const OFFICIAL_SOURCE='Playtest Gamma v1.0';

/** Naturezas (p. 107): PV e PD ganhos por nível, incluindo o primeiro. */
export const NATURES=Object.freeze({
 fisica:{id:'fisica',name:'Física',pv:4,pd:2},
 emocional:{id:'emocional',name:'Emocional',pv:2,pd:4},
 equilibrada:{id:'equilibrada',name:'Equilibrada',pv:3,pd:3}
});

export const OFFICIAL_PROFILES=Object.freeze([
 {id:'executor',name:'Executor',ability:'Ímpeto',sourcePage:91,upgrade:'',description:'Você possui uma barra de ímpeto com três espaços. Sempre que falha em um teste, você preenche um espaço na barra. Como uma ação livre, você pode gastar espaços da barra de ímpeto para receber benefícios.\n• 1 espaço: você recebe +d4 em um teste.\n• 3 espaços: você aumenta um atributo em um passo até o fim da cena.\nNo fim da cena, sua barra de ímpeto esvazia. Testes banais ou irrelevantes para a história não enchem a barra.'},
 {id:'analista',name:'Analista',ability:'Análise',sourcePage:92,upgrade:'',description:'Você pode gastar uma ação para receber 2 marcadores de análise. Quando faz um teste, após rolar os dados, pode gastar quantos marcadores quiser. Para cada marcador gasto, pode mudar o resultado de um dado em +1 ou −1 (até o máximo daquele dado).\nVocê pode acumular no máximo 4 marcadores de análise e, no fim da cena, perde quaisquer marcadores não usados.'},
 {id:'vigilante',name:'Vigilante',ability:'Prontidão',sourcePage:93,upgrade:'',description:'Uma vez por rodada, quando você ou outro ser em alcance curto faz um teste, você pode gastar 2 PD para rolar novamente, ou para fazer o outro ser rolar novamente, um dos dados do teste cujo resultado não tenha sido 1.'}
]);

const voc=(id,name,ability,description,sourcePage)=>({id,name,ability,description,sourcePage,skill:'',specialty:'',upgrade:'',official:true,wip:false});
export const OFFICIAL_VOCATIONS=Object.freeze([
 voc('cativante','Cativante','Personalidade Magnética','Você recebe +1 ponto de relação por patamar (+1 no iniciante, +2 no veterano, +3 no elite e +4 no lenda). Além disso, pode começar o jogo com +1 ponto de relação gasto.',94),
 voc('curandeiro','Curandeiro','Cuidado e Atenção','Sempre que você usa um efeito que cura pontos de vida ou pontos de determinação, seu efeito cura +2 PV ou +2 PD. Este bônus aumenta em +1 por patamar (+3 no veterano, +4 no elite e +5 no lenda).',94),
 voc('focado','Focado','Foco','Escolha um atributo (Físico, Mente ou Emoção). Quando faz um teste do atributo escolhido, você pode gastar 2 PD para receber +d4 no teste. O custo e o bônus aumentam em um passo por patamar (3 PD e +d6 no veterano, 4 PD e +d8 no elite, 5 PD e +d10 no lenda).',94),
 voc('marcial','Marcial','Espírito Guerreiro','Quando faz um teste de ataque, você pode gastar 2 PD para receber +d6 no teste. O custo e o bônus aumentam em um passo por patamar (3 PD e +d8 no veterano, 4 PD e +d10 no elite, 5 PD e +d12 no lenda). Além disso, você recebe proficiência com armas históricas ou táticas, à sua escolha.',94),
 voc('mentor','Mentor','Mentoria','Quando ajuda outro personagem, você pode fazer um teste da perícia que usou para ajudar contra DT 7. Se passar, o personagem ajudado pode substituir um dos dados rolados por ele pela sua rolagem alta. A partir do patamar veterano, sempre que ajuda um personagem e ele passa em um teste relevante, você recupera 1 PD (2 PD no elite e 3 PD no lenda).',95),
 voc('observador','Observador','Atenção Minuciosa','Sempre que você faz a ação investigar, pode escolher duas perícias da lista do ponto de interesse. Além disso, se escolher a opção examinar, você recebe +d4 no teste. Esse bônus aumenta em um passo por patamar (+d6 no veterano, +d8 no elite e +d10 no lenda).',95),
 voc('perito','Perito','Especialidade','Escolha uma perícia. Ela aumenta para d8 (exceção ao limite de passos de perícia por patamar). No patamar veterano, aumenta para d10 e, no elite, para d12. No patamar lenda, você recebe um bônus de +1 nessa perícia, que não conta para o limite de bônus numérico.',95),
 voc('resoluto','Resoluto','Resolução','Você recebe +3 pontos de determinação por patamar (+3 PD no iniciante, +6 no veterano, +9 no elite e +12 no lenda).',95),
 voc('robusto','Robusto','Robustez','Você recebe +3 pontos de vida por patamar (+3 PV no iniciante, +6 no veterano, +9 no elite e +12 no lenda).',95),
 voc('talentoso','Talentoso','Talento','Você recebe um poder geral à sua escolha. No patamar elite, você recebe um segundo poder geral à sua escolha. (Os poderes gerais ainda não saíram no playtest.)',95)
]);

const APT={artes:'Artes',atualidades:'Atualidades',burocracia:'Burocracia',exatas:'Exatas',humanas:'Humanas',tatica:'Tática'};
export const APTITUDE_FIELDS=Object.freeze(Object.values(APT));
/** `skills` usa os ids fixos da ficha; `aptitudes` são os campos de Aptidão, cada um uma perícia própria. */
const occ=(id,name,[fisico,mente,emocao],nature,aptitudes,skills,description,sourcePage)=>({id,name,attributes:{fisico,mente,emocao},nature,aptitudes:aptitudes.map(a=>APT[a]),skills,description,sourcePage});
export const OFFICIAL_OCCUPATIONS=Object.freeze([
 occ('artista','Artista',[6,6,10],'equilibrada',['artes'],['persuasao','enganacao','intuicao','ocultismo','percepcao'],'Músico, ator, escritor, pintor, influencer, comediante ou alguém que traduz o que sente em arte.',97),
 occ('atleta','Atleta',[8,6,8],'fisica',[],['acrobacia','atletismo','disciplina','luta','percepcao','vigor'],'Jogador de futebol, nadador, ginasta, maratonista, skatista, dançarino ou outro esportista.',97),
 occ('cientista','Cientista',[6,10,6],'emocional',['exatas','humanas','burocracia'],['disciplina','pesquisar','intimidacao','intuicao','medicina'],'Professor universitário ou pesquisador, vive entre livros, laboratórios e congressos.',97),
 occ('criminoso','Criminoso',[8,8,6],'equilibrada',[],['atletismo','crime','enganacao','furtividade','intimidacao','maquinas','tecnologia'],'Furta, invade e escapa sem deixar vestígios.',97),
 occ('desgarrado','Desgarrado',[8,6,8],'equilibrada',[],['atletismo','disciplina','pesquisar','percepcao','sobrevivencia','vigor'],'Andarilho, indigente, ermitão ou explorador que vive às margens da sociedade.',98),
 occ('espiritualista','Espiritualista',[6,6,10],'emocional',[],['persuasao','disciplina','enganacao','intuicao','medicina','ocultismo'],'Tem uma ligação especial com o invisível, por uma religião ou por uma espiritualidade própria.',98),
 occ('estudante','Estudante',[6,8,8],'equilibrada',['atualidades'],['acrobacia','persuasao','disciplina','pesquisar','intuicao','vigor'],'Está na escola ou na faculdade, com um potencial ainda inexplorado.',98),
 occ('lutador','Lutador',[10,6,6],'equilibrada',[],['atletismo','disciplina','intimidacao','luta','percepcao','vigor'],'Artista marcial, guarda-costas, dublê ou alguém que aprendeu a bater nas ruas.',98),
 occ('medico','Médico',[6,10,6],'equilibrada',['burocracia','exatas'],['persuasao','disciplina','pesquisar','intuicao','medicina','tecnologia'],'Médico ou outro profissional de saúde, como enfermeiro, farmacêutico, psicólogo ou dentista.',99),
 occ('militar','Militar',[8,8,6],'fisica',['tatica'],['atletismo','intimidacao','maquinas','percepcao','pontaria','vigor'],'Policial, soldado, mercenário, revolucionário ou vigilante com treino em armamentos.',99),
 occ('operario','Operário',[10,6,6],'fisica',[],['atletismo','pesquisar','intimidacao','luta','maquinas','vigor'],'Trabalha com esforço físico na indústria, na oficina, na construção civil ou na lavoura.',99),
 occ('escritorio','Profissional de Escritório',[6,8,8],'emocional',['atualidades','burocracia'],['persuasao','disciplina','pesquisar','maquinas','tecnologia'],'Advogado, programador, engenheiro, designer, arquiteto ou outro trabalho diante do computador.',99)
]);

export const PATAMARES=Object.freeze([
 {name:'Iniciante',attribute:10,skill:6,bonus:0},{name:'Veterano',attribute:10,skill:8,bonus:1},
 {name:'Elite',attribute:12,skill:10,bonus:2},{name:'Lenda',attribute:12,skill:12,bonus:3}
]);
export function patamarIndex(level){const n=Number(level)||1;return n>=9?3:n>=6?2:n>=3?1:0;}
export const OFFICIAL_LEVEL_MILESTONES=Object.freeze({1:'Habilidade de perfil e de vocação',2:'Poder geral',3:'Patamar Veterano · Treinamento em perícia',4:'Habilidade de especialização',5:'Poder geral',6:'Patamar Elite · Treinamento em perícia',7:'Habilidade de especialização',8:'Poder geral',9:'Patamar Lenda · Treinamento em perícia',10:'Habilidade de especialização'});

export const getOfficialVocation=id=>OFFICIAL_VOCATIONS.find(v=>v.id===id);
export const getOfficialOccupation=id=>OFFICIAL_OCCUPATIONS.find(o=>o.id===id);
export const isOfficial=c=>c?.ruleset==='oficial';
export function officialNature(c){return NATURES[getOfficialOccupation(c?.career)?.nature]||NATURES[c?.nature]||NATURES.equilibrada;}

/** Mente d8, d10 e d12 dão 1, 2 e 3 aumentos extras a cada treinamento, com ganho retroativo (p. 101). */
export function officialSkillBudget(mente,level){return (6+Math.max(0,steps.indexOf(Number(mente))-1))*(1+patamarIndex(level));}

/** Dado usado nos testes: o treinado, ou o da vocação Perito quando for maior. */
export function skillDie(c,skill){
 const die=Number(skill?.die)||4;
 if(!isOfficial(c)||c.occupation!=='perito'||!skill?.id||skill.id!==c.vocationSkillChoice)return die;
 return Math.max(die,[8,10,12,12][patamarIndex(c.level)]);
}
export function officialVocationBonus(c){
 const n=(patamarIndex(c?.level)+1)*3;
 return {pv:c?.occupation==='robusto'?n:0,pd:c?.occupation==='resoluto'?n:0};
}
/** Resumo do efeito da vocação no patamar atual. */
export function officialVocationStatus(c){
 const i=patamarIndex(c?.level);
 switch(c?.occupation){
  case 'cativante':return `+${i+1} ponto(s) de relação`;
  case 'curandeiro':return `Curas: +${i+2} PV ou +${i+2} PD`;
  case 'focado':return `Gaste ${i+2} PD: +d${[4,6,8,10][i]}`;
  case 'marcial':return `Gaste ${i+2} PD: +d${[6,8,10,12][i]} no ataque`;
  case 'mentor':return i?`Recupera ${i} PD quando sua ajuda dá certo`:'Teste a perícia da ajuda contra DT 7';
  case 'observador':return `Examinar: +d${[4,6,8,10][i]}`;
  case 'perito':return `Perícia escolhida em d${[8,10,12,12][i]}${i===3?' e +1 no teste':''}`;
  case 'resoluto':return `+${(i+1)*3} PD (já somados)`;
  case 'robusto':return `+${(i+1)*3} PV (já somados)`;
  case 'talentoso':return `${i>=2?2:1} poder(es) geral(is)`;
  default:return '';
 }
}
/** Escolhas de poder por nível: gerais (2, 5, 8), de especialização (4, 7, 10) e as da vocação Talentoso. */
export function officialPowerSlots(c){
 return [2,4,5,7,8,10].filter(n=>Number(c?.level)>=n).length+(c?.occupation==='talentoso'?(patamarIndex(c.level)>=2?2:1):0);
}

// Relações (p. 108–109).
export const RELATION_LEVELS=Object.freeze([
 {name:'Neutra',benefits:''},
 {name:'Afinidade',benefits:'+d6 em um teste diretamente relacionado, ou +d6 ao ajudar a pessoa.'},
 {name:'Vínculo',benefits:'+d8 em um teste relacionado, +d8 ao ajudar, ou uma ação para a pessoa recuperar 2d4 PD.'},
 {name:'Devoção',benefits:'+d12 em um teste relacionado, +d12 ao ajudar, uma ação para a pessoa recuperar 2d8 PD, ou uma ação extra se ela estiver em perigo.'}
]);
export const relationRating=r=>Math.min(3,Math.max(0,Number(r?.rating)||0));
export function relationPoints(c){
 const total=(Number(c?.attributes?.emocao)||6)/2+(c?.occupation==='cativante'?patamarIndex(c.level)+1:0);
 return {total,spent:(c?.relationEntries||[]).reduce((sum,r)=>sum+relationRating(r),0)};
}

// Riqueza e espaços de compra (p. 82–83). Na linha Magnata o PDF imprime “–2” no preço VI; lido como 2.
export const PRICE_NAMES=Object.freeze(['I','II','III','IV','V','VI']);
export const WEALTH_CATEGORIES=Object.freeze([
 {name:'Pé-rapado',slots:[2,0,0,0,0,0]},{name:'Humilde',slots:[4,2,0,0,0,0]},{name:'Classe média',slots:[6,3,1,0,0,0]},
 {name:'Confortável',slots:[8,3,2,1,0,0]},{name:'Abastado',slots:[10,3,3,2,1,0]},{name:'Rico',slots:[Infinity,3,3,3,2,1]},{name:'Magnata',slots:[Infinity,3,3,3,3,2]}
]);
export function normalizePurchase(source){
 const n=Math.trunc(Number(source?.category));
 return {category:n>=1&&n<=7?n:2,used:PRICE_NAMES.map((_,i)=>Math.min(999,Math.max(0,Math.trunc(Number(source?.used?.[i])||0))))};
}
export function purchaseSlots(c){
 const p=normalizePurchase(c?.purchase);
 return WEALTH_CATEGORIES[p.category-1].slots.map((total,i)=>({price:PRICE_NAMES[i],total,used:p.used[i],left:total-p.used[i]}));
}
/** O playtest não traz a tabela de itens: o preço (1 = I … 6 = VI, 0 = nulo) é sugerido pelo custo em PC do catálogo da mesa. */
export function suggestedPrice(cost){const n=Number(cost)||0;return n<=0?0:n<=1?1:n<=3?2:n<=6?3:4;}
/** Gasta o menor espaço livre que cubra o preço. Devolve o espaço usado, 0 para preço nulo ou -1 se não houver. */
export function spendPurchaseSlot(c,price){
 if(!price)return 0;
 const slot=purchaseSlots(c).findIndex((s,i)=>i>=price-1&&s.left>0);
 if(slot<0)return -1;
 c.purchase=normalizePurchase(c.purchase);c.purchase.used[slot]+=1;
 return slot+1;
}
/** Itens vestidos dão benefício no máximo dois por vez; escudos são empunhados e não contam (p. 84). */
export function wornItems(gear){return (gear||[]).filter(g=>g.equipped===true&&g.protectionSlot!=='escudo').length;}

const isAptitude=s=>s.id==='aptidao'||s.isAptitude===true;
/** Perícias e atributos que a ocupação define; `null` representa a ficha em branco. */
function preset(occupation){
 return {attributes:occupation?.attributes||{fisico:6,mente:6,emocao:6},skills:new Set(occupation?.skills||[]),aptitudes:occupation?.aptitudes||[]};
}
/** Há escolhas do jogador (além da ocupação anterior) que a troca de ocupação apagaria? */
export function occupationWouldOverwrite(c){
 const p=preset(getOfficialOccupation(c.career));
 if(['fisico','mente','emocao'].some(k=>c.attributes[k]!==p.attributes[k]))return true;
 if(c.skills.some(s=>!isAptitude(s)&&s.die!==(p.skills.has(s.id)?6:4)))return true;
 const trained=c.skills.filter(s=>isAptitude(s)&&s.die>4);
 return trained.length!==p.aptitudes.length||trained.some(s=>s.die!==6||!p.aptitudes.includes(s.specialty));
}
/** Aplica a ocupação do modo rápido: define atributos, perícias, PV e PD. */
export function applyOccupation(c,id,makeAptitude,derive){
 const o=getOfficialOccupation(id);if(!o)return false;
 c.career=id;c.nature=o.nature;Object.assign(c.attributes,o.attributes);
 const trained=new Set(o.skills);
 c.skills=c.skills.filter(s=>!s.isAptitude);
 for(const s of c.skills)s.die=trained.has(s.id)?6:4;
 const first=c.skills.findIndex(s=>s.id==='aptidao');
 c.skills[first].specialty=o.aptitudes[0]||'';c.skills[first].die=o.aptitudes.length?6:4;
 c.skills.splice(first+1,0,...o.aptitudes.slice(1).map(name=>({...makeAptitude(name),die:6})));
 if(!c.skills.some(s=>s.id===c.vocationSkillChoice))c.vocationSkillChoice='';
 const d=derive(c);c.resources.pvCurrent=d.pvMax;c.resources.pdCurrent=d.pdMax;
 return true;
}
