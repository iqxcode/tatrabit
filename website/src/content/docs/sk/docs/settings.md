---
title: Nastavenia
description: Všetky nastavenia, ich predvolené hodnoty a čo menia.
---

## Zoznam diskov

| Nastavenie | Predvolené | Čo robí |
|---|---|---|
| Zobraziť pevné disky | vypnuté | pridá do zoznamu vnútorné disky |
| Zobraziť systémové disky | vypnuté | povolí ich čítanie, zápis je vždy zakázaný |

## Test

| Nastavenie | Predvolené | Čo robí |
|---|---|---|
| Veľkosť bloku | 1 MiB | 64 KiB až 16 MiB. Menší blok presnejšie určí chybné miesto, väčší je rýchlejší |
| Počet opakovaní | 1 | 1 až 100 |
| Začiatok a koniec rozsahu | 0 a 100 % | otestuje iba časť disku |
| Rozostup náhodných blokov | 10 % | najmenšia vzdialenosť po sebe idúcich blokov v náhodných režimoch, 0 až 25 % |
| Pokusy navyše pri chybe | 2 | 0 až 10 |
| Pomalý blok nad | 500 ms | bloky nad tento čas sa rátajú ako pomalé |
| Zastaviť po počte chýb | 0 | 0 znamená, že test vždy dobehne do konca |

## Zápis

| Nastavenie | Predvolené | Čo robí |
|---|---|---|
| Zapisované dáta | Náhodné dáta | pozri nižšie |
| Overenie | Po zápise celého disku | druhá možnosť je hneď po každom bloku, tá však neodhalí falošnú kapacitu |
| Zapisovať bez vyrovnávacej pamäte | zapnuté | pomalšie, ale rýchlosti a chyby sú presnejšie |
| Vynútiť odpojenie zväzkov | vypnuté | odpojí ich, aj keď má niektorý program na disku otvorené súbory |

Skúšobné dáta môžu byť náhodné dáta, adresa sektora, samé nuly, samé jednotky, `0x55`, `0xAA`, vlastný hex vzor, napríklad `DE AD BE EF`, alebo cyklus `0x55 → 0xAA → 0xFF → 0x00`, ktorý sa mení s každým opakovaním. Na celý cyklus nastav štyri opakovania.

## Aplikácia

| Nastavenie | Predvolené | Čo robí |
|---|---|---|
| Zobraziť graf času bloku | zapnuté | v tabuľke a protokole je vždy |
| Počas testu neuspávať počítač | zapnuté | zabráni uspaniu |
| Upozorniť na koniec testu | zapnuté | zobrazí upozornenie, ak je okno na pozadí |
| Automaticky ukladať protokol | zapnuté | text, CSV a snímka |
| Vzhľad | Podľa systému | svetlý alebo tmavý |

Jazyk sa prepína v hornej lište: slovenčina, čeština, angličtina alebo nemčina.
