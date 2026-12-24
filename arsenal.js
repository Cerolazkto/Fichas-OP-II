/** Arsenal da Van — Ordem Paranormal RPG 2, Playtest Gamma. Itens, habilidades de armas e regras de uso (sem HTML).
 * As regras gerais de equipamento citadas por página estão no Playtest Gamma v1.0, p. 82–87.
 */
export const ARSENAL_SOURCE='Arsenal da Van · Playtest Gamma';
/** Itens vestidos ao mesmo tempo que dão benefício (p. 84). */
export const WORN_LIMIT=2;
export const DAMAGE_REDUCTION_PER_POINT=10;

export const WEAPON_ABILITIES=Object.freeze({
 agil:{name:'Ágil',effect:'Privilegia a agilidade em favor da força bruta. Não tem efeito por si só, mas pode ativar outros efeitos.'},
 alongada:{name:'Alongada',effect:'Aumento de passo no primeiro ataque contra um inimigo que ainda não tiver atacado você em corpo a corpo na cena.'},
 arremessavel:{name:'Arremessável',effect:'Pode ser arremessada com um ataque à distância.'},
 cruel:{name:'Cruel',effect:'Quando faz um sucesso crítico com a arma, você causa +d6 pontos de dano.'},
 disparo:{name:'Disparo',effect:'Cada ataque consome uma munição. O número indica quantas a arma suporta. Quando acaba, é necessário gastar uma ação para recarregar.'},
 fogo:{name:'Fogo',effect:'Uma arma de pólvora. Não tem efeito por si só, mas pode ativar outros efeitos.'},
 funcional:{name:'Funcional',effect:'Aumento de passo em testes de manobras de combate.'},
 pequena:{name:'Pequena',effect:'+d6 em testes para ocultar a arma. Pode ser usada mesmo se você estiver agarrando ou sendo agarrado.'},
 pungente:{name:'Pungente',effect:'Ignora 5 pontos da redução de dano dos alvos.'},
 rajada:{name:'Rajada',effect:'Ao atacar, você pode gastar 10 munições para fazer uma rajada. Se acertar, role quantos d4 quiser: cada 2 ou mais soma ao dano, mas qualquer 1 faz o ataque errar.'},
 recarga_livre:{name:'Recarga livre',effect:'Recarregar esta arma é uma ação livre.'}
});
export const DAMAGE_TYPES=Object.freeze({corte:'Corte',impacto:'Impacto',perfuracao:'Perfuração'});

const SIMPLE='Armas simples',TACTICAL='Armas táticas',HISTORICAL='Armas históricas',AMMO='Munições',WEAR='Vestuário',MEDICINE='Medicamentos',GENERAL='Itens gerais',PARANORMAL='Itens paranormais',ORDO='Ferramentas da Ordo Realitas';
export const ARSENAL_CATEGORIES=Object.freeze([SIMPLE,TACTICAL,HISTORICAL,AMMO,WEAR,MEDICINE,GENERAL,PARANORMAL,ORDO]);
const slug=name=>`gamma_${name.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'_').replace(/^_|_$/g,'')}`;
const item=(category,name,price,load,effect,extra={})=>Object.freeze({id:slug(name),name,category,price,load,effect,...extra});
/** Arma: mãos, bônus somado à rolagem alta (RA), tipo de dano, habilidades e, se dispara, capacidade e munição. */
const weapon=(category,name,price,load,hands,bonus,damageType,abilities,effect,{capacity=0,ammo='',...extra}={})=>
 item(category,name,price,load,effect,{weapon:Object.freeze({hands,ranged:capacity>0,bonus,damageType,abilities,capacity,ammo}),...extra});
