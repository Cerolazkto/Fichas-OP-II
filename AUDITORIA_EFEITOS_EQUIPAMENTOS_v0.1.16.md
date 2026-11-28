# Auditoria dos equipamentos — Ficha OP II v0.1.16 (rascunho)

**Base:** “Homebrews de ORDEM II — VULCAN”, v6 de 09/11/2026, páginas 33 e 40–53, comparado aos arquivos `vulcan.js`, `equipment.js`, `core.js`, `app.js`, `gm-inventory.js` e `gm-view.js` deste pacote.

## Critério de auditoria

- **Automatizado:** altera dados relevantes da ficha e do NPC, com estados, persistência e testes.
- **Parcial:** gasto, usos, carga ou quantidade funcionam, mas o bônus/dano/condição associado não é aplicado automaticamente.
- **Regras da mesa:** versão do equipamento que substitui o texto de referência; o efeito ativo é exibido e contabilizado onde apropriado.
- **Uso narrativo:** o equipamento é registrado com descrição, mas sua utilização depende de interpretação e não requer motor específico de ficha.
- **Efeito manual:** existe uma regra numérica, bônus condicional, ação/estado ou interação de cena sem automação específica.

A ausência de automação de um efeito situacional **não significa** que a regra esteja incorreta: significa que a extensão ainda não sabe quando se aplica. Por segurança, não somamos bônus a toda rolagem indiscriminadamente.

## Correção concluída neste rascunho

- **Mochila:** 0 espaços próprios, +4 espaços vestida, +8 se aprimorada por +1 PC; só uma vestida conta; gastos/PC do personagem atualizados; NPC recebe o mesmo controle, sem criar riqueza para NPC.
- O personagem recebe aviso automático de excesso de carga quando guarda a mochila e ultrapassa a capacidade.
- Os dados antigos de inventário continuam sendo normalizados; uma Mochila antiga entra guardada até o jogador vesti-la.

## Principais pendências a desenvolver

### Prioridade alta — estados e bônus úteis para a ficha

- **Acessório Reconfortante** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Aplicador de Medicamentos** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Arpéu** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Bandoleira** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Binóculos** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Brinquedo de Animal** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Capa de Chuva** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Documentos Falsos** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Equipamento de Sobrevivência** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Instrumento Musical** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Manual de Treinamento de (Perícia)** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Óculos Escuros** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Paraquedas** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Pé de Cabra** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Roupa de Camuflagem** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Sapatos de Corrida** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Trajes Elegantes** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).
- **Vestes Sagradas** — efeito já está na descrição, mas ainda depende de aplicação manual (ou de um controle de uso/empunhadura adequado).

### Prioridade média — consumo com aplicação do efeito

- Consumíveis e medicamentos já debitam quantidade/usos, mas o item **não cura PV/PD sozinho**, não altera estado/condição nem lança testes condicionais; isso precisa de um fluxo explícito de “usar em alvo”.
- Granadas, minas e explosivos já podem ser consumidos, mas a área, dano e resistência de cada alvo ainda dependem do mestre/Owlbear.
- Alarme, Radar, Drone, bloqueador, óculos de visão noturna e semelhantes têm descrições, mas não aplicam automaticamente visibilidade, alcance ou condições na cena.
- **Bandoleira:** ainda não existe a seleção dos até três itens de espaço 1 que passam a contar como empunhados enquanto ela é vestida.
- **Aplicador de Medicamentos:** ainda não existe gerência das três doses internas nem aplicação rápida por rodada.

### Regras de mesa que não devem ser sobrescritas pelo PDF

- **Máscara de Gás e Traje Hazmat:** o catálogo ativo de Proteções usa os efeitos acordados para a mesa, não as versões de Equipamentos Operacionais do PDF.
- Para armaduras/escudos, permanecem os Pontos de Armadura, dano absorvido, vestir/guardar, RD e conflitos aprovados anteriormente.

## Contagem verificada

- Automatizado nesta prévia: **1**.
- Parcial, com usos/estoque controlados: **25**.
- Entradas substituídas pelas regras da mesa: **2**.
- Narrativos, sem automação específica: **5**.
- Efeitos situacionais ainda manuais: **40**.

## Comparação completa dos 73 itens distintos

