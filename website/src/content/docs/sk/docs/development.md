---
title: Zostavenie zo zdrojov
description: Spusti TatraBit zo zdrojov, vyskúšaj ho na simulovanom disku a zostav balíky.
---

Treba [Node.js](https://nodejs.org) 22.12 alebo novší.

```sh
git clone https://github.com/iqxcode/tatrabit.git
cd tatrabit
npm install
npm run dev:sim
```

`dev:sim` používa simulovaný disk v pamäti so zámernými chybami. Nepotrebuje práva správcu a nemôže nič poškodiť.

| Príkaz | Čo robí |
|---|---|
| `npm start` | spustí aplikáciu so skutočnými diskami, na Windows z terminálu otvoreného ako správca |
| `npm test` | spustí testy |
| `npm run typecheck` | skontroluje typy |
| `npm run dist` | zvýši verziu a zostaví balíky pre tento systém do `dist/` |

Balíky sa zostavujú na systéme, pre ktorý sú určené. Balík rpm vyžaduje `rpmbuild`.

TatraBit je postavený na Electrone, Reacte a TypeScripte a vydaný pod [licenciou MIT](https://github.com/iqxcode/tatrabit/blob/main/LICENSE).

## Táto stránka

Web je v priečinku `website` a vyžaduje Node.js 22.23.4 alebo novší.

```sh
cd website
npm install
npm run dev
```
