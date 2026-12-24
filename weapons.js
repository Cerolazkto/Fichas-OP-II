export const WEAPON_PROFICIENCIES=Object.freeze(['Improvisada','Simples','Tática']);
export const WEAPON_FAMILIES=Object.freeze([{id:'branca',name:'Arma Branca'},{id:'disparo',name:'Arma de Disparo'},{id:'fogo',name:'Arma de Fogo'}]);
export const ROCKET_RULES=Object.freeze({cost:10,ammoCost:3,damage:'RA+4d12',radius:3,acrobaticsDT:10});
export function weaponAmmoChoices(family,proficiency,hands){
 if(family==='disparo')return ['Flechas'];
 if(family!=='fogo')return [];
 const choices=['Balas Curtas','Balas Longas','Cartuchos','Combustível'];
 if(proficiency==='Tática'&&Number(hands)===2)choices.push('Foguetes');
 return choices;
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
/** Pacotes de munição da mesa. Flechas universais; outros tipos não usam um calibre fictício. */
