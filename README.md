# Ficha OP II — v0.1.13 · atualização para GitHub Pages

Esta versão preserva o projeto anterior, inclusive armas, vocações, relações e progressão de 3 pontos por nível. Acrescenta pastas hierárquicas e a correção visual do d8.


## Novidades v0.1.13

- **Proteções da mesa:** nova categoria separada dos 73 itens do PDF, com Capacete (+1 armadura), Colete à prova de balas (+2 armadura) e Escudo policial (falha no teste oposto de ataque com resultado **maior que 7**: reduz a RB do dano recebido). Cada equipamento apresenta primeiro uma descrição narrativa, depois sua regra. Os efeitos ficam no campo de observações do inventário. Sem automação de armadura/rolagem.
- **PC/carga das proteções (regra da mesa):** Capacete **1 PC / 1 carga**; Colete à prova de balas **2 PC / 1 carga**; Escudo policial **2 PC / 2 cargas**. Comprar desconta PC e cada item adicionado ocupa sua carga normalmente. Esses valores continuam editáveis no inventário.
- **d8:** ícone ajustado para 28×29 px na ficha e 23×24 px nas miniaturas, com algarismo menor e proporcional aos outros dados.
- **Novo ícone:** folha de papel simples, com canto superior direito dobrado, sem símbolo oficial.
- **Migração:** mantém `STORAGE_KEY` e formato dos backups anteriores; não sobrescreve itens já salvos.

## Alterações efetivamente incluídas

- **PV e PD:** PV máximo = faces máximas de Físico + Atletismo + pontos de progressão + bônus de ocupação anterior, se houver; PD máximo = Emoção + Disciplina + pontos de progressão + bônus de ocupação anterior, se houver. **3 pontos de progressão por nível, incluindo o nível 1**, livremente distribuídos entre PV e PD. No início, Físico d6 e Atletismo d4 dão PV 10; Emoção d6 e Disciplina d4 dão PD 10. Ajustar os dados das perícias atualiza o máximo na ficha. Os valores atuais de fichas existentes não são sobrescritos.
- **Cinco vocações adicionais na base Vulcan:** Assombrado (Chamado), Diligente (Dedicado), Explorador (Vivido), Herborista (Arsenal de Herborista) e Vigia (Inquebrável). Textos e aprimoramentos existentes foram incorporados com base em *ORDEM PARANORMAL II — Teorias e Homebrews* (Static et al.), sem duplicar vocações e sem mudar Terapeuta ou Psicólogo já existentes.
- **Armas pela nova regra da mesa:** Improvisada 1 mão RA+1, 2 mãos RA+2; Simples 1 mão RA+3, 2 mãos RA+4 (+1 ataque); Marcial 1 mão RA+5 (+3 ataque), 2 mãos RA+d12 (+5 ataque). Somente essas três classificações ficam disponíveis. Para armas antigas de exemplo, a nova tabela prevalece sobre o dano mencionado no PDF de referência; efeitos especiais dos exemplos seguem como descrições. Dano +d12 significa um dado adicional. Bônus de ataque não somam ao dano.
- **PC e carga:** o usuário ainda não definiu tabela nova; para conservar as funções de inventário/compras, a base **mantém sugestões da economia anterior** (Improvisada/Simples 0 PC, 1 espaço; Marcial 1 PC, 2 espaços; arma de fogo +1 PC). Depois de adicionar, custo e carga são editáveis na mochila. Não tratar esses valores como uma nova regra oficial da mesa.
- **Verso da ficha — Relações:** botão ↻ Relações (verso), retorno à frente, nome dentro de quadrilátero colorido, cinco bolinhas clicáveis (0–5), descrição textual em linha, opção de cor, adicionar/excluir e subir/descer entradas. Relações ficam em `relationEntries`, salvas junto com o personagem no navegador e exportadas para JSON. O campo de texto antigo `relations` é mantido integralmente e exibido no verso quando preenchido, sem sobrescrever a lista nova.
- **Preservado:** edição recolhível, seletores de perfil, 20 perícias, inventário, armas/munições, 73 itens do catálogo com efeitos, nível de riqueza e PC, pastas, retratos e miniaturas, talentos e aprimoramentos, backup JSON e importação local. A categoria Proteções contém 3 itens da mesa com PC/carga definidos; propriedades especiais gerais permanecem fora do escopo.

