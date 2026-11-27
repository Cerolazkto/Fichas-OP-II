# Ficha OP II — v0.1.15

Extensão comunitária **não oficial** para Owlbear Rodeo. Esta versão consolida o novo criador de armas, cards de armas, proteções, consumíveis e itens comuns, além do criador unificado de munições.

**Atualizações principais:**

- **Armas:** criador personalizado com modificações selecionadas antes da compra, cálculo de dano, ataque, custo e carga. Cards recolhidos com dano e Pontaria/Luta visíveis.
- **Proteções:** botão Vestir/Guardar ou Empunhar/Guardar, com trocas automáticas entre itens incompatíveis. Só itens em uso concedem efeitos. Armaduras têm Pontos de Armadura que se gastam; ao zerar, a proteção se perde mediante confirmação. Modificações podem ser compradas antes e depois da proteção.
- **Consumíveis e itens comuns:** cards recolhidos por padrão, controles manuais e notas completas ao expandir.
- **Munições:** criador visual unificado com resumo de disparos, carga, custo e efeito. Preparar flechas Venenosas/Flamejantes fica em seção expansível. **Os cards de munições e reservas existentes no inventário permanecem preservados.**
- **Balas Curtas:** 0 PC por pacote de 10; usam o dano normal da arma.
- **Balas Longas:** 1 PC por pacote de 10; concedem +2 de dano fixo com arma de calibre compatível. Não existe mais a nomenclatura *Balas Grossas*.
- **Cartuchos:** dobro do dano a menos de 4,5 m; normal de 4,5 m a menos de 9 m; metade a partir de 9 m (arredondamento para baixo, antes da RD). Como valor inicial de mesa, pacote de 5 por 1 PC.
- **Foguetes:** lançadores são armas de Fogo Táticas de duas mãos; **10 PC**. Cada foguete custa **3 PC** e é uma munição individual. O lançador precisa ser recarregado após cada disparo: o botão de recarga consome um foguete do inventário, e o botão de disparo marca a arma como descarregada. O alvo principal recebe o dano do ataque; outros seres na explosão fazem Acrobacia e, se passarem, recebem metade do dano; se falharem, dano completo. Inclui aliados na área.
- **Valores de foguete ainda propostos para revisão da mesa:** dano `RA+4d12`, raio de 3 m e Acrobacia DT 10. Estão implementados como valores iniciais; não foram apresentados como decisões definitivamente aprovadas pelo jogador.
- **Flechas universais:** 10 unidades por 1 PC, sem tamanhos obrigatórios, compatíveis com todos os arcos. Podem ser Comuns ou Explosivas (+2 PC por pacote); somente flechas comuns podem ser preparadas com Veneno ou Óleo. **Flechas Explosivas não aceitam qualquer modificação adicional.**

**Backup essencial:** exporte um JSON de todas as fichas antes de atualizar. A chave local permanece `ficha-op2-comunidade/v1` e as reservas antigas são migradas sem apagar saldo de disparos, observações e dados já registrados.

---

## Histórico de funcionalidades da v0.1.14

Extensão comunitária e **não oficial** de fichas de Ordem Paranormal II para Owlbear Rodeo. O catálogo geral e algumas habilidades se baseiam em *Homebrews de Ordem II — Vulcan*, v6, 09/11/2026; outras regras foram definidas especificamente para a mesa. Este projeto não representa publicação oficial de Ordem Paranormal.

## Novidades — v0.1.14