const wear=(name,price,load,effect,extra={})=>item(WEAR,name,price,load,effect,{wear:true,...extra});
const armor=(name,against,note='')=>wear(name,3,1,`Peças de traje que fornecem 2 pontos de armadura contra dano ${against}${note}.`,{armor:Object.freeze({points:2,against})});
const medicine=(name,price,effect)=>item(MEDICINE,name,price,.5,`Injeção que gasta a ação para usar. ${effect}`,{uses:1});
const paranormal=(name,effect,extra={})=>item(PARANORMAL,name,3,1,effect,{unique:true,uses:1,...extra});
const ordo=(name,load,effect,extra={})=>item(ORDO,name,2,load,effect,{unique:true,...extra});
const pack=(name,price,type,effect)=>item(AMMO,`${name} (10)`,price,.5,effect,{ammo:Object.freeze({type,uses:10})});

export const ARSENAL_ITEMS=Object.freeze([
 weapon(SIMPLE,'Soco-inglês',1,1,1,1,'impacto',['agil','funcional','pequena'],'Peça maciça e compacta de metal formada por quatro anéis para encaixar os dedos, unidos a uma barra curva que se apoia na palma da mão.'),
 weapon(SIMPLE,'Soqueira com Espinhos',2,1,1,1,'perfuracao',['agil','funcional','pequena'],'Semelhante ao soco-inglês, mas com espinhos.'),
 weapon(SIMPLE,'Soqueira com Lâminas',2,1,1,1,'corte',['agil','funcional','pequena'],'Semelhante ao soco-inglês, mas com lâminas.'),
 weapon(SIMPLE,'Martelo',1,1,1,1,'impacto',['cruel'],'Cabeça de metal maciço presa na ponta de uma haste de madeira. Feito para bater pregos, mas também funciona em inimigos.'),
 weapon(SIMPLE,'Pistola',3,1,1,3,'perfuracao',['disparo','fogo'],'Arma de fogo compacta, facilmente escondida sob a jaqueta, municiada por um carregador na empunhadura.',{capacity:10,ammo:'Balas Curtas'}),
 weapon(SIMPLE,'Revólver',2,1,1,3,'perfuracao',['disparo','fogo'],'A arma de fogo clássica do Velho Oeste, apreciada pela confiabilidade e facilidade de uso. Tem um tambor giratório.',{capacity:6,ammo:'Balas Curtas'}),
 weapon(SIMPLE,'Arco',2,1,2,1,'perfuracao',['disparo','recarga_livre'],'Um arco e flecha comum, próprio para tiro ao alvo.',{capacity:1,ammo:'Flechas'}),
 weapon(SIMPLE,'Besta',2,2,2,2,'perfuracao',['disparo'],'Espécie de arco montado sobre uma coronha com gatilho.',{capacity:1,ammo:'Flechas'}),
 weapon(TACTICAL,'Faca Militar',2,1,1,2,'corte',['arremessavel','pequena'],'Com um gume afiado e o outro serrilhado, essa faca quase indestrutível é essencial para a sobrevivência na selva.'),
 weapon(TACTICAL,'Machado de Bombeiro',2,2,2,4,'corte',['pungente'],'Ferramenta feita para arrombamento, que também pode ser usada em combate. Tem um lado com lâmina e o outro pontiagudo como uma picareta.'),
 weapon(TACTICAL,'Marreta',1,2,2,4,'impacto',[],'Equipamento de demolição. O cabo longo multiplica o poder de impacto da cabeça de ferro fundido.'),
 weapon(TACTICAL,'Taser',2,2,2,null,'',[],'Bastão de borracha com duas pontas metálicas por onde passa uma corrente elétrica. Um ser atingido fica atordoado por 1 rodada (Físico + Vigor DT 13 evita). A bateria dura dois usos.',{uses:2}),
 weapon(TACTICAL,'Submetralhadora',3,1,1,4,'perfuracao',['disparo','fogo','rajada'],'Arma de fogo portátil, de disparo automático e alta cadência de tiros, como a Uzi ou a Tommy Gun.',{capacity:20,ammo:'Balas Curtas'}),
 weapon(TACTICAL,'Espingarda',3,2,2,5,'perfuracao',['disparo','fogo'],'Conhecida como “12”. Se disparar em um alvo em alcance curto, você recebe um aumento de passo no teste de ataque.',{capacity:6,ammo:'Cartuchos'}),
 weapon(HISTORICAL,'Espada',2,1,1,4,'corte',[],'A arma mais clássica da história, hoje um símbolo cerimonial. A maioria é feita de aço, com couro em torno da empunhadura.'),
 weapon(HISTORICAL,'Lança',2,1,1,2,'perfuracao',['alongada'],'Longa haste de madeira com uma ponta de metal, usada na antiguidade para golpear os inimigos antes que eles golpeassem.'),

 pack('Balas curtas',1,'Balas Curtas','Munição básica, usada em pistolas, revólveres e submetralhadoras.'),
 pack('Balas longas',2,'Balas Longas','Maior e mais potente, esta munição é usada em fuzis e metralhadoras.'),
 pack('Cartuchos',1,'Cartuchos','Usados em espingardas, são carregados com esferas de chumbo.'),
 pack('Flechas',1,'Flechas','Usadas em arcos e bestas. Ao final de cada cena, você recupera metade das flechas disparadas, desde que possa ficar no local para recolhê-las.'),

 wear('Amuleto',1,.5,'+1 em Disciplina.',{bonus:{skill:'disciplina',value:1}}),
 wear('Bandoleira',2,1,'Uma vez por rodada, pode sacar um item como ação livre.'),
 wear('Coturno',1,1,'+1 em Atletismo.',{bonus:{skill:'atletismo',value:1}}),
 wear('Jaleco',1,1,'+1 em Inspecionar.',{bonus:{skill:'pesquisar',value:1}}),
 wear('Jaqueta de Couro',1,1,'Uma vez por cena, quando passa em um teste social, pode somar mais uma rolagem à PA.'),
 wear('Mochila',1,0,'Aumenta sua capacidade de carga em 2 espaços. A própria mochila não gasta espaço, embora conte como um item vestido.',{capacity:2}),
 wear('Óculos Escuros',1,.5,'Uma vez por cena, pode rolar novamente um dado em um teste social.'),
 armor('Proteção Antichama','de fogo (mundano e paranormal)'),
 armor('Proteção Anticorte','de corte (mundano e paranormal)'),
 armor('Proteção Antiperfuração','de perfuração (mundano e paranormal)',', exceto dano causado por armas de fogo'),
 armor('Proteção Balística','(mundano e paranormal) causado por armas de fogo que causam dano de perfuração'),
 armor('Proteção de Choque','de impacto (mundano e paranormal)'),
 armor('Proteção Isolante','de eletricidade (mundano e paranormal)'),
 armor('Proteção Química','químico (mundano e paranormal)'),
 armor('Proteção Radiológica','de radiação (mundano e paranormal)'),
 armor('Proteção Térmica','de frio (mundano e paranormal)'),
 wear('Roupa de Ginástica',1,1,'+1 em Acrobacia.',{bonus:{skill:'acrobacia',value:1}}),
 wear('Traje Social',1,1,'+1 em Carisma.',{bonus:{skill:'persuasao',value:1}}),

 medicine('Anti-Hemorrágico',2,'Fornece 2 pontos de armadura contra dano de hemorragia até o fim da cena. Não funciona se usado novamente na mesma cena.'),
 medicine('Betabloqueador',2,'Fornece 2 pontos de armadura contra dano emocional até o fim da cena. Não funciona se usado novamente na mesma cena.'),
 medicine('Cicatrizante',2,'Recupera 2d4 PV.'),
 medicine('Coagulante',1,'Evita o próximo aumento da DT de teste de morte nesta cena.'),
 medicine('Estimulante',2,'Recupera 2d4 PD.'),

 item(GENERAL,'Binóculos',1,1,'+1d8 em testes de Percepção para ver à distância.'),
 item(GENERAL,'Celular',2,1,'Ferramenta geral. Lanterna fraca: transforma escuridão (–2 passos em testes) em penumbra (–1 passo em testes) e penumbra em claridade (sem penalidades).'),
 item(GENERAL,'Corda',1,1,'Um rolo com 10 metros de corda de cânhamo. Pode ser usada para descer um buraco ou muro (+1d6 em testes de Atletismo nessas situações), amarrar pessoas etc. Arrebentar a corda exige 2 pontos de dano de corte ou um teste de Atletismo (DT 13).'),
 item(GENERAL,'Decodificador Eletrônico',2,1,'Sem este item, você sofre duas reduções de passo em testes de Tecnologia para desabilitar dispositivos.'),
 item(GENERAL,'Estojo de Disfarces',2,1,'Sem este item, você sofre duas reduções de passo em testes de Enganação para se disfarçar.'),
 item(GENERAL,'Gazua',1,1,'Sem este item, você sofre duas reduções de passo em testes de Crime para abrir fechaduras.'),
 item(GENERAL,'Kit de Primeiros Socorros',1,1,'+1d6 em testes de Medicina para primeiros socorros. Se o dado de bônus rolar 1, os insumos do kit acabam e o item é descartado.'),
 item(GENERAL,'Lanterna',1,1,'Ignora penalidades por escuridão.'),
 item(GENERAL,'Maleta de Medicamentos',2,1,'Sem este item, você sofre duas reduções de passo em testes de Medicina.'),
 item(GENERAL,'Notebook',2,1,'Fornece +1 de bônus em Tecnologia.',{bonus:{skill:'tecnologia',value:1}}),

 paranormal('Armadilha de Presas Rubras','Armadilha de mandíbula feita com dentes recolhidos de manifestações de Sangue. Um ser que pisa nela fica com a perna presa (agarrado), sofre 1d6 pontos de dano de perfuração de Sangue e fica sangrando (1d6 pontos de dano de hemorragia por rodada até o fim da cena). Armar e esconder gasta uma ação. Percebê-la exige um teste de Percepção (DT 12) como reação. É impossível desativar ou rearmar; para se soltar, é preciso quebrá-la (DT 7, RD 5, PV 5).'),
 paranormal('Bola de PEM','Amontoado de fios e chips envolvendo uma bobina luminescente. Quando conectada a qualquer aparelho eletrônico ligado, fica armada para explodir em 1d4 rodadas ou quando for desconectada (o que acontecer primeiro). Ao explodir, todos os seres em alcance curto sofrem 2d4 pontos de dano de eletricidade de Energia e todos os aparelhos eletrônicos no alcance param de funcionar por 1d4 rodadas.'),
 paranormal('Fio Espiralado','Rolo de fios pretos finíssimos, usado para formar uma espiral em uma superfície do tamanho de uma bola de ginástica. Um ser que fica sobre ele é afetado por uma lentidão temporal severa por uma rodada (atordoado), enquanto o fio derrete até desaparecer. Colocar e esconder gasta uma ação. Percebê-lo exige um teste de Percepção (DT 12) como reação. Se não for usado, pode ser recolhido com uma ação.'),
 paranormal('Máscara Espelhada','Máscara reflexiva com borda de fragmentos de pedras arenosas com sigilos de Conhecimento. Vestir gasta uma ação. Se você for alvo de um ataque ou efeito de um ser que tenha apenas você como alvo, pode encará-lo como reação: a máscara se quebra, mas a ação do ser é imediatamente interrompida (apesar de ainda ser gasta). Enquanto veste, você sofre –2 em Percepção.',{wear:true,bonus:{skill:'percepcao',value:-2}}),

 ordo('Câmera Modificada',1,'Câmera fotográfica com lentes intercambiáveis e filtros para captar espectros de luz não visíveis a olho nu. Para usar, mire em um ponto de interesse. Se algum evento paranormal aconteceu no objeto enquadrado, a foto pode revelar sinais do passado.'),
 ordo('Compêndio da Ordem',1,'Documento da equipe de pesquisa da Ordo Realitas, com auxílio do sistema C.R.I.S. Quem o carrega, e quem essa pessoa permitir no mesmo ambiente, pode consultá-lo a qualquer momento para comparar evidências e obter pistas sobre a natureza da manifestação.'),
 ordo('Laboratório Portátil',2,'Maleta rígida com minigeradores, sensores, reagentes e instrumentos de análise química, para coletar e analisar amostras. Role de 4 a 6 dados, conforme o ponto de interesse, um por vez: comece por d4 e aumente um passo a cada rolagem, até o limite da sua Aptidão (Exatas). Cada rolagem precisa ser igual ou maior que a anterior. Você pode rolar novamente um número de dados igual à metade da sua Mente.',{unavailable:true}),
 ordo('Lanterna de Estouro Ultravioleta',1,'Emite um pulso intenso de luz UV que revela vestígios paranormais invisíveis à luz comum. Possui apenas 3 cargas. Também ilumina como uma lanterna comum, e esse uso não consome cargas.',{uses:3}),
 ordo('Laser de Varredura',2,'Três emissores de laser sobre tripés, controlados via tablet. Posicione cada um em um ponto diferente do ambiente: onde a Membrana está fragilizada, o laser apresenta distorções. Serve para identificar quais objetos têm maior probabilidade de reagir às demais ferramentas de investigação.',{unavailable:true}),
 ordo('Leitor Infravermelho',1,'Mede temperatura à distância e lê gradientes infravermelhos paranormais, como rastros deixados por silhuetas, fluxos térmicos no ar e padrões de movimento residual. Requer interpretação.'),
 ordo('Medidor EMF',1,'Medidor de campo eletromagnético modificado para captar resíduos paranormais. Em um ponto de interesse correto, apita em uma frequência específica.'),
 ordo('Pó Revelador',1,'Pó branco neutro e fino. Aplicado sobre superfícies, reage em tons e formas diferentes conforme o elemento presente. Quantidade suficiente para 5 usos.',{uses:5}),
 ordo('Rádio Modificado',1,'Resgata registros sonoros deixados por momentos que danificam a Membrana. Faça um teste de Tecnologia: o mestre remove conjuntos de palavras falsos conforme o resultado (6 ou menos, nenhum; 7 a 9, dois; 10 a 12, três; 13 ou mais, todos).'),
 ordo('Termômetro Diferencial',1,'Compara a temperatura de um objeto com o restante do ambiente: mais quente, mais fria ou igual. Pode ser usado quantas vezes você quiser.')
]);
const BY_ID=new Map(ARSENAL_ITEMS.map(i=>[i.id,i]));
/** Item oficial por id, ou por um registro de inventário que veio dele. */
export function getArsenalItem(value){return BY_ID.get(typeof value==='object'?value?.sourceId:value)||null;}

