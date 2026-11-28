import fs from 'node:fs';
import {VULCAN_ITEMS,EQUIPMENT_CATALOG,getEquipmentUseRule,VULCAN_ITEM_EFFECTS} from '../vulcan.js';
const purelyNarrative=new Set(['Corda','Câmera Digital','Celular','Notebook','Isqueiro']);
const high=new Set(['Acessório Reconfortante','Aplicador de Medicamentos','Arpéu','Bandoleira','Binóculos','Brinquedo de Animal','Capa de Chuva','Documentos Falsos','Equipamento de Sobrevivência','Instrumento Musical','Manual de Treinamento de (Perícia)','Óculos Escuros','Paraquedas','Pé de Cabra','Roupa de Camuflagem','Sapatos de Corrida','Trajes Elegantes','Vestes Sagradas']);
const stats={automated:0,partial:0,table:0,narrative:0,pending:0};
function status(item){if(item.name==='Mochila'){stats.automated++;return '✅ Automatizado (nesta prévia)';}if(['Máscara de Gás','Traje Hazmat'].includes(item.name)){stats.table++;return '⚙️ Regras da mesa substituem esta entrada';}if(getEquipmentUseRule(item)){stats.partial++;return '🟠 Parcial: usos/carga controlados';}if(purelyNarrative.has(item.name)){stats.narrative++;return '📖 Uso narrativo (sem automação)';}stats.pending++;return '🔴 Efeito ainda manual';}
const lines=[
 '# Auditoria dos equipamentos — Ficha OP II v0.1.16 (rascunho)',
 '',
 '**Base:** “Homebrews de ORDEM II — VULCAN”, v6 de 09/11/2026, páginas 33 e 40–53, comparado aos arquivos `vulcan.js`, `equipment.js`, `core.js`, `app.js`, `gm-inventory.js` e `gm-view.js` deste pacote.',
 '',
 '## Critério de auditoria',
 '',
 '- **Automatizado:** altera dados relevantes da ficha e do NPC, com estados, persistência e testes.',
 '- **Parcial:** gasto, usos, carga ou quantidade funcionam, mas o bônus/dano/condição associado não é aplicado automaticamente.',
 '- **Regras da mesa:** versão do equipamento que substitui o texto de referência; o efeito ativo é exibido e contabilizado onde apropriado.',
 '- **Uso narrativo:** o equipamento é registrado com descrição, mas sua utilização depende de interpretação e não requer motor específico de ficha.',
 '- **Efeito manual:** existe uma regra numérica, bônus condicional, ação/estado ou interação de cena sem automação específica.',
 '',
 'A ausência de automação de um efeito situacional **não significa** que a regra esteja incorreta: significa que a extensão ainda não sabe quando se aplica. Por segurança, não somamos bônus a toda rolagem indiscriminadamente.',
 '',
 '## Correção concluída neste rascunho',
 '',
 '- **Mochila:** 0 espaços próprios, +4 espaços vestida, +8 se aprimorada por +1 PC; só uma vestida conta; gastos/PC do personagem atualizados; NPC recebe o mesmo controle, sem criar riqueza para NPC.',
 '- O personagem recebe aviso automático de excesso de carga quando guarda a mochila e ultrapassa a capacidade.',
 '- Os dados antigos de inventário continuam sendo normalizados; uma Mochila antiga entra guardada até o jogador vesti-la.',
 '',
 '## Principais pendências a desenvolver',
 '',
 '### Prioridade alta — estados e bônus úteis para a ficha',
 '',
 [...high].sort((a,b)=>a.localeCompare(b,'pt-BR')).map(n=>`- **${n}** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).`).join('\n'),
 '',
 '### Prioridade média — consumo com aplicação do efeito',
 '',
 '- Consumíveis e medicamentos já debitam quantidade/usos, mas o item **não cura PV/PD sozinho**, não altera estado/condição nem lança testes condicionais; isso precisa de um fluxo explícito de “usar em alvo”.',
 '- Granadas, minas e explosivos já podem ser consumidos, mas a área, dano e resistência de cada alvo ainda dependem do mestre/Owlbear.',
 '- Alarme, Radar, Drone, bloqueador, óculos de visão noturna e semelhantes têm descrições, mas não aplicam automaticamente visibilidade, alcance ou condições na cena.',
 '- **Bandoleira:** ainda não existe a seleção dos até três itens de espaço 1 que passam a contar como empunhados enquanto ela é vestida.',
 '- **Aplicador de Medicamentos:** ainda não existe gerência das três doses internas nem aplicação rápida por rodada.',
 '',
 '### Regras de mesa que não devem ser sobrescritas pelo PDF',
 '',
 '- **Máscara de Gás e Traje Hazmat:** o catálogo ativo de Proteções usa os efeitos acordados para a mesa, não as versões de Equipamentos Operacionais do PDF.',
 '- Para armaduras/escudos, permanecem os Pontos de Armadura, dano absorvido, vestir/guardar, RD e conflitos aprovados anteriormente.',
 '',
 '## Comparação completa dos 73 itens distintos',
 '',
 'O PDF inclui “Granada de PEM” tanto na tabela de Eletrônicos quanto na de Explosivos. Essa repetição explica por que o cabeçalho da seção indica 74 entradas, enquanto o aplicativo tem 73 nomes distintos; **não foi detectado um item ausente por essa contagem**.',
 ''
];
for(const category of [...new Set(VULCAN_ITEMS.map(i=>i.category))]){
 lines.push('### '+category,'','| Equipamento | Estado atual | Observação |','|---|---|---|');
 for(const item of VULCAN_ITEMS.filter(i=>i.category===category)){
  const s=status(item);
  let note='';
  if(item.name==='Mochila')note='4/8 espaços, vestir/guardar, custo +1 PC ao aprimorar.';
  else if(['Máscara de Gás','Traje Hazmat'].includes(item.name))note='Entrada substituída por versão de Proteções aprovada pela mesa.';
  else if(getEquipmentUseRule(item))note=getEquipmentUseRule(item).decreasingLoad?'Usos e redução de carga funcionam; aplicação do efeito ainda é manual.':'Uso/estoque funciona; efeito do uso ainda é manual.';
  else if(high.has(item.name))note='Bônus/equipamento contextual ainda sem ativação automática.';
  else if(purelyNarrative.has(item.name))note='Descrição e carga disponíveis; depende de uso narrativo.';
  else note='Regra disponível na descrição; efeito depende de ação/teste/cena manual.';
  lines.push(`| ${item.name} | ${s} | ${note} |`);
 }
 lines.push('');
}
lines.splice(lines.indexOf('## Comparação completa dos 73 itens distintos'),0,
 `## Contagem verificada`, '', `- Automatizado nesta prévia: **${stats.automated}**.`, `- Parcial, com usos/estoque controlados: **${stats.partial}**.`, `- Entradas substituídas pelas regras da mesa: **${stats.table}**.`, `- Narrativos, sem automação específica: **${stats.narrative}**.`, `- Efeitos situacionais ainda manuais: **${stats.pending}**.`, '');
fs.writeFileSync(new URL('../AUDITORIA_EFEITOS_EQUIPAMENTOS_v0.1.16.md',import.meta.url),lines.join('\n'),'utf8');
console.log(stats, 'total',Object.values(stats).reduce((a,b)=>a+b,0));