O PDF inclui “Granada de PEM” tanto na tabela de Eletrônicos quanto na de Explosivos. Essa repetição explica por que o cabeçalho da seção indica 74 entradas, enquanto o aplicativo tem 73 nomes distintos; **não foi detectado um item ausente por essa contagem**.

### Consumíveis

| Equipamento | Estado atual | Observação |
|---|---|---|
| Cafeína | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Garrafa de Álcool | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Gazua | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Incenso | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Kit de Análise de Evidências | 🟠 Parcial: usos/carga controlados | Usos e redução de carga funcionam; aplicação do efeito ainda é manual. |
| Kit de Fabricação | 🟠 Parcial: usos/carga controlados | Usos e redução de carga funcionam; aplicação do efeito ainda é manual. |
| Maço de Cigarro | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Refeição Nutritiva | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Refeição Rápida | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Refeição Saborosa | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |

### Eletrônicos

| Equipamento | Estado atual | Observação |
|---|---|---|
| Alarme de Movimento | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Aparelho Hacker | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Bloqueador de Sinal | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Câmera Digital | 📖 Uso narrativo (sem automação) | Descrição e carga disponíveis; depende de uso narrativo. |
| Celular | 📖 Uso narrativo (sem automação) | Descrição e carga disponíveis; depende de uso narrativo. |
| Drone | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Equipamento de Escuta | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Granada de PEM | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Lanterna | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Leitor EMF | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Notebook | 📖 Uso narrativo (sem automação) | Descrição e carga disponíveis; depende de uso narrativo. |
| Óculos de Visão Noturna | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Ponto Espião | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Radar | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Rádio Portátil | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |

### Explosivos

| Equipamento | Estado atual | Observação |
|---|---|---|
| Galão Vermelho | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Granada de Atordoamento | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Granada de Borracha | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Granada de Fragmentação | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Granada de Gás Lacrimogêneo | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Granada de Gás Sonífero | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Granada Incendiária | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Granada de Fumaça | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Mina Antipessoal | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |

### Medicamentos

| Equipamento | Estado atual | Observação |
|---|---|---|
| Kit de Primeiros Socorros | 🟠 Parcial: usos/carga controlados | Usos e redução de carga funcionam; aplicação do efeito ainda é manual. |
| Anestesia | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Antibiótico | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Calmante | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Cicatrizante | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |
| Estimulante | 🟠 Parcial: usos/carga controlados | Uso/estoque funciona; efeito do uso ainda é manual. |

### Operacionais

| Equipamento | Estado atual | Observação |
|---|---|---|
| Acessório Reconfortante | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Algemas | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Animal Adestrado | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Aplicador de Medicamentos | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Arpéu | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Bandoleira | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Binóculos | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Brinquedo de Animal | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Capa de Chuva | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Corda | 📖 Uso narrativo (sem automação) | Descrição e carga disponíveis; depende de uso narrativo. |
| Documentos Falsos | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Equipamento de Sobrevivência | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Fita de Isolamento Policial | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Granada Falsa | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Instrumento Musical | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Isqueiro | 📖 Uso narrativo (sem automação) | Descrição e carga disponíveis; depende de uso narrativo. |
| Manual de Treinamento de (Perícia) | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Máscara de Gás | ⚙️ Regras da mesa substituem esta entrada | Entrada substituída por versão de Proteções aprovada pela mesa. |
| Mochila | ✅ Automatizado (nesta prévia) | 4/8 espaços, vestir/guardar, custo +1 PC ao aprimorar. |
| Óculos Escuros | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Paraquedas | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Pé de Cabra | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Pistola Sinalizadora | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Roupa de Camuflagem | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Sapatos de Corrida | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Trajes Elegantes | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Traje Hazmat | ⚙️ Regras da mesa substituem esta entrada | Entrada substituída por versão de Proteções aprovada pela mesa. |
| Vestes Sagradas | 🔴 Efeito ainda manual | Bônus/equipamento contextual ainda sem ativação automática. |
| Arame Farpado | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Armadilha de Urso | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Armadilha de Descarga Elétrica | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Armadilha de Rede | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
| Armadilha de Fosso Camuflado | 🔴 Efeito ainda manual | Regra disponível na descrição; efeito depende de ação/teste/cena manual. |