## Instalação e testes

Na pasta raiz deste projeto, rode `npm.cmd test` e `npm.cmd run build`. Para desenvolver, use `npm.cmd run dev` e abra `http://localhost:5173/manifest.json` no navegador em que estiver usando o Owlbear, observando as configurações de acesso local. Para publicar uma versão estática, use o conteúdo de `dist/` em um servidor HTTPS e instale o manifesto.

**Importante:** exporte um backup JSON antes de testar. O `STORAGE_KEY` continua `ficha-op2-comunidade/v1`, para manter as fichas antigas. Armas já incluídas em inventários anteriores mantêm suas observações manuais e valores antigos para evitar alterações destrutivas; novas armas seguem o cálculo da v0.1.9.

---

## Histórico e documentação da v0.1.8 (abaixo, para referência)

# Atualização v0.1.8 — prévia para testes no Owlbear

Esta versão reúne a prévia v0.1.7 consolidada com as três últimas alterações:

1. **Editar ficha:** as abas Detalhes, Perícias, Habilidades, Equipamento e Anotações só são exibidas depois de clicar em **Editar ficha**; **Concluir edição** esconde novamente as abas. Ao alternar personagens, volta à consulta.
2. **Detalhes:** os containers não devem mais ultrapassar os limites da página em larguras menores.
3. **Equipamentos Gerais:** descrições detalhadas e efeitos dos 73 itens do PDF Vulcan v6, pp. 40–53, inclusive continuações de página e instruções compartilhadas (granadas, remédios, armadilhas e refeições).

**Atenção:** faça um backup JSON antes de testar. Não remova a pasta anterior; a chave de salvamento local é a mesma e os personagens antigos devem permanecer. Não foram adicionadas proteções.

## Ajustes da v0.1.10

- **PV/PD:** 3 pontos de progressão por nível (inclusive o 1º), livres entre PV e PD. Os pontos já distribuídos em fichas antigas **não são apagados nem reduzidos**; se ultrapassarem o novo orçamento, uma mensagem avisa para revisar.
- **Barras de PV/PD:** todos os pontos são representados por quadradinhos, **10 por linha**, sem o antigo limite de 20 marcadores. Cada quadradinho equivale a exatamente 1 ponto, inclusive em máximos superiores a 20.
- **Relações:** o campo de descrição agora usa texto de várias linhas, com quebra automática e altura que acompanha o conteúdo. A escolha manual de cor foi retirada; a tarja acompanha a cor do perfil da ficha. Os dados salvos anteriormente são preservados.
- **Pastas:** criar, renomear e excluir usam uma janela integrada à interface da extensão; não usam mais pop-ups nativos do navegador. O funcionamento e o formato do backup das pastas permanecem iguais. Personalizações visuais adicionais de pastas ficam para próximas versões.

## Início rápido

```powershell
npm.cmd run dev
```

Depois, abra `http://localhost:5173/manifest.json` no mesmo navegador e atualize o Owlbear. Execute `npm.cmd test` para rodar os testes.

---

# Ficha OP II — v0.1.8 (PRÉVIA DE TESTES) · Vulcan + vocações da mesa

**Extensão não oficial para Owlbear Rodeo**, criada para adaptar apenas **Personagens** e **Equipamento** do PDF *Homebrews de Ordem II — Vulcan*, versão 6, de 09/11/2026 (Paola “Vulcano” Alice). O projeto **não inclui capítulos, fichas, sistemas ou conteúdos de Cenas ou Narrador**, conforme o escopo solicitado.

