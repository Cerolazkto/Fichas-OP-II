/** Equipamentos da mesa OP II v0.1.14. Os nove exemplos são do PDF Vulcan v6. */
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
export const WEAPON_AMMO_CALIBRES=Object.freeze(['Curto','Grosso']);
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
export function weaponStats({proficiency,hands=2,firearm=false,kind='melee',family,damageType='corte',mods={}}={}){
 const p=proficiency==='Marcial'?'Tática':proficiency;
 if(!WEAPON_PROFICIENCIES.includes(p)||![1,2].includes(Number(hands)))return null;
 const f=family||(kind==='ranged'?(firearm?'fogo':'disparo'):'branca');
 if(!WEAPON_FAMILIES.some(x=>x.id===f))return null;
 const k=f==='branca'?'melee':'ranged';const [baseDamage,baseAttack,cost,load]=RULES[p][Number(hands)];
 const a=Math.min(2,Math.max(0,Number(mods.afiada)||0)),m=Number(mods.macica)>0?1:0,q=Math.min(2,Math.max(0,Number(mods.precisao)||0));
 const damageBonus=a+5*m;
 const flat=/^RA\+(\d+)$/.exec(baseDamage);
 const tail=flat?'+'+(Number(flat[1])+damageBonus):baseDamage.slice(2)+(damageBonus?'+'+damageBonus:'');
 const attackBonus=baseAttack+(a===2?1:0)-2*m+(q===2?3:q===1?1:0);
 const calibre=k==='ranged'?(p==='Tática'?'Grosso':'Curto'):null;
 return {proficiency:p,hands:Number(hands),family:f,damageType:f==='branca'?damageType:null,kind:k,
  baseDamage,damage:`RA${tail}`,damageBonus,attackBonus,cost,load,
  skill:k==='ranged'?'Pontaria':'Luta',range:k==='ranged'?'Longo (~18 m)':'Curto',calibre,firearm:f==='fogo',
  normalDamage:`RA${mods.calibre_grosso?'+RB':''}${tail}`,
  criticalDamage:`RA+RB${mods.calibre_grosso?'+RB':''}${tail}`};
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
 if(modId==='calibre_grosso')return f==='fogo';
 if(modId==='precisao')return f==='disparo';
 return false;
}
export const AMMO_MODS=Object.freeze([
 {id:'comum',name:'Comum',effect:'Sem efeitos especiais.'},
 {id:'explosiva',name:'Explosiva',effect:'+1d10 de dano explosivo ao acertar; em crítico pode exigir teste de Lesão.'},
 {id:'flamejante',name:'Flamejante',effect:'+1d6 de fogo por rodada por 1d4 rodadas; consome 1 carga de Pote de Óleo por flecha preparada.'},
 {id:'venenosa',name:'Venenosa',effect:'Vigor DT10: falha — Enjoado e 1d10 químico por rodada por 4 rodadas; sucesso — sem Enjoado e metade do dano por rodada por 2 rodadas.'}
]);
export function ammoPack({type,calibre,modification='comum'}={}){
 if(!WEAPON_AMMO_TYPES.includes(type)||!WEAPON_AMMO_CALIBRES.includes(calibre))return null;
 if(!['comum','explosiva'].includes(modification))return null;
 if(modification==='explosiva'&&!['Balas','Flechas'].includes(type))return null;
 const feminine=type==='Flechas'||type==='Balas';
 let label=calibre==='Curto'?(feminine?'Curtas':'Curtos'):(feminine?'Grossas':'Grossos');
 if(type==='Balas'&&calibre==='Grosso')label='Longas';
 const name=`Pacote de ${type} ${label}${modification==='explosiva'?' Explosivas':''}`;
 const uses=calibre==='Curto'?10:5;
 const cost=(type==='Balas'?(calibre==='Curto'?0:1):1)+(modification==='explosiva'?2:0);
 return {name,type,calibre,modification,cost,load:1,quantity:1,uses,category:'Munições',effect:AMMO_MODS.find(m=>m.id===modification).effect};
}
