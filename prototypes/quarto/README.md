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

## Vistas de referência

O [comparativo](http://127.0.0.1:4179/comparar.html) coloca a referência inicial ao lado do protótipo. Para ver um detalhe, use o parâmetro `?foco=` com `janela`, `fecho`, `paredes`, `piso`, `pele`, `discos`, `vitrola`, `teclado`, `fone` ou `garrafa`.

## Validação

Dentro de `prototypes/quarto`, gere a versão de produção antes dos testes. Um deles verifica os arquivos gerados em `dist/`.

```sh
npm run build
node --test tests/*.test.mjs
```
