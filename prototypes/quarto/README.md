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

O [comparativo](http://127.0.0.1:4179/comparar.html) coloca a referência inicial ao lado do protótipo. Para ver um detalhe, use o parâmetro `?foco=` com `janela`, `fecho`, `paredes`, `piso`, `pele`, `discos`, `vitrola`, `teclado`, `fone` ou `garrafa`.

## Validação

Dentro de `prototypes/quarto`, gere a versão de produção antes dos testes. Um deles verifica os arquivos gerados em `dist/`.

```sh
npm run build
node --test tests/*.test.mjs
```