/** Itens iguais somam no mesmo registro, exceto os que guardam estado próprio (carregador, cargas, armadura, vestido). */
const stacks=ref=>!ref.weapon&&!ref.wear&&!(ref.uses>1);
export function addArsenalItem(gear,ref,newId){
 const existing=stacks(ref)&&gear.find(g=>g.sourceId===ref.id);
 if(existing){
  const reserve=ref.ammo?existing.ammo:existing.consumable,units=ref.ammo?ref.ammo.uses:ref.uses;
  if(reserve){reserve.remaining+=units;reserve.total+=units;}
  existing.quantity+=1;return existing;
 }
 const entry={id:newId,name:ref.name,quantity:1,notes:'',sourceId:ref.id,category:ref.category,cost:0,load:ref.load,
  protectionSlot:'',equipped:false,modifications:{},weapon:null,loaded:0,
  ammo:ref.ammo?{type:ref.ammo.type,calibre:'Único',modification:'comum',remaining:ref.ammo.uses,total:ref.ammo.uses,perPack:ref.ammo.uses}:null,
  consumable:ref.uses?{remaining:ref.uses,total:ref.uses}:null,
  armorPoints:ref.armor?{current:ref.armor.points,max:ref.armor.points}:null};
 gear.push(entry);return entry;
}
/** Bônus numérico em uma perícia: itens de vestuário só contam vestidos (p. 84); o limite é ±2 por teste. */
export function itemSkillBonus(gear,skillId){
 // Por item, para dois notebooks não darem o bônus duas vezes.
 const active=new Map();
 for(const g of gear||[]){
  const ref=getArsenalItem(g);
  if(ref?.bonus?.skill===skillId&&Number(g.quantity)>0&&(!ref.wear||g.equipped===true))active.set(ref.id,ref.bonus.value);
 }
 const total=[...active.values()].reduce((sum,value)=>sum+value,0);
 return Math.max(-2,Math.min(2,total));
}

