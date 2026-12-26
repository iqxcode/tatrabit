---
title: Riešenie problémov
description: Časté hlásenia a čo s nimi.
---

## Môj disk nie je v zozname

- Vnútorné disky sú skryté. Zapni v nastaveniach **Zobraziť pevné disky**. Ako pevné sa hlásia aj niektoré externé disky.
- Skús iný port alebo kábel. Zoznam sa obnovuje sám.

## Zväzok sa nepodarilo zamknúť

Disk používa iný program. Zatvor otvorené súbory a okná správcu súborov. Ak to nepomôže, zapni v nastaveniach **Vynútiť odpojenie zväzkov**. Programy s otvorenými súbormi môžu prísť o neuloženú prácu.

## Prístup odmietnutý

- **Windows:** spusti TatraBit ako správca.
- **macOS:** povoľ aplikácii TatraBit **Úplný prístup k disku** v Nastavenia systému → Súkromie a bezpečnosť.

## Chýba program pkexec

Na Linuxe nainštaluj balík `polkit` (v Debiane a Ubuntu `pkexec` alebo `policykit-1`).

## Disk bol odpojený alebo prestal odpovedať

Skontroluj kábel a napájanie a pripoj disk priamo, nie cez rozbočovač. Ak sa to opakuje aj s iným káblom a portom, zlyháva pravdepodobne samotný disk.

## Disk je chránený proti zápisu

Pamäťové karty a niektoré USB kľúče majú prepínač. Niektoré kľúče sa po opotrebovaní natrvalo prepnú do režimu iba na čítanie.

## Windows chce po teste disk naformátovať

Po režime *Zápis a čítanie* je to v poriadku, lebo sa zmazal aj súborový systém. Ak test nenašiel chyby, disk naformátuj.

## Rýchlosť je nižšia, než sľubuje výrobca

Skontroluj, či je disk v dostatočne rýchlom porte. Výrobcovia zvyčajne uvádzajú najlepší prípad. Pomôcť môže aj väčší blok.

## Niečo iné

[Nahlás problém](https://github.com/iqxcode/tatrabit/issues) a pripoj systém, verziu TatraBit a textový protokol. Sériové číslo disku z neho najprv odstráň.
