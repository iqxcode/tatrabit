---
title: Režimy testu
description: Štyri režimy testu a kedy ktorý použiť.
---

| Režim | Dáta na disku | Vhodný na |
|---|---|---|
| Iba čítanie | ostanú | disk, ktorý ešte používaš, prvá kontrola |
| Zápis a čítanie | zmažú sa | nový, použitý alebo podozrivý disk, na ktorom nič nie je |
| Náhodné čítanie | ostanú | rýchlosť pri preskakovaní po disku |
| Náhodný zápis a čítanie | zmažú sa | to isté vrátane zápisu |

## Iba čítanie

Prečíta každý blok a zaznamená jeho čas. Nájde bloky, ktoré sa prečítať nedajú, aj tie, ktoré trvajú príliš dlho. Nezistí, či sú dáta správne, lebo nevie, čo tam má byť.

## Zápis a čítanie

Zapíše skúšobné dáta, prečíta ich a porovná. Nájde aj bloky, ktoré vrátia iné dáta, než sa zapísali, a disky s [falošnou kapacitou](/sk/docs/fake-capacity/). Po teste treba disk znova naformátovať.

Predvolene sa najprv zapíše celý rozsah a až potom sa overí. Zmeniť to môžeš cez **Overenie** v [nastaveniach](/sk/docs/settings/).

## Náhodné poradie

Oba režimy vedia bloky prechádzať v náhodnom poradí. Každý blok sa aj tak otestuje práve raz za opakovanie. Po sebe idúce bloky sú od seba aspoň 10 % testovaného rozsahu. Nastaviť sa dá 0 až 25 %.

Na pevných diskoch to trvá oveľa dlhšie, lebo hlavičky sa musia presúvať ku každému bloku.