/** Pacotes do inventário que servem na arma, inclusive reservas comuns de fichas antigas. */
function compatiblePacks(gear,type){
 const [kind,size]=type.split(' ');
 return gear.filter(g=>g.ammo?.remaining>0&&g.ammo.modification==='comum'&&(g.ammo.type===type||kind==='Balas'&&g.ammo.type==='Balas'&&g.ammo.calibre===(size==='Longas'?'Longo':'Curto')));
}
export function ammoAvailable(gear,entry){
 const type=getArsenalItem(entry)?.weapon?.ammo;
 return type?compatiblePacks(gear,type).reduce((sum,g)=>sum+g.ammo.remaining,0):0;
}
/** Pacotes vazios deixam de ocupar espaço. */
function syncPack(pack){if(getArsenalItem(pack)?.ammo)pack.quantity=Math.ceil(pack.ammo.remaining/pack.ammo.perPack);}
const ok=message=>({ok:true,message}),fail=message=>({ok:false,message});
const plural=(n,one,many)=>`${n} ${n===1?one:many}`;
const ACTIONS={
 wear(gear,entry,ref){
  if(!ref.wear)return fail('Este item não é vestido.');
  if(entry.equipped){entry.equipped=false;return ok(`${entry.name}: guardado.`);}
  if(!(entry.quantity>0))return fail('Este item acabou.');
  if(ref.capacity&&gear.some(g=>g!==entry&&g.equipped===true&&g.name==='Mochila'))return fail('Você já veste outra mochila.');
  if(gear.filter(g=>g.equipped===true&&g.protectionSlot!=='escudo').length>=WORN_LIMIT)return fail(`Só ${WORN_LIMIT} itens vestidos dão benefício. Guarde um deles antes.`);
  entry.equipped=true;return ok(`${entry.name}: vestido.`);
 },
 armor(gear,entry){
  const points=entry.armorPoints;
  if(!points?.current)return fail('Sem pontos de armadura.');
  if(!entry.equipped)return fail('Vista a proteção para usar os pontos de armadura.');
  points.current-=1;return ok(`1 ponto de armadura gasto: reduza o dano em ${DAMAGE_REDUCTION_PER_POINT}.`);
 },
 armor_undo(gear,entry){
  const points=entry.armorPoints;if(!points||points.current>=points.max)return fail('Nada para corrigir.');
  points.current+=1;return ok('Ponto de armadura corrigido.');
 },
 use(gear,entry,ref){
  const uses=entry.consumable;if(!uses?.remaining)return fail('Este item acabou.');
  uses.remaining-=1;if(ref.uses===1){entry.quantity=uses.remaining;if(!entry.quantity)entry.equipped=false;}
  return ok(`${entry.name}: ${uses.remaining?`resta${uses.remaining===1?'':'m'} ${uses.remaining}`:'acabou'}.`);
 },
 use_undo(gear,entry,ref){
  const uses=entry.consumable;if(!uses||uses.remaining>=uses.total)return fail('Nada para corrigir.');
  uses.remaining+=1;if(ref.uses===1)entry.quantity=uses.remaining;return ok('Uso corrigido.');
 },
 fire(gear,entry,ref,amount=1){
  if(!ref.weapon?.capacity)return fail('Esta arma não dispara munição.');
  if(entry.loaded<amount)return fail(amount>1?`A rajada gasta ${amount} munições carregadas.`:'Arma descarregada. Recarregue antes.');
  entry.loaded-=amount;return ok(`${amount>1?'Rajada':'Disparo'}: ${plural(entry.loaded,'munição carregada','munições carregadas')}.`);
 },
 burst(gear,entry,ref){return ref.weapon?.abilities.includes('rajada')?ACTIONS.fire(gear,entry,ref,10):fail('Esta arma não faz rajada.');},
 fire_undo(gear,entry,ref){
  if(!ref.weapon?.capacity||entry.loaded>=ref.weapon.capacity)return fail('Nada para corrigir.');
  entry.loaded+=1;return ok('Disparo corrigido.');
 },
 reload(gear,entry,ref){
  const missing=(ref.weapon?.capacity||0)-entry.loaded;if(missing<=0)return fail('A arma já está carregada.');
  let need=missing;
  for(const pack of compatiblePacks(gear,ref.weapon.ammo)){
   const taken=Math.min(need,pack.ammo.remaining);pack.ammo.remaining-=taken;need-=taken;syncPack(pack);if(!need)break;
  }
  if(need===missing)return fail(`Sem ${ref.weapon.ammo.toLowerCase()} no inventário.`);
  entry.loaded+=missing-need;
  return ok(`Recarregada (${ref.weapon.abilities.includes('recarga_livre')?'ação livre':'gasta uma ação'}): ${entry.loaded} de ${ref.weapon.capacity}.`);
 },
 ammo(gear,entry){
  if(!entry.ammo?.remaining)return fail('Pacote vazio.');
  entry.ammo.remaining-=1;syncPack(entry);return ok('1 munição gasta.');
 },
 ammo_undo(gear,entry){
  if(!entry.ammo||entry.ammo.remaining>=entry.ammo.total)return fail('Nada para corrigir.');
  entry.ammo.remaining+=1;syncPack(entry);return ok('Munição corrigida.');
 },
 /** Fim da cena: metade das flechas disparadas volta; as que seguem armadas em arcos e bestas não foram disparadas. */
 recover(gear,entry,ref){
  if(ref.ammo?.type!=='Flechas')return fail('Só flechas podem ser recuperadas.');
  const loaded=gear.reduce((sum,g)=>sum+(getArsenalItem(g)?.weapon?.ammo==='Flechas'?g.loaded:0),0);
  const fired=Math.max(0,entry.ammo.total-entry.ammo.remaining-loaded),back=Math.floor(fired/2);
  if(!fired)return fail('Nenhuma flecha disparada nesta cena.');
  entry.ammo.remaining+=back;entry.ammo.total=entry.ammo.remaining+loaded;syncPack(entry);
  return ok(`Fim da cena: ${plural(back,'flecha recuperada','flechas recuperadas')} de ${fired}.`);
 },
 discard(gear,entry){
  if(!(entry.quantity>0))return fail('Este item acabou.');
  entry.quantity-=1;return ok(`${entry.name}: um item descartado.`);
 }
};
/** Aplica uma ação de um item oficial ao inventário. Devolve `{ok,message}` e só altera os dados quando `ok`. */
export function arsenalAction(gear,id,verb){
 const entry=gear.find(g=>g.id===id),ref=getArsenalItem(entry||'');
 if(!ref||!Object.hasOwn(ACTIONS,verb))return fail('Ação indisponível para este item.');
 return ACTIONS[verb](gear,entry,ref);
}
export function weaponDamage(ref){const w=ref?.weapon;return !w?'':w.bonus==null?'Veja o texto':`RA+${w.bonus} ${DAMAGE_TYPES[w.damageType]}`;}
export function weaponAbilities(ref){return (ref?.weapon?.abilities||[]).map(id=>({...WEAPON_ABILITIES[id],name:id==='disparo'?`Disparo (${ref.weapon.capacity})`:WEAPON_ABILITIES[id].name}));}
