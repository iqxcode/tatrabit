export const REPO = 'https://github.com/iqxcode/tatrabit'
export const RELEASES = `${REPO}/releases`

export const en = {
  lang: 'en',
  home: '/',
  docs: '/docs/',
  other: { href: '/sk/', lang: 'sk', label: 'Slovensky' },
  title: 'TatraBit: disk surface test for Windows, Linux and macOS',
  description:
    'Free, open source disk surface test. Reads or writes every block of a disk, USB drive or memory card, and maps bad and slow places.',
  nav: { docs: 'Docs', download: 'Download' },
  h1: 'Test every block of your disk',
  lead: 'TatraBit goes through a disk, USB drive or memory card from the first block to the last. You see how fast each part is and exactly where it fails.',
  start: 'Read the docs',
  meta: 'Free and open source. Windows, Linux and macOS.',
  report: {
    h: 'One report shows the condition of the whole disk',
    alt: 'TatraBit report: statistics, speed chart, block time chart, surface map and error list',
    items: [
      ['Speed by position', 'Read and write speed across the disk, with average, median, minimum and maximum.'],
      ['Slowest blocks', 'A block that takes far longer than its neighbours can be an early sign of trouble. The block time chart makes it stand out.'],
      ['Surface map', 'A thousand cells, each 0.1 % of the tested range: OK, slow or bad.'],
      ['Every error', 'Position, phase and the reason reported by the system.']
    ],
    note: 'Saved automatically as text, CSV and an image. JSON export is one click away. The picture shows a simulated disk.'
  },
  modes: {
    h: 'Choose whether the data survives',
    read: ['Read only', 'Your data is kept', 'Reads every block and reports what cannot be read or takes too long. Start here with any disk you still need.'],
    write: ['Write and read', 'The disk is erased', 'Writes test data, reads it back and compares it. Finds faults that reading alone cannot, including fake capacity.'],
    random: 'Both can also run in random order. Every block is still tested exactly once per pass.'
  },
  fake: {
    h: 'Find out how big a USB drive really is',
    p: 'Counterfeit drives report more space than they have. Copying seems to work, and the files are lost. TatraBit fills the whole drive first and only then checks it, so the missing part shows up as errors.',
    label: 'Capacity on the label',
    real: 'Memory actually inside',
    note: 'Example of a counterfeit drive.',
    link: 'How to check a drive'
  },
  safe: {
    h: 'Built so you do not erase the wrong disk',
    items: [
      ['The system disk is never written to', 'No setting can change that.'],
      ['Fixed disks are hidden', 'Until you enable them, the list shows removable disks only.'],
      ['Writing has to be confirmed', 'For a fixed disk you also type a word.'],
      ['The disk is checked again before the start', 'A swapped USB drive is not erased by accident.']
    ]
  },
  download: {
    h: 'Download',
    p: 'All files are on GitHub Releases. They are not signed with a paid certificate, so Windows and macOS may show a warning.',
    help: 'Installation help',
    rows: [
      ['Windows 10 and 11', 'Installer or portable .exe, 64-bit'],
      ['Debian, Ubuntu', '.deb, 64-bit'],
      ['Fedora', '.rpm, 64-bit'],
      ['macOS', '.dmg for Apple Silicon or Intel']
    ],
    button: 'Go to downloads',
    state: 'This is an early version. So far it has been tested on simulated and virtual disks, and nobody has tried the macOS build on a real computer yet. Start with Read only and report any problems.'
  },
  risk: {
    h: 'Back up your data first',
    p: 'Write and read mode permanently erases the selected disk. Even reading can worsen a disk that is already failing. You use TatraBit at your own risk, without any warranty. A test without errors does not guarantee that the disk will not fail later.'
  },
  license: 'MIT license'
}

