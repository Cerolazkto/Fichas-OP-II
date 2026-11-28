# ATENÇÃO: v0.1.16 é rascunho. NÃO PUBLICAR ANTES DE TESTAR EM UMA SALA OWLBEAR REAL.

Consulte `LEIA_RASCUNHO_v0.1.16.txt` para os testes novos. As instruções históricas abaixo pertencem à publicação da v0.1.15.

---

# Publicar a Ficha OP II v0.1.15 no GitHub

Repositório: https://github.com/Cerolazkto/Fichas-OP-II  
Manifesto que não muda de endereço: https://cerolazkto.github.io/Fichas-OP-II/manifest.json

**Este ZIP foi criado e testado aqui, mas o push ao GitHub NÃO foi efetuado**, porque esta sessão não tem acesso autenticado ao repositório e não consegue alcançar o servidor GitHub. Para colocar a atualização no ar, faça a publicação local no Windows.

## 1. Preservar fichas e alterações locais

Antes de qualquer mudança, abra a extensão em uso e escolha **Exportar JSON** de todas as fichas. Guarde esse arquivo fora do repositório.

No terminal PowerShell do VS Code, dentro de `C:\Users\Leonardo\Documents\GitHub\Fichas-OP-II`:

```powershell
git status
git switch main
git pull --ff-only origin main
```

Se houver alterações suas ainda não salvas, não descarte nada: faça commit, stash ou backup antes de prosseguir. Se o `pull` não funcionar, resolva a situação antes de substituir arquivos.

## 2. Atualizar o código

Extraia o ZIP **Ficha_OPII_v0.1.15_COMPLETA_PARA_GITHUB.zip**. Entre na pasta extraída `Ficha_OPII_v0.1.15_COMPLETA_PARA_GITHUB` e copie **os arquivos e a pasta `.github`** para a raiz do seu repositório local. Confirme a substituição dos arquivos antigos. **Não apague nem substitua a pasta `.git`.** O ZIP não contém `.git` nem dados privados de personagem.

## 3. Testar e publicar

No mesmo terminal:

```powershell
npm.cmd test
npm.cmd run build
npm.cmd run dev
```

Confira a extensão no navegador em `http://localhost:5173/`. Se estiver tudo certo, pare o servidor com `Ctrl+C` e execute:

```powershell
git status
git add -A
git diff --cached --stat
git commit -m "feat: publicar Ficha OP II v0.1.15 com municoes e equipamentos"
git push origin main
```

**Revise o `git status` e o `git diff --cached --stat` antes do commit** para evitar incluir backups JSON, senhas, tokens ou arquivos que não pertencem à extensão. Se algum teste falhar, corrija o problema antes de publicar.

## 4. Verificar GitHub Pages

Depois do push, abra o repositório → **Actions** e verifique o workflow **Publicar Ficha OP II no GitHub Pages**. Se ainda não estiver configurado, use **Settings → Pages → Source → GitHub Actions**.

O endereço público do manifesto continua exatamente o mesmo. Não será preciso reinstalar a extensão no Owlbear Rodeo; basta aguardar o site publicar a versão nova.

**Atenção às regras de mesa:** o dano RA+4d12, raio de 3 m e teste de Acrobacia DT 10 dos Foguetes continuam sendo valores sugeridos; e o pacote de Cartuchos a 1 PC/5 disparos ainda é uma proposta de balanceamento, não uma aprovação explícita.
