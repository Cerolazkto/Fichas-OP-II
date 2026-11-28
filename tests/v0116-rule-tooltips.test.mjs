import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';

const app = await readFile(new URL('../app.js', import.meta.url), 'utf8');

test('v0.1.16: tooltip de atributos contém a regra aprovada', () => {
  const rule = 'Cada atributo começa em d6, com mais 2 pontos para distribuir; pode reduzir um d6 a d4 para ganhar 1 ponto; aumentos nos níveis 4, 7 e 10.';
  assert.ok(app.includes('rulesNote(`' + rule + '`)'));
  assert.doesNotMatch(app, /Vulcan: d6 inicial em cada atributo, 2 pontos para distribuir/);
});

test('v0.1.16: tooltip de perícias contém progressão, limites e rolagem de dois dados', () => {
  const rule = 'No nível 1, você recebe 4 + o valor máximo do dado de Mente pontos de treinamento; nos níveis 3, 6 e 9, recebe +6 pontos de treinamento/habilidade. Perícias começam em d4 e o limite inicial é d8. Ao testar uma perícia, a extensão soma o resultado de dois dados: perícia + atributo.';
  assert.ok(app.includes('rulesNote(`' + rule + '`)'));
  assert.doesNotMatch(app, /Regras da mesa: no nível 1, você recebe 4 \+ o valor máximo do dado de Mente/);
  assert.doesNotMatch(app, /Um teste de perícia soma o resultado de dois dados: treinamento da perícia \+ atributo-base/);
});

test('v0.1.16: regras Vulcan não ficam repetidas nos painéis de edição', () => {
  assert.match(app, /\$\{c\.ruleset==='vulcan'\?'':`<p class="hint">Static:/);
});
