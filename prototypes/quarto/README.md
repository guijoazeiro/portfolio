# Quarto 3D

Protótipo independente em Three.js, React e Vite. A aplicação Next.js do portfólio continua na raiz do repositório.

## Prévia local

Na raiz do repositório, execute

```sh
cd prototypes/quarto
npm ci
npm run dev -- --host 127.0.0.1 --port 4179
```

Abra o [quarto](http://127.0.0.1:4179/) e use **Dia** e **Noite** para comparar a iluminação. Arraste para girar a câmera. Com a cena em foco, use as setas para girar, `+` e `-` para ajustar o zoom e `0` para restaurar a vista.

## Chutar a bola

Na vista geral, clique ou toque na bola para um chute baixo. Arraste na direção desejada e solte para controlar a força. Arraste mais longe para levantar a bola e ver a trajetória pontilhada. Pressione `Esc` antes de soltar para cancelar a mira.

Arraste da bola até um alvo e solte quando o círculo ficar dourado. A mira ajusta o arco, mas os móveis podem bloquear o chute. Com a cena em foco, também dá para usar o teclado.

- `B` chuta baixo. `Shift+B` chuta alto, mirando a garrafa enquanto ela estiver no lugar. Ela pode tombar sobre o tampo ou cair no chão.
- `1`, `2` e `3` miram, da esquerda para a direita, nas capas dos Racionais MC’s, do Jay-Z e do Westside Gunn. Elas caem individualmente com a arte para cima e voltam à prateleira ao abrir a estante ou guardar o vinil.
- `4` mira no quadro do Pelé. O impacto faz a moldura cair sobre a cama e balança de leve o vaso da janela.
- `5` mira no vaso pendurado. O golpe direto dá um balanço mais forte. As cordas continuam presas ao suporte e as folhas acompanham o movimento.
- `R` ou o botão de reposição no canto inferior direito devolve a bola e os objetos às posições iniciais, mesmo durante uma queda.

## Explorar o setup

Clique ou toque na mesa, nos monitores ou no marcador acima do monitor central. Com a cena em foco, `Enter` também leva à mesa. Arrastar sobre a mesa na vista geral continua girando o quarto.

Na cadeira, arraste ou use as setas para olhar ao redor. Em telas verticais, arraste para os lados para ver os outros monitores. Use a roda do mouse, dois dedos ou os botões para ajustar o zoom. A tecla `0` centraliza a vista da mesa.

Use `Esc` ou **Voltar ao quarto** para recuperar o enquadramento e o zoom anteriores. A iluminação escolhida permanece ativa. A câmera pula a transição quando a preferência de movimento reduzido está ligada no sistema.

### Stack no monitor esquerdo

Na mesa, clique no monitor esquerdo, selecione **Stack** ou pressione `S` com a cena em foco. O explorador abre em `backend/node.js`. Em telas estreitas, use **Arquivos** para acessar as pastas. A lupa busca por tecnologia, arquivo ou pasta.

Clique nas pastas para expandir ou recolher. Com o foco na lista, use ↑ e ↓ para navegar, ← e → para fechar e abrir pastas e `Enter` para selecionar um arquivo. As setas no topo do editor percorrem toda a stack. `Esc` volta à mesa e mantém a seleção até recarregar a página.

As tecnologias vêm de [stackTechnologies](../../constants/constants.ts). Os arquivos exibem exemplos ilustrativos, sem execução. As referências de cada tecnologia vêm das experiências e projetos públicos em [messages/pt.json](../../messages/pt.json).

### Portfólio no monitor central

Clique no monitor do meio, selecione **Portfólio** ou pressione `P` com a cena em foco. A primeira visita abre **Experiências**, com a empresa mais recente expandida. Clique no nome de uma empresa para ver ou recolher os detalhes. Em **Projetos**, cada item mostra a descrição, as tecnologias e um link para o repositório no GitHub.

Com uma aba em foco, use ← e → para alternar entre os arquivos. Use `Esc` ou **Voltar à mesa** para sair. A última aba e a experiência selecionada ficam salvas até recarregar a página. Os textos vêm de [messages/pt.json](../../messages/pt.json) e as marcas das empresas de [public/experience](../../public/experience).

### Terminal no monitor direito

Na mesa, clique no monitor da direita, selecione **Terminal** ou pressione `Enter` com a cena em foco. A câmera se alinha à tela e o teclado passa a controlar o terminal. Use `Enter` para enviar e ↑ e ↓ para percorrer os comandos anteriores.

O terminal simula o Zsh no navegador e usa os textos de [messages/pt.json](../../messages/pt.json) do portfólio. Os comandos `ajuda`/`help`, `sobre`/`about`, `./status.sh` e `limpar`/`clear` atuam no próprio terminal. Três comandos também movem a câmera após pressionar `Enter`.

- `experiencias` abre a aba **Experiências** no monitor central e lista empresas e períodos no terminal. O comando também aceita `experiências`, `experience` e `experiences`.
- `projetos` ou `projects` abre a aba **Projetos** no monitor central.
- `habilidades` ou `skills` abre a **Stack** no monitor esquerdo e mantém o arquivo selecionado.

O histórico guarda o comando e a resposta. Para voltar ao terminal a partir de outro monitor, pressione `Esc` e depois `Enter` com a mesa em foco.

Use `Esc` ou **Voltar à mesa** para sair do terminal. O monitor mantém a última saída e a sessão fica disponível até recarregar a página. Outro `Esc` volta ao quarto.

## Explorar os discos

Clique ou toque na estante, no toca-discos ou no marcador acima das capas. Com a cena em foco, `V` também aproxima a câmera. Passe o mouse sobre uma capa para destacá-la. Clique ou toque para selecionar o álbum e ver o título e o artista. As setas ← e → e os botões na parte inferior percorrem os três álbuns.

O vinil sai pela lateral da capa escolhida e desce até o prato. Ao trocar de álbum, o disco anterior volta para a capa. Se você mudar de ideia durante a animação, vale a última escolha. Com movimento reduzido, a troca é imediata.

Quando o vinil encaixa, o prato acelera até 33⅓ RPM. O braço sai do suporte e abaixa a agulha no primeiro sulco. Na troca, o braço volta ao suporte e o prato para antes da retirada do disco. Abra a [vista de perto](http://127.0.0.1:4179/?foco=vitrola) para acompanhar o movimento com o álbum dos Racionais.

Use `Esc` ou **Voltar ao quarto** para retornar à vista anterior. O vinil continua girando na vista geral. Com movimento reduzido, a agulha vai direto para a posição final e o disco fica parado.

Para encerrar a reprodução, clique em **■** ao lado do título do álbum ou abra o alto-falante em qualquer vista e escolha **Parar e guardar o disco**. O som para, o braço volta ao suporte e o vinil desliza para a própria capa. Você pode interromper uma troca ou escolher outro álbum durante a devolução. Ao tocar de novo, a faixa começa do início, com o volume e o arquivo local que você escolheu.

### Música

Ao escolher um álbum, o navegador prepara o áudio. A música entra quando a agulha toca o primeiro sulco e continua em loop enquanto você explora o quarto. Quando o braço sobe para a troca, o som para. Se você abriu um link direto para o toca-discos, clique em **Ativar som**.

O botão de alto-falante ao lado de **Dia** e **Noite** mostra a faixa atual e permite ajustar o volume ou silenciar. **Escolher arquivo local** substitui a faixa daquele álbum até a página ser recarregada. O arquivo fica no dispositivo. Use **Voltar à faixa padrão** para desfazer a troca.

Na prévia com `npm run dev`, cada álbum pode usar um MP3 da sua biblioteca automaticamente. A configuração fica em `.env.development.local`, ignorado pelo Git, dentro de `prototypes/quarto`. Para configurar em outro computador, ajuste os nomes dos arquivos e a pasta no exemplo abaixo.

```dotenv
QUARTO_MUSIC_DIR="privado/mp3"
QUARTO_RACIONAIS_FILE="racionais.mp3"
QUARTO_RACIONAIS_TITLE="Jorge da Capadócia"
QUARTO_JAY_Z_FILE="jay-z.mp3"
QUARTO_JAY_Z_TITLE="Dead Presidents II"
QUARTO_WESTSIDE_GUNN_FILE="westside-gunn.mp3"
QUARTO_WESTSIDE_GUNN_TITLE="327"
```

O servidor de desenvolvimento lê apenas os arquivos configurados, em acessos do próprio computador por `127.0.0.1`, `localhost` ou `[::1]`. Se um MP3 estiver ausente ou não puder ser decodificado, essa prévia usa o instrumental daquele álbum.

### Vercel com Blob privado

O projeto do quarto usa Node.js 22 ou superior. O envio do áudio é separado do deploy. Os MP3 ficam em `privado/mp3/`, fora do Git. O comando de envio converte as faixas em HLS e grava só as playlists, os trechos e os arquivos de inicialização no Blob privado. Use gravações autorizadas para publicação.

1. Na Vercel, use um projeto para o quarto com **Root Directory** em `prototypes/quarto`. Mantenha habilitado o acesso aos arquivos fora dessa pasta durante o build. O quarto importa textos, logos e a stack da raiz do repositório. O projeto Next.js da raiz continua independente.
2. No projeto do quarto, abra **Storage → Create Storage → Blob** e escolha **Private**. Conecte o mesmo armazenamento aos ambientes de desenvolvimento e produção. Consulte o [guia de armazenamento privado da Vercel](https://vercel.com/docs/vercel-blob/private-storage).
3. No computador com os MP3, use a [autenticação do SDK](https://vercel.com/docs/vercel-blob/using-blob-sdk). Se a CLI já estiver vinculada ao projeto do quarto, use `vercel env pull .env.local` em `prototypes/quarto` para obter `BLOB_STORE_ID` e `VERCEL_OIDC_TOKEN`. Outra opção é definir `BLOB_READ_WRITE_TOKEN` do mesmo Blob em `.env.local`. Mantenha as credenciais fora do Git e nunca use o prefixo `VITE_` para elas.
4. Confira os três arquivos abaixo e execute os comandos em `prototypes/quarto`. Faça o envio uma vez e repita só quando as faixas mudarem.

| Arquivo local | Música |
| --- | --- |
| `privado/mp3/racionais.mp3` | Jorge da Capadócia |
| `privado/mp3/jay-z.mp3` | Dead Presidents II |
| `privado/mp3/westside-gunn.mp3` | 327 |

```sh
npm ci
npm run music:upload -- --dry-run
npm run music:upload
```

5. Depois do envio, defina `VITE_QUARTO_STREAMING=1` em **Environment Variables** na Vercel para os ambientes desejados e faça um novo deploy. Sem essa opção, o quarto usa os instrumentais. Ela habilita o player e não contém nenhuma credencial.

O `vercel.json` seleciona `npm run build:vercel` e `dist/vercel`. Esse build funciona sem os MP3 e sem executar o FFmpeg. Para confirmar a reprodução, selecione um disco e abra o alto-falante. O painel mostra **Tocando · Streaming**. Se aparecer uma falha, confira a conexão do Blob no ambiente do deploy e o envio das faixas para o mesmo armazenamento.

O navegador pede `/stream/<álbum>/<arquivo>` à função `api/stream.js`. A função aceita somente os nomes de mídia dos três álbuns, lê o conteúdo privado com o SDK e responde sem expor a credencial ou a URL do Blob. Cada atualização grava os novos trechos antes de substituir a playlist. As versões anteriores ficam no armazenamento para os ouvintes que já começaram a escutar.

O player bloqueia a navegação direta e não oferece download. Os visitantes ainda podem capturar o áudio que recebem. Publicar apenas os arquivos estáticos de `dist/vercel` não instala a função de streaming.

### Prévia local e build para Sites

Para testar o streaming localmente sem o Blob, coloque os arquivos em `privado/mp3/` com os três nomes do exemplo e defina `VITE_QUARTO_STREAMING=1` em `.env.production.local`. A configuração de desenvolvimento sozinha não ativa o streaming.

Rode `npm run build` e depois `npm run preview -- --host 127.0.0.1 --port 4180` para [testar o build](http://127.0.0.1:4180/). O FFmpeg converte o áudio em segmentos HLS de cerca de seis segundos. Os MP3 de origem ficam fora de `dist/`. O player usa HLS nativo ou carrega o hls.js ao selecionar um disco. Parar ou trocar de álbum interrompe o carregamento.

A prévia e o worker de produção recusam navegação direta para as playlists e os segmentos. A hospedagem precisa encaminhar `/stream/*` ao worker para aplicar essa regra. Hospedar apenas `dist/client` expõe os segmentos como arquivos estáticos. O player não oferece download, mas quem consegue ouvir ainda pode capturar o áudio. Use na publicação apenas gravações autorizadas para esse fim.

### Instrumentais

As três trilhas de demonstração são instrumentais originais criados com o Sound. Os arquivos em `public/batidas` têm volumes equilibrados e uma transição curta nas pontas para a repetição.

| Vinil | Instrumental | Duração |
| --- | --- | --- |
| Sobrevivendo no Inferno | Asfalto | 24 s |
| Reasonable Doubt | Esquina | 30 s |
| Pray for Paris | Moldura | 25,6 s |

### Selos dos vinis

Cada link abre um disco no prato. As texturas em `public/selos` usam a impressão das fotos de referência para preservar as letras e os logotipos.

| Álbum no toca-discos | Edição de referência |
| --- | --- |
| [Sobrevivendo no Inferno](http://127.0.0.1:4179/?foco=vitrola&album=racionais) | [Box de 2025, lado A, foto da Melômano](https://acdn-us.mitiendanube.com/stores/002/277/329/products/l6068-10-30ef363d741ca07a2617658933264448-1024-1024.webp) |
| [Reasonable Doubt](http://127.0.0.1:4179/?foco=vitrola&album=jay-z) | [Prensagem americana de 1996, P1 50592, lado A-1](https://i.ebayimg.com/images/g/q54AAOSwjoBknGMl/s-l1200.jpg) |
| [Pray for Paris](http://127.0.0.1:4179/?foco=vitrola&album=westside-gunn) | [Edição preta da Daupe, imagem de divulgação](https://f4.bcbits.com/img/0020216339_10.jpg) |

O protótipo repete no verso a face visível de cada álbum. O mapeamento em `src/pressings.js` compensa a perspectiva das fotos e prolonga a margem escura que a capa encobre em *Pray for Paris*.

## Vistas de referência

O [comparativo](http://127.0.0.1:4179/comparar.html) coloca a referência inicial ao lado do protótipo. Para ver um detalhe, use o parâmetro `?foco=` com `janela`, `fecho`, `paredes`, `piso`, `pele`, `discos`, `vitrola`, `teclado`, `fone` ou `garrafa`.

## Validação

Dentro de `prototypes/quarto`, gere a versão de produção antes dos testes. Um deles verifica os arquivos gerados em `dist/`.

```sh
npm run build
node --test tests/*.test.mjs
```