- **Famílias de armas:** Brancas, de Disparo e de Fogo, separadas da classificação Improvisada/Simples/Tática. Armas Brancas também distinguem Corte, Perfuração e Impacto.
- **Novos custos de armas (1 mão / 2 mãos):** Improvisadas 0/0 PC; Simples 2/4 PC; Táticas 5/7 PC. O custo não aumenta automaticamente quando a arma é de fogo. Dano e bônus usam a tabela da mesa.
- **Modificações de armas:** Afiada I/II (1 PC cada, Corte e Perfuração), Maciça (2 PC, Corte e Impacto), Letalidade (2 PC, Perfuração e Impacto), Mira Laser (2 PC, Armas de Fogo Simples e Táticas), Calibre Grosso (3 PC, Armas de Fogo) e Precisão I/II (1 PC cada, Armas de Disparo). A ficha impede combinações incompatíveis. Armas improvisadas não recebem modificações.
- **Críticos:** por padrão RA+RB+base; Calibre Grosso acrescenta RB ao dano comum e mais uma RB ao crítico. Mira Laser também considera crítico quando os dois resultados diferem por exatamente 1 e ambos são ao menos 6; no crítico com Calibre Grosso o dado repetido é sempre o menor.
- **Munições (histórico):** a v0.1.14 introduziu reservas manuais, explosivas e preparação de flechas; **a classificação e os tamanhos de pacotes foram atualizados na v0.1.15**, conforme as regras acima.
- **Potes:** Pote de Óleo (1 PC, 0,5 carga, 4 aplicações) e Pote de Veneno (2 PC, 0,5 carga, 4 aplicações). Preparar flechas consome 1 flecha comum e 1 aplicação do pote. Efeitos e durações são descritos, sem rolagem automática de dano. Envenenar armas de Corte ou Perfuração fica para atualização futura, quando a mecânica de aplicação for definida.
- **Proteções:** adicionadas Jaqueta Reforçada (1 PC, 0,5 carga, 1 Ponto de Armadura), Colete Tático (4 PC, 2 cargas, 3 Pontos de Armadura), Escudo Balístico (4 PC, 3 cargas), Máscara de Gás (2 PC, 0,5 carga) e Traje Hazmat (4 PC, 2 cargas). Mantidos Capacete, Colete à Prova de Balas e Escudo Policial. Os efeitos constam do catálogo, incluindo imunidade química conforme funcionamento adequado.
- **Escudo Balístico:** perdendo o teste oposto com resultado >7, reduz a RB e outros 3 de dano à distância; contra golpes corpo a corpo reduz 2 de dano. Sem bônus passivo de Armadura.
- **Modificações de proteção:** Reforçada (+1 Ponto de Armadura e +0,5 carga; 2 PC), Leve (−0,5 carga, mínimo 0,5; 1 PC), Isolante (RD 3 para Fogo, Frio ou Elétrico, +0,5 carga; 2 PC), Empunhadura Estabilizada (escudo defende com >6; 2 PC) e Amortecedora (RD 2 Impacto, +0,5 carga; 2 PC). **Leve e Reforçada não combinam.**
- **Vocações/perícias:** requisitos de perícia d6 atualizados para Assombrado, Diligente, Explorador, Herborista, Vigia, Fotógrafo, Adestrador, Farmacêutico, Sobrevivente, Herdeiro e Ferreiro. Selecionar uma vocação treina a perícia necessária usando um ponto disponível, se for preciso; Diligente permite escolher sua perícia. Textos de habilidades de perfil, vocações e talentos revisados à luz do PDF, preservando adaptações aprovadas da mesa.
- **Progressão:** pontos iniciais de perícia 4 + faces do dado de Mente na base Vulcan, +6 nos níveis 3, 6 e 9; PV/PD usam 3 pontos de progressão por nível (inclui nível 1) e mostram 15 quadradinhos por linha.
- **Relações:** campo antigo removido de Anotações; textos anteriores migram para uma entrada do verso denominada “Relações anteriores” sem descartar as entradas já criadas.

## O que continua manual

Rolagens de dano, duração das condições e aplicação de RD permanecem sob controle da mesa. Vestir/guardar proteções é feito manualmente pelo botão próprio (incompatibilidades automáticas). O gasto de Pontos de Armadura é registrado manualmente no card: 1 ponto absorve até 10 de dano e, ao zerar, o item é perdido (com confirmação). Os atributos de ataque/dano e modificações adquiridas são mostrados nas notas do item. Munições e aplicações de potes não são consumidas por rolagens de dados. O botão **Recarregar** do lança-foguetes consome intencionalmente uma unidade da reserva de foguetes e exige uma ação de combate na mesa.

## Compatibilidade e backup

O armazenamento local mantém a chave `ficha-op2-comunidade/v1`. Fichas e itens antigos continuam com custos e anotações já gravados; as novas regras afetam compras futuras, sem cobrança retroativa. Modificações e munições novas são incluídas nos backups JSON.

**Antes de atualizar, exporte um backup JSON das fichas!** O conteúdo salvo em `localhost` e em `github.io` não é compartilhado automaticamente entre os dois domínios.

## Testes e desenvolvimento

Requer Node.js 18+ (GitHub Actions usa Node 22):

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

Desenvolvimento local: <http://localhost:5173/> e manifesto <http://localhost:5173/manifest.json>.

## Publicação

O workflow `.github/workflows/deploy-pages.yml` faz testes, build e deploy a cada push para `main`, desde que o repositório esteja com **Settings → Pages → Source: GitHub Actions**. Veja `PUBLICAR_NO_GITHUB.md` para os passos do Windows.

Manifesto público do projeto: <https://cerolazkto.github.io/Fichas-OP-II/manifest.json> (a versão nova só estará disponível depois de publicar no GitHub).
