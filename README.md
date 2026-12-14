# Nosso Pequeno Universo

Álbum particular de três anos de namoro, com início em **05/12/2023**. A entrada pública apresenta a capa ilustrada. O prólogo, os quatro capítulos anuais, as memórias, o dicionário, a trilha sonora, os sonhos e a carta ficam na área autenticada. O banco começa vazio.

## Executar localmente

Use Node.js 24 LTS e npm. Na raiz do projeto, execute no PowerShell:

```powershell
npm ci
Copy-Item .env.example .env.local
npm run dev
```

Abra **http://localhost:3000**. A capa funciona com o arquivo de ambiente vazio. Para entrar no álbum, configure o Supabase conforme as etapas abaixo e reinicie o servidor de desenvolvimento. Em macOS ou Linux, use `cp .env.example .env.local` para copiar o arquivo.

## Configurar o Supabase

### Projeto hospedado

1. Crie um projeto Supabase dedicado ao álbum. Em **Authentication → Sign In / Providers**, mantenha a autenticação por e-mail e senha, desative **Allow new users to sign up** e mantenha o acesso anônimo desabilitado. Essa configuração do serviço também bloqueia chamadas diretas à API de cadastro. [Configuração do Auth](https://supabase.com/docs/guides/auth/general-configuration)
2. No **SQL Editor**, execute uma vez a migração em [supabase/migrations/20261205000000_album.sql](supabase/migrations/20261205000000_album.sql). Ela cria as tabelas, o bucket privado e as políticas de leitura.
3. Preencha `SUPABASE_URL` com a URL do projeto e `SUPABASE_PUBLISHABLE_KEY` com a **publishable key** do painel **Connect**. A aplicação acessa o banco com as permissões da sessão de cada leitor. A chave administrativa `service_role` e as chaves `sb_secret_…` devem ficar fora da configuração do site.
4. O formulário usa o nome de usuário e a senha exclusivos do álbum. Em **Authentication → Users → Add user → Create new user**, provisione cada conta com o identificador interno `<usuario>@album.invalid` em minúsculas e a senha escolhida para ela. Marque a confirmação de e-mail e copie o UUID. No formulário, digite apenas o nome de usuário.
5. Autorize as contas no SQL Editor. Substitua os dois marcadores pelos UUIDs copiados antes de executar.

```sql
insert into public.album_members (user_id)
values ('<uuid-da-primeira-conta>'), ('<uuid-da-segunda-conta>')
on conflict (user_id) do nothing;
```

Para revogar o acesso, remova a linha correspondente em `album_members`. As próximas leituras no servidor, no banco e no Storage consultarão essa autorização.

### Supabase na própria máquina

Com Docker em execução, use a configuração incluída no repositório:

```sh
npx supabase start
npx supabase status
```

O primeiro início cria o banco local com a migração do álbum. Copie a **Project URL** e a **Publishable key** do ambiente local para `.env.local`. Abra o Studio indicado pelo comando, crie as contas e autorize seus UUIDs como nas etapas 4 e 5. O arquivo `supabase/config.toml` já desativa o cadastro público local. Use `npx supabase stop` para encerrar os serviços. [Desenvolvimento local com Supabase](https://supabase.com/docs/guides/cli/local-development)

## Acrescentar conteúdo

### Do prólogo ao mural de sonhos

O sumário dá acesso ao prólogo, aos quatro capítulos anuais e aos bilhetes de `/album/detalhes`. O preparo confere as 26 fotografias com o inventário em ordem e gera um pacote privado por capítulo em `.album-local/`. A prévia usa o mesmo formulário de usuário e senha do aplicativo. [Abrir, testar e preparar os capítulos localmente](docs/2023-LOCAL.md)

Em um projeto Supabase autorizado, aplique também [a segunda migração](supabase/migrations/20261209000000_folhas.sql) após a migração inicial. Ela acrescenta o tipo de entrada, as dimensões e o caminho da imagem de leitura, preservando as linhas existentes.

Em seguida, aplique [a migração de Pequenos detalhes](supabase/migrations/20261212000000_detalhes.sql) para aceitar a seção `detalhes`. O pacote local dessa seção contém os bilhetes e poemas. A ilustração botânica é pública.

A página privada `/album/trilha-sonora` lê as músicas do pacote `.album-local/trilha-sonora`. Para mudar de faixa, toque no vinil ou selecione o título na lista. Com o teclado, use Tab e as setas. O YouTube só abre quando o link é ativado. O álbum não carrega áudio, vídeo nem reprodutores externos.

Em `/album/sonhos`, toque nas aquarelas para ampliá-las e nos títulos com sinal de mais para abrir os bilhetes. O preparo usa as pinturas locais de `referencias/sonhos/` e separa os arquivos privados em `.album-local/sonhos/`. A seção usa o mesmo acesso protegido das fotografias.

### Carta final

Em `/album/carta`, toque no lacre ou use Enter sobre o envelope. Feche a folha pelo botão ou por Esc. Sem conteúdo, a folha mostra apenas a ilustração e as datas. O texto é carregado da seção privada `carta` de `album_entries`, campo `body`, em texto simples. O preparo local lê `docs/CARTA.txt` em UTF-8 quando disponível e preserva as quebras de linha.

### Demais entradas

Use o Table Editor do Supabase para inserir registros em `album_entries`. Cada linha é um item do álbum. A aplicação ordena os itens por `position` e usa o UUID como desempate.

| Campo | Uso |
| --- | --- |
| `section` | `prologo`, `2023`, `2024`, `2025`, `2026`, `detalhes`, `trilha-sonora`, `sonhos` ou `carta` |
| `position` | Ordem de leitura dentro da seção |
| `title`, `body` | Título e texto pessoal. O corpo preserva as quebras de linha |
| `photo_path`, `photo_alt` | Caminho do objeto dentro do bucket e descrição acessível da fotografia |
| `kind` | Para músicas, use `track`, com o nome em `title` e o artista em `body` |
| `track_url` | Para o vinil, use um link oficial no formato `https://www.youtube.com/watch?v=ID_DO_VIDEO`. Sem link, a página oferece a busca por título e artista |

Após autorização para importar, envie as cópias pelo painel Storage ao bucket **album-privado** e copie o caminho interno para `photo_path`. O limite é de 4 MiB por imagem, nos formatos JPEG, PNG, WebP ou AVIF. A pasta `public/arte` contém as ilustrações da capa, do robô e do ramo de flores. Na prévia, os textos e as fotografias são lidos dos pacotes privados da máquina.

## Organização

```text
src/app/                  Rotas do App Router, ações de login e saída, CSS
src/app/album/            Introdução e páginas de leitura protegidas
src/app/midia/[id]/       Entrega de fotografias mediante sessão e autorização
src/components/entry/     Capa e formulário de entrada
src/components/identity/  Marca, ilustrações de interface, cabeçalho e rodapé
src/components/album/     Sumário, introdução animada, Polaroids e envelope
src/lib/sections.ts       Ordem de leitura e endereços dos capítulos
src/lib/supabase/         Cliente de servidor, autorização e tipos do banco
src/proxy.ts              Renovação de sessão e controle de cache
supabase/                 Configuração local e migração SQL
```

O Next.js valida a sessão com `auth.getUser()` no servidor e exige participação em `album_members`. As políticas de Row Level Security conferem o mesmo vínculo no banco e no Storage. A rota de mídia transmite os bytes com cache privado desativado. O navegador recebe um endereço do próprio site, e as fotos pessoais ficam fora do cache compartilhado do otimizador de imagens. [Autenticação no servidor](https://supabase.com/docs/guides/auth/server-side/nextjs) · [Controle de acesso ao Storage](https://supabase.com/docs/guides/storage/security/access-control)

As fontes Cormorant Garamond, DM Sans e Caveat são servidas localmente. A imagem de capa foi criada com a ferramenta nativa de geração de imagens a partir da direção de arte *álbum de linho azul-marinho, título dourado, rosa bordô presa com fita, lírio branco e papéis de bordas irregulares*. O arquivo final está em [public/arte/capa-do-album.webp](public/arte/capa-do-album.webp).

## Verificações e produção

```sh
npm run lint
npm run typecheck
npm run build
npm start
```

Para conferir o controle de acesso, abra `/album/carta` em uma janela privativa. O navegador deve voltar à tela de entrada. Uma requisição a `/midia/{uuid}` sem sessão deve receber HTTP 401. Com o Supabase configurado, entre com uma conta autorizada, abra o prólogo e a carta, saia e tente reabrir a mesma página protegida.

## Hospedagem na Vercel

Importe o repositório na Vercel, selecione o preset **Next.js**, o diretório raiz do projeto e Node.js 24. Cadastre as mesmas duas variáveis de ambiente usadas localmente nos ambientes que terão acesso ao álbum. A Vercel detecta a instalação por npm e executa o build padrão do Next.js. Registre a URL HTTPS final como **Site URL** no Supabase Auth. Aplique a migração e configure o cadastro e as contas no projeto Supabase usado em produção antes de liberar o acesso. [Next.js na Vercel](https://vercel.com/docs/frameworks/full-stack/nextjs)
