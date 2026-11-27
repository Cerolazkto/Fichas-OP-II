/** Equipamentos da mesa OP II v0.1.15. Os nove exemplos originais são do PDF Vulcan v6. */
export const VULCAN_WEAPON_EXAMPLES = Object.freeze([
 {id:'martelo_forja',name:'Martelo de forja',kind:'melee',family:'branca',damageType:'impacto',damage:'RA+3',effect:'',sourcePage:35},
 {id:'arco_curto_teixo',name:'Arco curto de teixo',kind:'ranged',family:'disparo',damage:'RA+1',effect:'',ammoType:'Flechas',sourcePage:35},
 {id:'lanca_javali',name:'Lança de javali',kind:'melee',family:'branca',damageType:'perfuracao',damage:'RA+2',effect:'Aumento de passo no primeiro ataque da cena.',sourcePage:35},
 {id:'faca_ritualistica',name:'Faca ritualística',kind:'melee',family:'branca',damageType:'corte',damage:'RA+0',effect:'',sourcePage:35},
 {id:'porrete',name:'Porrete',kind:'melee',family:'branca',damageType:'impacto',damage:'RA+1',effect:'',sourcePage:35},
 {id:'arco_composto',name:'Arco composto de Al-Andalus',kind:'ranged',family:'disparo',damage:'RA+1',effect:'',ammoType:'Flechas',sourcePage:35},
 {id:'machado_nordico',name:'Machado de batalha nórdico',kind:'melee',family:'branca',damageType:'corte',damage:'RA+3',effect:'',sourcePage:35},
 {id:'lanca',name:'Lança',kind:'melee',family:'branca',damageType:'perfuracao',damage:'RA+2',effect:'No primeiro ataque contra alguém que ainda não o atacou, recebe um aumento de passo.',sourcePage:35},
 {id:'espada_castelo',name:'Espada forjada em castelo',kind:'melee',family:'branca',damageType:'corte',damage:'RA+3',effect:'Ao atacar com ela, obtém sucesso crítico com dois valores 5 ou mais.',sourcePage:35}
]);
export const WEAPON_PROFICIENCIES=Object.freeze(['Improvisada','Simples','Tática']);
export const WEAPON_FAMILIES=Object.freeze([{id:'branca',name:'Arma Branca'},{id:'disparo',name:'Arma de Disparo'},{id:'fogo',name:'Arma de Fogo'}]);
export const WEAPON_DAMAGE_TYPES=Object.freeze([{id:'corte',name:'Corte'},{id:'perfuracao',name:'Perfuração'},{id:'impacto',name:'Impacto'}]);
export const WEAPON_AMMO_TYPES=Object.freeze(['Flechas','Balas','Cartuchos','Combustível','Foguetes']);
export const WEAPON_AMMO_CALIBRES=Object.freeze(['Curto','Longo']);
export const WEAPON_AMMO_CHOICES=Object.freeze(['Flechas','Balas Curtas','Balas Longas','Cartuchos','Combustível','Foguetes']);
export const ROCKET_RULES=Object.freeze({cost:10,ammoCost:3,damage:'RA+4d12',radius:3,acrobaticsDT:10});
export function weaponAmmoChoices(family,proficiency,hands){
 if(family==='disparo')return ['Flechas'];
 if(family!=='fogo')return [];
 const choices=['Balas Curtas','Balas Longas','Cartuchos','Combustível'];
 if(proficiency==='Tática'&&Number(hands)===2)choices.push('Foguetes');
 return choices;
}
/** Faixas de Cartuchos aprovadas: <4,5 m dobra, 4,5-<9 m normal, >=9 m metade. */
export function cartridgeDamage(damage,distanceMeters){
 const damageValue=Number(damage),distance=Number(distanceMeters);
 if(!Number.isFinite(damageValue)||!Number.isFinite(distance)||damageValue<0||distance<0)return null;
 return Math.floor(damageValue*(distance<4.5?2:distance<9?1:.5));
}
const RULES=Object.freeze({
 'Improvisada':{1:['RA+1',0,0,1],2:['RA+2',0,0,1]},
 'Simples':{1:['RA+3',0,2,1],2:['RA+4',1,4,1]},
 'Tática':{1:['RA+5',3,5,2],2:['RA+d12',5,7,2]}
});
export const WEAPON_MODS=Object.freeze([
 {id:'afiada',name:'Afiada',cost:1,max:2,effect:'I: +1 de dano; II: +2 de dano e +1 no teste de ataque.'},
 {id:'macica',name:'Maciça',cost:2,max:1,effect:'−2 no ataque e +5 de dano.'},
 {id:'letalidade',name:'Letalidade',cost:2,max:1,effect:'Ignora 1 ponto de Armadura ou 5 pontos de RD de criaturas.'},
 {id:'mira_laser',name:'Mira Laser',cost:2,max:1,effect:'Também é crítico quando os dois dados diferem em 1, ambos ≥6.'},
 {id:'calibre_grosso',name:'Calibre Grosso',cost:3,max:1,effect:'Soma RB ao dano; em crítico adiciona mais uma RB (menor dado).'},
 {id:'precisao',name:'Precisão',cost:1,max:2,effect:'I: +1 no ataque; II: +3 no ataque (total).'}
]);
export function weaponStats({proficiency,hands=2,firearm=false,kind='melee',family,damageType='corte',mods={},attackKind,ammoType=''}={}){
 const p=proficiency==='Marcial'?'Tática':proficiency;
 if(!WEAPON_PROFICIENCIES.includes(p)||![1,2].includes(Number(hands)))return null;
 const f=family||(kind==='ranged'?(firearm?'fogo':'disparo'):'branca');
 if(!WEAPON_FAMILIES.some(x=>x.id===f))return null;
 const k=p==='Improvisada'&&attackKind==='ranged'?'ranged':f==='branca'?'melee':'ranged';
 const rocket=f==='fogo'&&ammoType==='Foguetes';
 if(rocket&&(p!=='Tática'||Number(hands)!==2))return null;
 if(ammoType&&!weaponAmmoChoices(f,p,hands).includes(ammoType))return null;
 const [defaultDamage,baseAttack,defaultCost,load]=RULES[p][Number(hands)];
 const baseDamage=rocket?ROCKET_RULES.damage:defaultDamage;
 const cost=rocket?ROCKET_RULES.cost:defaultCost;
 const a=Math.min(2,Math.max(0,Number(mods.afiada)||0)),m=Number(mods.macica)>0?1:0,q=Math.min(2,Math.max(0,Number(mods.precisao)||0));
 const damageBonus=a+5*m+(f==='fogo'&&ammoType==='Balas Longas'?2:0);
 const flat=/^RA\+(\d+)$/.exec(baseDamage);
 const tail=flat?'+'+(Number(flat[1])+damageBonus):baseDamage.slice(2)+(damageBonus?'+'+damageBonus:'');
 const attackBonus=baseAttack+(a===2?1:0)-2*m+(q===2?3:q===1?1:0);
 const calibre=k==='ranged'&&p!=='Improvisada'?(p==='Tática'?'Longo':'Curto'):null;
 return {proficiency:p,hands:Number(hands),family:f,damageType:f==='branca'?damageType:null,kind:k,
  baseDamage,damage:`RA${tail}`,damageBonus,attackBonus,cost,load,
  skill:k==='ranged'?'Pontaria':'Luta',range:k==='ranged'&&p!=='Improvisada'?'Longo (~18 m)':'Curto',calibre,firearm:f==='fogo',
  normalDamage:`RA${mods.calibre_grosso?'+RB':''}${tail}`,
  criticalDamage:`RA+RB${mods.calibre_grosso?'+RB':''}${tail}`,
  rocket,ammoType,areaRadius:rocket?ROCKET_RULES.radius:null,acrobaticsDT:rocket?ROCKET_RULES.acrobaticsDT:null,
  rocket,ammoType,areaRadius:rocket?ROCKET_RULES.radius:null,acrobaticsDT:rocket?ROCKET_RULES.acrobaticsDT:null};
}
export function canAddWeaponMod(weapon,modId){
 const mod=WEAPON_MODS.find(m=>m.id===modId);if(!mod||!weapon)return false;
 const mods=weapon.mods||{};if((Number(mods[modId])||0)>=mod.max)return false;
 const f=weapon.family,dt=weapon.damageType,p=weapon.proficiency;
 if(p==='Improvisada')return false;
 if(modId==='afiada')return f==='branca'&&['corte','perfuracao'].includes(dt);
 if(modId==='macica')return f==='branca'&&['corte','impacto'].includes(dt);
 if(modId==='letalidade')return f==='branca'&&['perfuracao','impacto'].includes(dt);
 if(modId==='mira_laser')return f==='fogo'&&['Simples','Tática'].includes(p);
 if(modId==='calibre_grosso')return f==='fogo'&&weapon.ammoType!=='Foguetes';
 if(modId==='precisao')return f==='disparo';
 return false;
}
/** Configura uma arma nova: valida modificações, calcula custo total e mantém dados antigos intactos. */
export function configureWeapon({proficiency,hands=1,family='branca',damageType='corte',mods={},attackKind,ammoType=''}={}){
 const p=proficiency==='Marcial'?'Tática':proficiency;
 if(!WEAPON_PROFICIENCIES.includes(p))return null;
 const improvised=p==='Improvisada';
 const f=improvised?'branca':family;
 const h=!improvised&&f==='disparo'?2:Number(hands);
 if(ammoType&&!weaponAmmoChoices(f,p,h).includes(ammoType))return null;
 const requested=improvised?{}:mods||{};
 const filtered={};let modCost=0;
 for(const m of WEAPON_MODS){
  const n=Math.max(0,Math.min(m.max,Math.trunc(Number(requested[m.id])||0)));
  if(!n)continue;
  if(!canAddWeaponMod({family:f,damageType,proficiency:p,ammoType,mods:{}},m.id))continue;
  filtered[m.id]=n;modCost+=m.cost*n;
 }
 const weapon={family:f,proficiency:p,hands:h,damageType:f==='branca'?(improvised?'impacto':damageType):null,ammoType:improvised?'':ammoType,rocketLoaded:false,mods:filtered,...(improvised?{attackKind:attackKind==='ranged'?'ranged':'melee'}:{})};
 const stats=weaponStats(weapon);
 return stats?{weapon,stats,modCost,totalCost:stats.cost+modCost}:null;
}
export const AMMO_MODS=Object.freeze([
 {id:'comum',name:'Comum',effect:'Sem efeitos especiais.'},
 {id:'explosiva',name:'Explosiva',effect:'+1d10 de dano explosivo ao acertar; em crítico pode exigir teste de Lesão.'},
 {id:'flamejante',name:'Flamejante',effect:'+1d6 de fogo por rodada por 1d4 rodadas; consome 1 carga de Pote de Óleo por flecha preparada.'},
 {id:'venenosa',name:'Venenosa',effect:'Vigor DT10: falha — Enjoado e 1d10 químico por rodada por 4 rodadas; sucesso — sem Enjoado e metade do dano por rodada por 2 rodadas.'}
]);
/** Pacotes de munição da mesa. Flechas universais; outros tipos não usam um calibre fictício. */
/** Pacotes de munição da mesa. Flechas universais; outros tipos não usam um calibre fictício. */
export function ammoPack({type,calibre,modification='comum'}={}){
 if(!WEAPON_AMMO_TYPES.includes(type)||!['comum','explosiva'].includes(modification))return null;
 if(modification==='explosiva'&&!['Balas','Flechas'].includes(type))return null;
 const normalizedCalibre=type==='Balas'?(calibre==='Grosso'?'Longo':calibre||'Curto'):'Único';
 if(type==='Balas'&&!WEAPON_AMMO_CALIBRES.includes(normalizedCalibre))return null;
 const specs={
  Balas:{name:`Balas ${normalizedCalibre==='Longo'?'Longas':'Curtas'}`,cost:normalizedCalibre==='Longo'?1:0,uses:10},
  Flechas:{name:'Flechas',cost:1,uses:10},
  Cartuchos:{name:'Cartuchos',cost:1,uses:5},
  'Combustível':{name:'Combustível',cost:1,uses:10},
  Foguetes:{name:'Foguetes',cost:ROCKET_RULES.ammoCost,uses:1}
 };
 const spec=specs[type];
 const displayName=`Pacote de ${spec.name}${modification==='explosiva'?' Explosivas':''}`;
 const effect=type==='Cartuchos'?'Dano ×2 a menos de 4,5 m; normal de 4,5 m a menos de 9 m; metade a partir de 9 m (arredondada para baixo, antes da RD).':type==='Foguetes'?`Dano em área (${ROCKET_RULES.damage}); raio sugerido ${ROCKET_RULES.radius} m. Alvo principal recebe o dano do ataque; demais seres na área fazem Acrobacia DT ${ROCKET_RULES.acrobaticsDT} (sucesso: metade do dano; falha: dano completo). Recarga obrigatória após cada disparo (uma ação).`:type==='Balas'&&normalizedCalibre==='Longo'?'+2 de dano fixo por disparo; requer arma compatível com Balas Longas.':AMMO_MODS.find(m=>m.id===modification).effect;
 return {name:type==='Foguetes'?'Foguete — unidade':displayName,type,calibre:normalizedCalibre,modification,cost:spec.cost+(modification==='explosiva'?2:0),load:1,quantity:1,uses:spec.uses,category:'Munições',effect:modification==='explosiva'?`${effect} ${AMMO_MODS.find(m=>m.id==='explosiva').effect}`.trim():effect};
}