O visual de três colunas, retrato central e temas de cor (azul Analista, vermelho Executor, verde Vigilante) da v0.1.4 foi preservado e refinado. As 20 perícias fixas foram mantidas; apenas a especialização da Aptidão é editável. Cada teste de perícia rola **dois dados independentes** (perícia + atributo) e soma os resultados.


## Novidades reunidas na prévia v0.1.7

- **Correção do criador de armas:** os seletores de exemplo, tipo, proficiência, empunhadura, arma de fogo e munição agora atualizam o estado; os botões de adicionar e comprar funcionam após selecionar a proficiência. Exemplos do PDF preservam o dano original mesmo quando a classificação escolhida pela mesa diverge da tabela (aviso visível).
- **Pastas de personagens:** criar, renomear, excluir sem apagar os personagens e mover cada ficha pelo seletor **Pasta**. Nomes de pastas e associações com personagens são preservados nos backups JSON.
- **Miniaturas quadradas:** ao enviar um retrato abre um recortador de miniatura com zoom, posicionamento horizontal e vertical. É possível reenquadrar depois. A imagem original continua na ficha; a miniatura quadrada fica na lista de personagens.
- **Ficha principal enriquecida:** os talentos escolhidos e aprimoramentos marcados, inclusive da vocação, aparecem diretamente na ficha; inventário e armas adicionadas também. Barra de Ímpeto do Executor fica dentro do bloco de Ímpeto (5 espaços no nível 1, 7 a partir do nível 3).
- **Visual:** Aptidão alinhada à direita com dado, nome longo distribuído em duas linhas, cabeçalhos em quadriláteros irregulares sem ponta de bandeira, removido “· MUDANÇA DE COR POR PERFIL” e removida a frase sobre Cenas/Narrador no rodapé.
- Proteções continuam de fora. Ações de perfil e efeitos de armas são descritos, não aplicados automaticamente a rolagens.

**Importante:** trata-se de uma prévia consolidada para testes dentro do Owlbear, não uma atualização publicada. Exporte um backup JSON ANTES de testar; a chave do armazenamento local é a mesma da versão anterior.

## Armas (Vulcan v6, pp. 35–38)

- **Apenas armas**: exemplos do capítulo *Armas e Proteções* da Vulcan v6, páginas 35–38. A página 34 marca a seção como WIP, mas as páginas seguintes apresentam nove exemplos de armas e as regras de proficiência, dano, custo, carga, alcance, munição, armas de fogo e coronhada.
- **Seleção sem inventar classificações**: os exemplos informam tipo, dano e alguns efeitos, mas não atribuem proficiência e mãos. O usuário escolhe isso; caso a combinação não corresponda ao dano citado no exemplo, a interface avisa e não permite adicioná-lo como se o cálculo fosse confirmado.
- **Armas personalizadas**: nome livre, tipo, proficiência, mãos, arma de fogo e munição; os valores são calculados pela tabela da Vulcan. Adicionar ao inventário preserva PC; comprar desconta PC.
- **Pacotes de munição**: tipo e calibre configuráveis; pacote de PC 1, carga 1, 10 ataques (Curto) ou 5 ataques (Grosso).
- **Proteções, escudos e propriedades especiais não foram incluídos**: aguardando decisão futura da mesa. Nenhum texto de Cenas/Narrador foi incorporado.
- Esta prévia está disponível para teste, ainda aguardando aprovação visual e funcional.

## Alterações da v0.1.6

