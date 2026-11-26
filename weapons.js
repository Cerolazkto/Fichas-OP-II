/** Homebrews de Ordem II — Vulcan, v6, pp. 35–38.
 * O capítulo está marcado WIP, mas contém exemplos e regras de proficiência,
 * alcance e munições. NÃO importamos o escudo (proteção) nem inventamos propriedades.
 */
export const VULCAN_WEAPON_EXAMPLES = Object.freeze([
 {id:'martelo_forja',name:'Martelo de forja',kind:'melee',damage:'RA+3',effect:'',sourcePage:35},
 {id:'arco_curto_teixo',name:'Arco curto de teixo',kind:'ranged',damage:'RA+1',effect:'',ammoType:'Flechas',sourcePage:35},
 {id:'lanca_javali',name:'Lança de javali',kind:'melee',damage:'RA+2',effect:'Aumento de passo no primeiro ataque da cena.',sourcePage:35},
 {id:'faca_ritualistica',name:'Faca ritualística',kind:'melee',damage:'RA+0',effect:'',sourcePage:35},
 {id:'porrete',name:'Porrete',kind:'melee',damage:'RA+1',effect:'',sourcePage:35},
 {id:'arco_composto',name:'Arco composto de Al-Andalus',kind:'ranged',damage:'RA+1',effect:'',ammoType:'Flechas',sourcePage:35},
 {id:'machado_nordico',name:'Machado de batalha nórdico',kind:'melee',damage:'RA+3',effect:'',sourcePage:35},
 {id:'lanca',name:'Lança',kind:'melee',damage:'RA+2',effect:'No primeiro ataque contra alguém que ainda não o atacou, recebe um aumento de passo.',sourcePage:35},
 {id:'espada_castelo',name:'Espada forjada em castelo',kind:'melee',damage:'RA+3',effect:'Ao atacar com ela, obtém sucesso crítico com dois valores 5 ou mais.',sourcePage:35}
]);
// Regras da mesa para v0.1.9. Demais classificações antigas foram retiradas.
export const WEAPON_PROFICIENCIES=Object.freeze(['Improvisada','Simples','Marcial']);
export const WEAPON_AMMO_TYPES=Object.freeze(['Flechas','Balas','Cartuchos','Combustível','Foguetes']);
export const WEAPON_AMMO_CALIBRES=Object.freeze(['Curto','Grosso']);
// Os valores de PC e carga abaixo apenas mantêm a economia da versão anterior,
// não são parte das novas regras de dano da mesa. Editáveis no inventário.
const RULES=Object.freeze({
 'Improvisada':{1:['RA+1',0,0,1],2:['RA+2',0,0,1]},
 'Simples':{1:['RA+3',0,0,1],2:['RA+4',1,0,1]},
 'Marcial':{1:['RA+5',3,1,2],2:['RA+d12',5,1,2]}
});
export function weaponStats({proficiency,hands=2,firearm=false,kind='melee'}={}){
 if(!WEAPON_PROFICIENCIES.includes(proficiency))return null;
 const handCount=Number(hands);
 if(![1,2].includes(handCount))return null;
 const [damage,attackBonus,baseCost,load]=RULES[proficiency][handCount];
 const range=kind==='ranged'?'Longo (~18 m)':'Curto';
 const calibre=kind==='ranged'?(proficiency==='Marcial'?'Grosso':'Curto'):null;
 return {proficiency,hands:handCount,damage,attackBonus,cost:baseCost+(firearm?1:0),load,
   skill:kind==='ranged'?'Pontaria':'Luta',range,calibre,firearm:Boolean(firearm)};
}
export function ammoPack({type,calibre}={}){
 if(!WEAPON_AMMO_TYPES.includes(type)||!WEAPON_AMMO_CALIBRES.includes(calibre))return null;
 const feminine=type==='Flechas'||type==='Balas';
 const suffix=calibre==='Curto'?(feminine?'Curtas':'Curtos'):(feminine?'Grossas':'Grossos');
 const label=type==='Combustível'?calibre:`${suffix}`;
 return {name:`Pacote de ${type} ${label}`, 
   cost:1,load:1,quantity:1,uses:calibre==='Curto'?10:5,category:'Munições'};
}
