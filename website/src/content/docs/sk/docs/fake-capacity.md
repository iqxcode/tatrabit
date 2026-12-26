---
title: Odhalenie falošnej kapacity
description: Zisti, či má USB kľúč alebo pamäťová karta naozaj toľko miesta, koľko uvádza.
---

Falošný kľúč hlási viac miesta, než má. Zápis za skutočný koniec buď prepíše staršie dáta, alebo sa potichu zahodí. Zvyčajne si to všimneš až vtedy, keď sú súbory poškodené.

:::danger
Tento test kľúč zmaže. Súbory si najprv skopíruj inam.
:::

1. V nastaveniach skontroluj, či sú **Zapisované dáta** nastavené na **Náhodné dáta** alebo **Adresa sektora**. Predvolené sú náhodné dáta.
2. Skontroluj, či je **Overenie** nastavené na **Po zápise celého disku**. Aj to je predvolené.
3. Rozsah nechaj 0 až 100 %.
4. Vyber kľúč, zvoľ **Zápis a čítanie** a spusti test.

## Ako vyzerá falošný kľúč

Zápis prebehne normálne a overenie potom nahlási veľkú súvislú oblasť chýb. Pravý kľúč prejde bez nich.

## Prečo na nastavení záleží

- Pri stálom vzore, napríklad samých nulách, vyzerá každý blok rovnako, takže by sa nedalo zistiť, že jeden blok nahradil iný.
- Overenie hneď po každom bloku číta dáta skôr, než sa prepíšu, prípadne z vlastnej pamäte kľúča. Falošný kľúč by prešiel.