export const sk: typeof en = {
  lang: 'sk',
  home: '/sk/',
  docs: '/sk/docs/',
  other: { href: '/', lang: 'en', label: 'English' },
  title: 'TatraBit: test povrchu disku pre Windows, Linux a macOS',
  description:
    'Bezplatný test povrchu disku s otvoreným kódom. Prečíta alebo zapíše každý blok disku, USB kľúča či pamäťovej karty a ukáže chybné a pomalé miesta.',
  nav: { docs: 'Dokumentácia', download: 'Stiahnuť' },
  h1: 'Otestuj každý blok svojho disku',
  lead: 'TatraBit prejde disk, USB kľúč alebo pamäťovú kartu od prvého bloku po posledný. Uvidíš, aká rýchla je ktorá časť a kde presne sú chyby.',
  start: 'Otvoriť dokumentáciu',
  meta: 'Zadarmo a s otvoreným kódom. Windows, Linux a macOS.',
  report: {
    h: 'Stav celého disku v jednom protokole',
    alt: 'Protokol TatraBit: štatistika, graf rýchlosti, graf času bloku, mapa povrchu a zoznam chýb',
    items: [
      ['Rýchlosť podľa pozície', 'Rýchlosť čítania a zápisu naprieč diskom, k tomu priemer, medián, minimum a maximum.'],
      ['Najpomalšie bloky', 'Blok, ktorý trvá oveľa dlhšie než okolité, môže byť prvým príznakom problému. V grafe času bloku ho hneď vidno.'],
      ['Mapa povrchu', 'Tisíc políčok, každé je 0,1 % testovaného rozsahu: v poriadku, pomalé alebo chybné.'],
      ['Každá chyba', 'Pozícia, fáza a dôvod, ktorý nahlásil systém.']
    ],
    note: 'Ukladá sa automaticky ako text, CSV a snímka, ručne aj ako JSON. Na obrázku je simulovaný disk.'
  },
  modes: {
    h: 'Vyber si, či dáta ostanú',
    read: ['Iba čítanie', 'Dáta ostanú zachované', 'Prečíta každý blok a ukáže, čo sa prečítať nedá alebo trvá príliš dlho. Začni ním pri každom disku, ktorý ešte potrebuješ.'],
    write: ['Zápis a čítanie', 'Disk sa zmaže', 'Zapíše skúšobné dáta, prečíta ich a porovná. Nájde aj chyby, ktoré samotné čítanie neodhalí, vrátane falošnej kapacity.'],
    random: 'Oba režimy vedia ísť aj v náhodnom poradí. Každý blok sa aj tak otestuje práve raz za opakovanie.'
  },
  fake: {
    h: 'Zisti, aký veľký je USB kľúč naozaj',
    p: 'Falošné kľúče hlásia viac miesta, než majú. Kopírovanie vyzerá v poriadku, ale súbory sa stratia. TatraBit najprv zaplní celý kľúč a až potom ho skontroluje, takže chýbajúca časť sa ukáže ako chyby.',
    label: 'Kapacita na obale',
    real: 'Skutočná pamäť vnútri',
    note: 'Príklad falošného kľúča.',
    link: 'Ako kľúč skontrolovať'
  },
  safe: {
    h: 'Ochrana pred zmazaním nesprávneho disku',
    items: [
      ['Na systémový disk sa nikdy nezapisuje', 'Nezmení to žiadne nastavenie.'],
      ['Pevné disky sú skryté', 'Kým ich nepovolíš, zoznam ukazuje iba vymeniteľné disky.'],
      ['Zápis treba potvrdiť', 'Pri pevnom disku aj napísaním slova.'],
      ['Pred štartom sa disk overí znova', 'Po výmene USB kľúča sa omylom nezmaže iný.']
    ]
  },
  download: {
    h: 'Na stiahnutie',
    p: 'Všetky súbory sú v GitHub Releases. Nie sú podpísané plateným certifikátom, preto Windows a macOS môžu zobraziť varovanie.',
    help: 'Pomoc s inštaláciou',
    rows: [
      ['Windows 10 a 11', 'inštalátor alebo prenosný .exe, 64-bitový'],
      ['Debian, Ubuntu', '.deb, 64-bitový'],
      ['Fedora', '.rpm, 64-bitový'],
      ['macOS', '.dmg pre Apple Silicon alebo Intel']
    ],
    button: 'Prejsť na stiahnutie',
    state: 'Toto je skorá verzia. Zatiaľ bola skúšaná na simulovaných a virtuálnych diskoch a verziu pre macOS ešte nikto neskúšal na skutočnom počítači. Začni režimom Iba čítanie a problémy nahlás.'
  },
  risk: {
    h: 'Najprv si zálohuj dáta',
    p: 'Režim Zápis a čítanie nenávratne zmaže vybraný disk. Aj samotné čítanie môže zhoršiť disk, ktorý už zlyháva. TatraBit používaš na vlastné riziko, bez akejkoľvek záruky. Test bez chýb nezaručuje, že disk nezlyhá neskôr.'
  },
  license: 'Licencia MIT'
}
