---
title: Inštalácia
description: Ktorý súbor stiahnuť pre Windows, Linux a macOS a ako ho otvoriť.
---

Stiahni si súbor pre svoj systém z [GitHub Releases](https://github.com/iqxcode/tatrabit/releases).

| Systém | Súbor |
|---|---|
| Windows 10 a 11, 64-bitový | `…-windows-setup.exe` alebo `…-windows-portable.exe` bez inštalácie |
| Debian, Ubuntu a odvodené, 64-bitové | `…-linux-amd64.deb` |
| Fedora a odvodené, 64-bitové | `…-linux-x86_64.rpm` |
| macOS, Apple Silicon | `…-macos-arm64.dmg` |
| macOS, Intel | `…-macos-x64.dmg` |

## Windows

Spusti súbor. Program nie je podpísaný plateným certifikátom, preto ho môže zastaviť SmartScreen. Zvoľ **Ďalšie informácie** a potom **Napriek tomu spustiť**.

TatraBit si pri každom spustení vypýta práva správcu, lebo k disku pristupuje priamo.

## Linux

Nainštaluj balík z priečinka, v ktorom je stiahnutý:

```sh
sudo apt install ./TatraBit-*-linux-amd64.deb      # Debian, Ubuntu
sudo dnf install ./TatraBit-*-linux-x86_64.rpm     # Fedora
```

Heslo si program vypýta pri spustení testu. Ako root beží iba testovací proces, nie celá aplikácia. AppImage nie je k dispozícii, lebo root nevidí súbory pripojené tvojím používateľom.

## macOS

1. Otvor `.dmg` a presuň TatraBit do priečinka Aplikácie.
2. Skús ho otvoriť. macOS to odmietne, lebo aplikácia nie je overená spoločnosťou Apple.
3. Choď do **Nastavenia systému → Súkromie a bezpečnosť** a zvoľ **Napriek tomu otvoriť**.

Heslo si program vypýta pri spustení testu. Ak test skončí chybou „Prístup odmietnutý“, povoľ tam aplikácii TatraBit **Úplný prístup k disku**.

:::note
Verziu pre macOS zatiaľ nikto neskúšal na skutočnom počítači. [Napíš](https://github.com/iqxcode/tatrabit/issues), ako dopadla u teba.
:::

## Kontrola stiahnutého súboru

Súčasťou vydania je `SHA256SUMS.txt`. Porovnaj riadok svojho súboru s výstupom príkazu:

```sh
sha256sum <súbor>          # Linux
shasum -a 256 <súbor>      # macOS
certutil -hashfile <súbor> SHA256   # Windows
```
