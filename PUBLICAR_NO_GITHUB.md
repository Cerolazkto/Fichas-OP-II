# Ficha OP II — publicar a extensão no GitHub Pages

Este projeto inclui a publicação **automática** com GitHub Actions. Depois da primeira configuração, cada `git push` na branch `main` executa os testes e atualiza o mesmo endereço público da extensão.

## Primeira publicação (Windows / VS Code)

1. Antes de instalar a versão online, abra a versão antiga e clique em **Exportar JSON**. O armazenamento de `localhost` não é automaticamente transferido para o endereço `github.io`.
2. Entre em https://github.com/new e crie um repositório **público**. Não marque as opções de criar README ou `.gitignore`, pois estes arquivos já estão no projeto.
3. Extraia este ZIP, abra **a pasta interna do projeto** no VS Code e execute os comandos abaixo no terminal. Troque `USUARIO` e `REPOSITORIO` pelos dados verdadeiros do GitHub:

   ```powershell
   git init
   git add .
   git commit -m "feat: Ficha OP II v0.1.11 — pastas aninhadas e d8"
   git branch -M main
   git remote add origin https://github.com/USUARIO/REPOSITORIO.git
   git push -u origin main
   ```

4. No repositório, abra **Settings → Pages → Build and deployment → Source → GitHub Actions**. Salve a seleção.
5. Abra a aba **Actions** e execute (ou reexecute, caso o primeiro push tenha ocorrido antes da configuração) o workflow **Publicar Ficha OP II no GitHub Pages**. Aguarde o status verde.
6. O endereço do manifesto geralmente será:

   `https://USUARIO.github.io/REPOSITORIO/manifest.json`

   No Owlbear Rodeo, adicione a extensão usando **esse endereço do manifesto** (não o endereço do repositório de código).
7. Abra a extensão hospedada e use **Importar JSON** para recuperar as fichas que estavam na versão local.

## Próximas atualizações

Edite os arquivos da mesma pasta e, após testar, execute:

```powershell
npm.cmd test
npm.cmd run build
git add .
git commit -m "feat: atualizar Ficha OP II"
git push
```

O workflow publica automaticamente a atualização em GitHub Pages sem trocar o endereço do manifesto. Abra novamente o popover do Owlbear para obter os arquivos mais recentes.

## Cuidados

- O repositório é público e contém apenas o código da extensão. **Não** envie backups JSON de personagens, tokens, senhas ou credenciais para o GitHub.
- Os dados das fichas são salvos no navegador (`localStorage`) e não são sincronizados com o GitHub. Backups JSON continuam importantes.
- Se o nome do repositório for `USUARIO.github.io`, a URL do manifesto será `https://USUARIO.github.io/manifest.json`.
- Não execute `scripts/pages-manifest.mjs` localmente sem a variável de ambiente `GITHUB_REPOSITORY`: ele foi criado para o GitHub Actions.

## Testar localmente antes de publicar

Na pasta com `package.json`, execute:

```powershell
npm.cmd test
npm.cmd run dev
```

Abra `http://localhost:5173/` para visualizar a ficha. O manifesto de teste está em `http://localhost:5173/manifest.json`.

## Recursos da versão 0.1.11

- Subpastas de múltiplos níveis, com hierarquia visível e opção de criar subpastas diretamente.
- Cores independentes para as pastas, sem alterar as cores das fichas.
- Abrir/fechar pastas para exibir apenas o ícone e o nome; o estado é salvo.
- Arrastar fichas e pastas para reorganizá-las. Alternativas por menu de movimentação disponíveis.
- Excluir pastas mantendo personagens e subpastas, promovidos ao nível imediatamente superior.
- Migração dos backups antigos com pastas simples. O backup novo preserva IDs, hierarquia, cor e recolhimento.
- Desenho próprio do d8, diferente do d6.


## Atualizar o repositório existente para v0.1.13

Como já existe um repositório publicado, **não execute `git init` de novo na pasta extraída**. Mantenha a pasta local que foi enviada ao GitHub e copie os arquivos do ZIP desta versão sobre ela (exceto a pasta `dist/`, que será gerada automaticamente). Não apague a pasta `.git`. Então rode:

```powershell
npm.cmd test
npm.cmd run build
git status
git add .
git commit -m "feat: proteções, ícone de papel e d8 ajustado na v0.1.13"
git push origin main
```

No GitHub, abra **Actions** e confirme a execução verde. O manifesto continua em `https://cerolazkto.github.io/Fichas-OP-II/manifest.json`. Faça backup JSON antes de atualizar. O ícone oficial não foi incluído no pacote público por restrição da Licença da Comunidade.
