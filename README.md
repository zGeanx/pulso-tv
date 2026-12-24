# Pulso TV

Site para assistir canais, a programação do momento e jogos ao vivo. A grade não
é hospedada aqui: o navegador incorpora players de terceiros. Não há conta
nem banco de dados. Os anúncios são do Monetag.

## Páginas

| Rota                | O que mostra                                                                                                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/`                 | Palco com até cinco jogos (ao vivo primeiro), cartazes do próximo dia com jogo, canais de esporte por marca, dias seguintes e categorias                         |
| `/canais`           | Canais agrupados por marca, com filtro por categoria e busca. Marca numerada (ESPN, ESPN 2...) vira um cartão com uma tecla por canal. Carrega 24 marcas por vez |
| `/agenda`           | Jogos em quatro abas: todos, ao vivo, próximos e encerrados, com a contagem de cada uma. A busca olha time, campeonato e esporte, e a lista separa os dias       |
| `/canal/$channelId` | Player do canal, programa atual e próximo, jogos daquele sinal e a lista de jogos e canais ao lado                                                               |
| `/evento/$eventId`  | Player do jogo, situação ou contagem até o apito, canais que estão passando a partida e a mesma lista ao lado                                                    |
| `/disney`           | Aviso de manutenção, com link no rodapé. A grade Disney+ não entra no site                                                                                       |

As cores do palco, dos cartazes e do fundo do player vêm dos escudos dos dois times (`src/lib/team-colors.ts`). Se as duas forem parecidas, o visitante usa a segunda cor.

A home só diz que não há jogos depois que as duas fontes respondem. Se uma falhar e não houver jogo na lista, ela avisa que a agenda não carregou. Sem jogos, os canais de esporte no ar assumem o palco.

"Ao vivo" em vermelho é só para jogo. Canal usa "No ar", e programa que a grade marca como "VT" aparece como reprise. As fontes não trazem placar.

`/canal` e `/evento` dividem o layout `src/routes/_watch.tsx`: a lista não desmonta ao trocar o que está passando, então aba, filtro e rolagem continuam onde estavam. No celular o vídeo fica preso no topo e a lista rola embaixo.

A busca global abre pelo cabeçalho, pela barra do celular, com `/` ou `Ctrl+K`. Ela procura no catálogo já carregado, a partir de dois caracteres, sem diferenciar acento ou espaço. O tema escuro é o padrão; o claro fica em `localStorage` na chave `pulso-theme` e é aplicado antes da página pintar.

## Catálogo

Duas fontes públicas são lidas em paralelo. Se uma falhar, a outra ainda alimenta a tela.

- Uma fonte traz canais, EPG, categorias, agenda e busca.
- A outra traz jogos e embeds. O browser só recebe esse catálogo pela própria origem do site. Escudos passam pelo mesmo servidor, porque a origem marca esses arquivos como same-origin. O nome do arquivo aceita `_`, como em `sao_paulo.png`.

No `npm run dev`, o Vite responde imagens antes do servidor da aplicação, então os escudos também passam por um middleware em `vite.config.ts`.

A mescla fica em `src/lib/merge-catalog.ts`:

- Um jogo que casa com o mesmo confronto no mesmo dia em São Paulo entra no evento já listado. Listagens repetidas do mesmo jogo viram um card só.
- O sinal extra substitui a opção alternativa daquele canal e as opções do player são numeradas na lista inteira.
- Jogo que só existe na segunda fonte ganha id `pulso-<slug>`, pôster, escudos e horário lido como America/São Paulo.
- Embed de canal com o mesmo nome é anexado ao canal existente. O que não casa vira um canal novo.
- Entram só URLs `http` ou `https`. Disney+, `example.com` e YouTube fora de `/embed/` são descartados. Evento cuja única fonte é Disney+ some da agenda.
- Na segunda fonte, `live` e `finished` explícitos valem. Nos outros casos o jogo fica ao vivo do apito até cerca de 2h15 depois, e encerrado em seguida. Um jogo da primeira fonte que ainda está como futuro pode passar a ao vivo quando a segunda já o trata assim.
- A categoria sai da competição e do título: Futsal, Basquete, Vôlei, Tênis, MMA ou F1. O padrão continua Futebol, e uma categoria já específica não é trocada.
- Clube que está no mapa usa só aquele escudo. O arquivo do catálogo não entra nem como reserva, então um arquivo errado não aparece se a imagem certa falhar. Arquivo `teams/` da segunda fonte só entra quando é exatamente o escudo verificado daquele time: o nome do arquivo já veio com o clube errado. Sem escudo verificado, vale um logo externo do catálogo ou, para seleção, a bandeira. Se nada disso carrega, o componente mostra um círculo com as iniciais.
- Pôster de banco de imagens, logo ou thumbnail de canal e placeholder `data:` viram ausência de foto. O site desenha a capa do jogo com as cores e os escudos, então pôster do catálogo não aparece nos cartões.

Canais são revalidados a cada 5 minutos. A agenda atualiza a cada 30 segundos com jogo ao vivo, a cada 60 segundos se algum começa nos próximos 30 minutos, e a cada 5 minutos no resto do tempo. Categorias ficam em cache por 10 minutos.

## Player

`usePlayer` guarda o sinal escolhido, o modo cinema (tecla `T`), copiar o endereço do embed e compartilhar a página. O seletor numera os sinais e mostra só canal e qualidade; "Trocar sinal" passa para o próximo. O iframe aplica a política `allow` do catálogo, junto com autoplay, tela cheia e picture-in-picture.

## Anúncios

`src/lib/ads.ts` carrega a MultiTag do Monetag depois da hidratação e limita as abas: depois de uma, a próxima só pode abrir passados 8 minutos no celular ou 4 no desktop (`PAUSE_MINUTES`). A contagem fica em `localStorage` na chave `pulso-ad-last` e vale entre páginas. O limite cobre as abas abertas por toque no site; os players incorporados têm anúncios próprios, fora do nosso controle. Se um bloqueador impedir a MultiTag, `src/components/ads-notice.tsx` mostra um aviso com botão de fechar: só no computador, fora das páginas de vídeo e no máximo uma vez a cada 7 dias (chave `pulso-adblock-notice`). `public/sw.js` é o service worker de notificações do Monetag.

## Movimento

Tudo é CSS e API do navegador, sem biblioteca. As curvas ficam em `src/styles.css` e `src/lib/motion.ts`.

- **Palco:** na primeira visita a cor de cada time entra pelo lado dele e os refletores acendem. Trocar de jogo varre a tela com a cor nova; no celular dá para trocar arrastando (`src/hooks/use-drag.ts`).
- **Páginas:** `src/lib/page-transition.ts` escolhe a transição. Abrir um jogo faz a arte tocada virar o player. Trocar de canal dentro de `/canal` e `/evento` é seco de propósito, e a busca aberta pelo teclado também.
- **Cartões:** na home, sobem para o lugar ao entrar na tela, presos à rolagem. Navegador sem suporte mostra tudo pronto.
- **Movimento reduzido:** com essa opção ligada no aparelho, nada desliza nem pulsa.

Gestos escutam o próprio elemento, nunca `window` ou `document`: ali o limite de anúncios trataria o toque como um anúncio.

A marca está em `public/icon.svg`, que acompanha o tema do navegador, e em `src/components/logo.tsx`, que acompanha o do site. Mudou uma, mude a outra, gere os PNGs e o `.ico` de novo e aumente o `?v=` em `src/routes/__root.tsx`.

## Stack

React 19, TanStack Start, TanStack Router e TanStack Query, Vite 8, Tailwind CSS 4 e Nitro com preset `cloudflare-module`. O alias `@/` aponta para `src/`. TypeScript está em modo estrito.

## Desenvolvimento

Requer Node.js 22 e npm.

```bash
npm install
npm run dev
```

```bash
npm run lint
npm run check:logos
npm run build
npm run preview
```

`npm run check:logos` lê o mapa de escudos e confere status HTTP 200, PNG de verdade, pixel transparente e URL repetida. Também exige que o proxy aceite arquivo com `_` no nome.

`npm run format` aplica o Prettier.

## Publicação

O build gera `.output/server`. `scripts/sync-worker-name.mjs` grava o nome `pulso-tv` no Wrangler gerado. O `wrangler.jsonc` da raiz só fixa a data de compatibilidade e `nodejs_compat`.

```bash
npm run build
npm run deploy
npm run deploy:prod
```

`deploy` envia uma versão do Worker sem promovê-la. `deploy:prod` publica.

## Estrutura

```
src/routes/            páginas e metadados
src/components/        casca, palco, cartões, player, lista ao lado e busca
src/hooks/use-api.ts   queries do catálogo mesclado
src/hooks/use-catalog.ts dados de cada página
src/lib/guide.ts       programa no ar, marcas, busca e dias
src/lib/colors.ts      cores dos times e dos canais
src/lib/ads.ts         anúncios e limite de frequência
src/lib/api.ts         cliente da grade e regras dos eventos
src/lib/pulso-api.ts   cliente do catálogo de jogos
src/lib/merge-catalog.ts
src/lib/pulso-assets.ts
src/lib/team-logos.ts  escudos; team-colors.ts e logo-tones.ts guardam cores e medidas
src/server.ts          Worker: proxy, logos e página de erro
scripts/               nome do Worker, upload, deploy e check:logos
```