- **Nomenclatura correta:** as cinco novas opções são **vocações**, não ocupações. A chave interna `occupation` permanece por compatibilidade com os backups anteriores.
- **Cinco vocações da mesa:** Ferreiro (Segredo do Aço), Adestrador (Parceiro animal com nome editável), Farmacêutico (Arsenal Medicinal), Sobrevivente (Instinto de Sobrevivência) e Herdeiro (Herança). As descrições são as fornecidas pelo usuário; **não foram inventados pré-requisitos ou aprimoramentos**. Seus bônus devem ser administrados pela mesa, não aplicados automaticamente aos testes.
- **Saíram do menu as vocações ainda sem habilidade definida**, marcadas Em desenvolvimento na v0.1.5: Cientista, Figura Religiosa, Técnico de Informática e Trambiqueiro. As vocações com habilidade completa e apenas aprimoramento WIP continuam disponíveis. Se um personagem antigo usava uma das removidas, o ID fica em `retiredVocation` no backup e a ficha pede uma nova seleção sem apagar o personagem.
- **Perfis Vulcan:** novas descrições de Vigilante/Prontidão e Analista/Análise, fornecidas pelo usuário, e Executor/Ímpeto com cinco espaços preenchíveis no nível 1 e sete a partir do nível 3, automaticamente. Ímpeto é consumido por **espaços preenchidos**; as condições das habilidades são descritivas, não automáticas.
- Esta atualização não mexe em Cenas ou Narrador. Fichas antigas no conjunto de regras Static permanecem compatíveis.

## O que já estava na v0.1.5

- **Duas bases de regras na ficha**: novas fichas começam em **Vulcan v6**; fichas criadas em versões anteriores permanecem automaticamente no conjunto **Static et al.** anterior. Alterar a regra em **Detalhes → Regras de criação desta ficha** exige confirmação e não apaga os dados editáveis. A opção pode afetar cálculos sugeridos, e a seleção de ocupação/vocação é limpa quando você troca de base.
- **Criação Vulcan**: atributos começam em d6; 2 pontos iniciais (reduzir a d4 concede 1 adicional); aumento nos níveis 4/7/10. PV e PD começam pelos dados de Físico/Emoção, com 3 pontos adicionais por nível para distribuir. Perícias começam em d4 e contam com o número do dado de Mente para se tornar treinadas (d6); mais 6 pontos nos níveis 3, 6 e 9. Limite inicial recomendado d8.
- **Patamares**: Iniciante (nível 1), Veterano (2 a 4), Elite (5 a 7), Lenda (8 a 10); consulta e sugestões de NR.
- **Vocações**: 23 opções de vocação disponíveis (18 do catálogo Vulcan com habilidade definida + 5 da mesa), com perícias pré-requisito, especialização Aptidão quando exigida e botão **Preparar requisito**. Habilidades e aprimoramentos resumidos, com páginas-fonte. Algumas vocações e aprimoramentos estão **WIP**, sem efeitos inventados.
- **Perfis e talentos**: habilidades iniciais de Analista, Executor e Vigilante segundo Vulcan, mais 19 habilidades de progressão para marcar e aprimorar. Ímpeto e Análise têm controles de marcadores na ficha.
- **Inventário e PC**: 73 nomes distintos de itens de *Equipamento Geral* retirados das tabelas das páginas 39–49. O PDF lista 74 entradas, mas repete **Granada de PEM** nas categorias Eletrônicos e Explosivos; o catálogo mostra uma só. Custo, carga, quantidade, saldo de PC, NR, proficiências e bônus de espaços são editáveis. Quando `Comprar usando PC` é acionado, subtrai custo; `Adicionar ao inventário` não gasta PC. Itens com custo/carga `Varia`, `—` ou `*` permanecem indeterminados, sem inventar números. Carga total soma quantidades; excesso é sinalizado.
- **Relações** entre personagens na aba Anotações.
- **Exportação/importação JSON** preservam as fichas e campos anteriores. Versão de dados exportada: 2; chave de armazenamento local permanece `ficha-op2-comunidade/v1` para compatibilidade.

## O que ainda não está completo

