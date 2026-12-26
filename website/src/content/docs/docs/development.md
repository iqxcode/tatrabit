---
title: Building from source
description: Run TatraBit from source, try it on a simulated disk and build packages.
---

You need [Node.js](https://nodejs.org) 22.12 or newer.

```sh
git clone https://github.com/iqxcode/tatrabit.git
cd tatrabit
npm install
npm run dev:sim
```

`dev:sim` uses a simulated disk in memory with deliberate faults. It needs no administrator rights and cannot damage anything.

| Command | What it does |
|---|---|
| `npm start` | runs with real disks; on Windows use a terminal opened as administrator |
| `npm test` | runs the tests |
| `npm run typecheck` | checks the types |
| `npm run dist` | raises the version and builds packages for the current system into `dist/` |

Packages are built on the system they are for. The rpm package needs `rpmbuild`.

TatraBit is built with Electron, React and TypeScript, and released under the [MIT license](https://github.com/iqxcode/tatrabit/blob/main/LICENSE).

## This website

The website is in the `website` folder and needs Node.js 22.23.4 or newer.

```sh
cd website
npm install
npm run dev
```
