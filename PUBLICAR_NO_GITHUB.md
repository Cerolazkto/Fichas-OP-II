# Atualizar a Ficha OP II para v0.1.14 no GitHub

Repositório: https://github.com/Cerolazkto/Fichas-OP-II

## Antes de substituir os arquivos

1. Abra sua extensão atual, exporte um backup **JSON de todas as fichas** e guarde fora do repositório.
2. Localize no Windows a pasta do repositório que contém `.git` e `package.json`.
3. Abra essa pasta no VS Code e execute `git status`. Se você tiver alterações locais não enviadas, salve-as em um commit ou backup antes de substituir os arquivos.
4. Baixe e extraia `Ficha_OP2_v0.1.14_GITHUB.zip`. Abra a pasta `Ficha_OP2_v0.1.14_GITHUB` extraída e **copie seu conteúdo** para a pasta do seu repositório, confirmando substituição dos arquivos que já existirem. Copie a pasta `.github` também. **Não apague nem substitua a pasta `.git` do repositório.** O ZIP não contém `.git`.

## Testar e publicar

No terminal PowerShell do VS Code, dentro da pasta do repositório:

```powershell
git switch main
git pull origin main
npm.cmd test
npm.cmd run build
git status
git add .
git commit -m "feat: lancar Ficha OP II v0.1.14 com modificacoes e protecoes"
git push origin main
```

**Atenção:** confira `git status` antes de `git add .` se a pasta tiver outros trabalhos em andamento. A atualização não deve incluir backups dos personagens ou qualquer credencial.

## Conferir o deploy

Abra **Actions** no repositório e verifique se o workflow `Publicar Ficha OP II no GitHub Pages` terminou com sucesso. A extensão ficará disponível no mesmo manifesto de sempre:

https://cerolazkto.github.io/Fichas-OP-II/manifest.json

Se o GitHub Pages não estiver configurado, selecione **Settings → Pages → Build and deployment → Source → GitHub Actions** e execute o workflow. Em caso de erro nos testes, não force o push nem omita testes: anote a mensagem para diagnóstico.

O push e o deploy **não foram executados pelo ChatGPT**; precisam ser realizados numa sessão local com acesso autorizado ao seu repositório.