- **Proteções e Propriedades** ainda estão WIP no PDF e não foram incorporadas. As armas das páginas 35–38 foram incorporadas de forma conservadora, com edição livre de classificações não explicitadas.
- Nem todos os itens têm descrição resumida: consulte a página indicada do documento original. Nenhuma regra não documentada foi completada por adivinhação.
- Regras e bônus de talentos/ocupações complexos são apresentados como **referência**, não aplicados automaticamente ao resultado dos dados ou recursos, exceto os cálculos básicos indicados.
- Nenhuma cena, narrador, combate automatizado ou fichas de criaturas foi adicionado.
- **Somente armazenamento local do navegador**, com exportação JSON; ainda não há sincronização entre mestre e jogadores nem importação de outros formatos de playtest. Retratos ficam incorporados ao backup, sujeitos ao espaço do navegador.

## Rodar (Windows / VS Code)

1. Faça um backup JSON das suas fichas da v0.1.4.
2. Pare o servidor anterior com `Ctrl + C` e abra esta pasta no VS Code.
3. Execute:

```powershell
npm.cmd run dev
```

4. No Owlbear, adicione ou atualize a extensão com `http://localhost:5173/manifest.json` e recarregue a página. Não precisa `npm install`: o projeto usa apenas Node.js v18+.

Verificações e build:

```powershell
npm.cmd test
npm.cmd run build
```

## Fontes e créditos

- **Personagens e Equipamento**: *Homebrews de Ordem II — Vulcan*, v6 (09/11/2026), por Paola “Vulcano” Alice, arquivo fornecido para esta adaptação. Partes em desenvolvimento são sinalizadas.
- Base alternativa/compatibilidade: *Ordem Paranormal II — Teorias e Homebrew's* — Static, Ojimo, Portill e Vescose.
- Disposição visual de referência: [op2fichas](https://github.com/bielbarbof/op2fichas), sem distribuir imagens de personagens ou arquivos gráficos de terceiros.

Projeto independente de fã, sem afiliação com os criadores de Ordem Paranormal. Contém código assistido por IA. Não contém o PDF original nem seus retratos/artes.


## v0.1.11 — Pastas hierárquicas e publicação

- Pastas e subpastas com cor independente, expandidas/recolhidas e persistidas.
- Mover fichas entre pastas via seletor ou arrastar/soltar; mover pastas via diálogo ou arrastar/soltar.
- Bloqueio contra mover uma pasta para dentro dela mesma ou de uma descendente.
- Exclusão segura de pasta: subpastas e personagens migram ao nível superior.
- Backups v3 contendo hierarquia, cores e recolhimento. Pastas em backups antigos são migradas automaticamente.
- D8 agora usa um desenho próprio de octaedro, diferente do quadrado usado no d6.
- GitHub Pages com workflow de publicação automática em `.github/workflows/deploy-pages.yml`.

**Como publicar:** veja `PUBLICAR_NO_GITHUB.md`.


## v0.1.12 — Fotógrafo e revisão do d8

- Vocação **Fotógrafo**: **De Olho na Câmera**. Gastando 2 PD em uma investigação, recebe +1d6 em testes de perícia que permitam usar câmera.
- **Evolução** da vocação: gastar 5 PD para fazer um flash que deixa cegos seres em cone de 5 m (Vigor DT 15 evita). Texto fornecido pelo usuário; sem rolagem automática.
- **D8**: ícone em losango sólido, sem traços cruzados, algarismo aumentado na ficha principal e nas perícias.
- **Ícone da extensão**: permanece o ícone independente anterior. O brasão/logotipo oficial não foi incluído no GitHub público: a [Licença da Comunidade de Ordem Paranormal](https://ordemparanormal.com.br/licenca) proíbe uso de marcas/logotipos oficiais em conteúdo distribuído publicamente. Para alterar o ícone oficial seria necessária permissão dos titulares.
- **Preservação**: storage key, inventário, armas, relações, pastas e backups permanecem compatíveis.
