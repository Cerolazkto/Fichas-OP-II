/** Itens das regras antigas só existem em fichas salvas: os testes os criam do jeito que uma ficha antiga é aberta. */
import {normalizeCharacter} from '../core.js';
export function savedItem(sourceId,extra={}){
 return normalizeCharacter({ruleset:'vulcan',gear:[{id:`salvo-${sourceId}`,quantity:1,sourceId,...extra}]}).gear[0];
}
