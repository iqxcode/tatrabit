---
title: Výsledky testu
description: Čo znamená štatistika, grafy, mapa povrchu a súbory protokolu.
---

![Protokol so štatistikou, grafmi, mapou povrchu a chybami](../../../../../../docs/report.png)

*Simulovaný disk so zámernými chybami.*

## Je disk v poriadku?

- **Žiadne chyby ani pomalé bloky:** test nenašiel problém.
- **Iba pomalé bloky:** test zopakuj. Ak sú pomalé stále tie isté miesta, disk sleduj a maj zálohu. Jeden pomalý blok môže spôsobiť aj iný program, ktorý disk práve používa.
- **Chybné bloky:** nezveruj disku dáta, ktoré potrebuješ. Najprv však vylúč kábel, port alebo čítačku tým, že vyskúšaš iné.

## Štatistika

Priemerná rýchlosť je zo všetkých prenesených dát. Medián, minimum a maximum sú z jednotlivých celých blokov cez všetky opakovania. Počíta sa iba čas čítania a zápisu, nie príprava a porovnávanie dát.

## Grafy

- **Rýchlosť podľa pozície** ukáže, kde na disku sa rýchlosť mení. Pevné disky smerom ku koncu bežne spomaľujú. Ak zápis začne rýchlo a potom klesne, disk si pravdepodobne zaplnil vyrovnávaciu pamäť.
- **Čas najpomalšieho bloku** ukáže na každej pozícii najpomalší blok, takže sa jeden problém nestratí v priemere.

Pri viacerých opakovaniach ukazujú grafy posledné z nich.

## Mapa povrchu

Každé políčko je 0,1 % testovaného rozsahu. V režimoch so zápisom je horná polovica zápis a dolná čítanie.

| Stav | Význam |
|---|---|
| v poriadku | všetky bloky sa spracovali včas |
| pomalé | blok prekročil časovú hranicu alebo sa podaril až na opakovaný pokus |
| chyba | blok sa nedal prečítať či zapísať alebo vrátil iné dáta |
| neotestované | test sa sem nedostal |

## Súbory protokolu

Protokol sa po každom teste uloží automaticky. **Priečinok s protokolmi** otvorí jeho umiestnenie a **Uložiť protokol…** uloží kópiu inam.

- **Text:** nastavenia, štatistika a zoznam chýb. Vypíše sa najviac 10 000 chýb, celkový počet je vždy presný.
- **CSV:** rýchlosť, čas najpomalšieho bloku a stav pre každú z 1 000 pozícií, oddelené bodkočiarkou.
- **PNG:** snímka ako na obrázku vyššie.
- **JSON:** všetky údaje, iba pri ručnom uložení.

Protokol obsahuje sériové číslo disku. Ak ho nechceš zdieľať, pred zverejnením ho odstráň.
