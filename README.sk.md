# TatraBit

[English](README.md)

TatraBit je aplikácia pre Windows, Linux a macOS, ktorá skontroluje celý povrch disku, USB kľúča alebo pamäťovej karty blok po bloku. Ukáže, aká rýchla je ktorá časť disku, označí chybné a pomalé miesta a uloží protokol.

![Protokol o teste so štatistikou, grafom rýchlosti a mapou povrchu](docs/report.png)

> [!WARNING]
> **Riziko straty dát.** Režim *Zápis a čítanie* nenávratne zmaže dáta na vybranom disku. Aj samotné čítanie môže zhoršiť stav disku, ktorý už zlyháva. Pred testom si zálohuj dáta a skontroluj, či je vybraný správny disk.
>
> Program používaš **na vlastné riziko**. Poskytuje sa „tak, ako je“, bez akejkoľvek záruky a autor nezodpovedá za stratu dát ani za iné škody. Test bez chýb nezaručuje, že disk nezlyhá v budúcnosti.

## Na čo je dobrá

- kontrola použitého alebo podozrivého disku skôr, než mu zveríš dáta
- zistenie, či má USB kľúč alebo karta naozaj takú kapacitu, akú uvádza
- porovnanie skutočnej rýchlosti čítania a zápisu naprieč celým diskom
- záznam o stave disku

## Ako funguje

![Hlavné okno: disk, režim, test](docs/home.png)

1. **Disk:** vyber disk zo zoznamu. Predvolene sa zobrazujú vymeniteľné disky, pevné a systémové treba povoliť v nastaveniach.
2. **Režim:**
   - **Iba čítanie** prečíta každý blok. Dáta na disku ostanú zachované.
   - **Zápis a čítanie** zapíše na disk skúšobné dáta, prečíta ich a porovná. Obsah disku sa tým zmaže.
   - **Náhodné čítanie** a **Náhodný zápis a čítanie** robia to isté, ale bloky prechádzajú v náhodnom poradí. Každý blok sa aj tak otestuje práve raz za opakovanie. Po sebe idúce bloky sú od seba aspoň 10 % testovaného rozsahu, dá sa to zmeniť v nastaveniach. Na pevných diskoch to trvá oveľa dlhšie, lebo hlavičky sa musia presúvať ku každému bloku.
3. **Test:** sleduj graf rýchlosti a mapu povrchu. Test môžeš kedykoľvek pozastaviť alebo zrušiť.

Po skončení uvidíš priemernú, strednú, najnižšiu a najvyššiu rýchlosť, časy blokov a zoznam chýb. Protokol sa uloží ako text, CSV a snímka, exportovať sa dá aj do JSON.

## Funkcie

- graf rýchlosti čítania a zápisu podľa pozície na disku
- graf času bloku, ktorý na každej pozícii ukáže najpomalší blok (dá sa vypnúť v nastaveniach)
- mapa povrchu s miestami v poriadku, pomalými a chybnými, zvlášť pre zápis a čítanie
- veľkosť bloku od 64 KiB do 16 MiB, opakovanie testu, test iba časti disku
- osem druhov skúšobných dát vrátane náhodných a vlastného hex vzoru
- odhalenie falošnej kapacity
- opakované pokusy pri chybe, hranica pomalého bloku, zastavenie po určenom počte chýb
- slovenčina, čeština, angličtina a nemčina, svetlý a tmavý vzhľad

### Ochrana pred omylom

- Na systémový disk sa nezapisuje nikdy, bez ohľadu na nastavenia.
- Zápis treba vždy potvrdiť, pri pevnom disku aj napísaním slova.
- Tesne pred testom sa disk znova overí, aby sa po výmene USB kľúča nezmazal iný.

## Inštalácia

Stiahni si súbor pre svoj systém z [Releases](../../releases):

| Systém | Súbor | Poznámka |
|---|---|---|
| Windows 10 a 11, 64-bitový | `…-windows-setup.exe` alebo `…-windows-portable.exe` (bez inštalácie) | práva správcu si vypýta pri spustení |
| Debian, Ubuntu a odvodené, 64-bitové | `…-linux-amd64.deb` | heslo si vypýta pri spustení testu |
| Fedora a odvodené, 64-bitové | `…-linux-x86_64.rpm` | heslo si vypýta pri spustení testu |
| macOS, Apple Silicon | `…-macos-arm64.dmg` | heslo si vypýta pri spustení testu |
| macOS, Intel | `…-macos-x64.dmg` | heslo si vypýta pri spustení testu |

Práva správcu treba preto, že program pristupuje k disku priamo. Na Linuxe a macOS ich dostane iba testovací proces, nie celá aplikácia.

Súbory nie sú podpísané plateným certifikátom, takže systém môže zobraziť varovanie:

- **Windows:** v okne SmartScreen zvoľ *Ďalšie informácie* → *Napriek tomu spustiť*.
- **macOS:** po prvom pokuse o otvorenie choď do *Nastavenia systému → Súkromie a bezpečnosť* a zvoľ *Napriek tomu otvoriť*. Ak test skončí chybou „Prístup odmietnutý“, povoľ tam aplikácii TatraBit *Úplný prístup k disku*.

### Súčasný stav

Toto je skorá verzia, preto začni režimom *Iba čítanie* a prípadné problémy nahlás.

- **Windows:** skúšané na simulovanom disku.
- **Linux:** čítanie aj zápis skúšané na virtuálnom (loop) disku.
- **macOS:** na skutočnom počítači zatiaľ nikto neskúšal.

## Zostavenie zo zdrojov

Treba [Node.js](https://nodejs.org) 22.12 alebo novší.

```
npm install
npm run dev:sim    # vyskúšanie na simulovanom disku, bez práv správcu
npm start          # skutočné disky; na Windows spusti terminál ako správca
npm test
npm run dist       # zvýši verziu a zostaví balíky pre tento systém do dist/
```

Balíky sa zostavujú na systéme, pre ktorý sú určené. Balík rpm vyžaduje `rpmbuild`.

Nové vydanie: spusti `npm run bump`, zmenu commitni a pošli značku s rovnakou verziou, napríklad `v26.12.5`. GitHub Actions zostaví balíky pre všetky systémy a pripraví koncept vydania.

Postavené na Electrone, Reacte a TypeScripte. Verzie používajú [CalVer](https://calver.org): `YY.MM.build`.

Vyvinuté s pomocou umelej inteligencie ([Claude](https://claude.com)).

## Licencia

[MIT](LICENSE) © 2026 IQxCode, [iqxcode@gmail.com](mailto:iqxcode@gmail.com)
