# TatraBit

[Slovensky](README.sk.md)

TatraBit is an application for Windows, Linux and macOS that checks the whole surface of a disk, USB drive or memory card, block by block. It shows how fast each part of the disk is, marks bad and slow places, and saves a report you can keep.

![Test report with statistics, speed chart and surface map](docs/report.png)

> [!WARNING]
> **Risk of data loss.** *Write and read* mode permanently erases the data on the selected disk. Even reading alone can worsen a disk that is already failing. Back up your data before testing and check that the right disk is selected.
>
> You use this program **at your own risk**. It is provided "as is", without warranty of any kind, and the author is not liable for data loss or any other damage. A test without errors does not guarantee that the disk will not fail in the future.

## What it is good for

- checking a used or suspicious disk before you trust it with data
- finding out whether a USB drive or memory card really has the capacity it claims
- comparing real read and write speed across the whole disk
- keeping a record of a disk's condition

## How it works

![Main window: disk, mode, test](docs/home.png)

1. **Disk:** pick a disk from the list. Removable disks are shown by default; fixed and system disks have to be enabled in Settings.
2. **Mode:**
   - **Read only** reads every block. The data on the disk is kept.
   - **Write and read** writes test data to the disk, reads it back and compares it. This erases the disk.
   - **Random read** and **Random write and read** do the same, but go through the blocks in random order. Every block is still tested exactly once per pass. Consecutive blocks are at least 10 % of the tested range apart; you can change this in Settings. On hard disks this takes much longer, because the heads have to move for every block.
3. **Test:** watch the speed chart and the surface map. You can pause or cancel at any time.

When the test ends you get the average, median, minimum and maximum speed, block times and a list of errors. The report is saved as text, CSV and an image; you can also export it as JSON.

## Features

- speed chart by position on the disk, for reading and writing
- block time chart that shows the slowest block at each position (can be turned off in Settings)
- surface map with OK, slow and bad areas, separately for writing and reading
- block size from 64 KiB to 16 MiB, repeated passes, testing only part of the disk
- eight kinds of test data, including random data and a custom hex pattern
- detection of fake capacity
- retries on error, slow block threshold, stopping after a set number of errors
- Slovak, Czech, English and German, light and dark appearance

### Protection against mistakes

- The system disk is never written to, whatever the settings.
- Write mode always asks for confirmation; for fixed disks you also have to type a word.
- The disk is identified again right before the test starts, so a swapped USB drive is not erased by accident.

## Installation

Download the file for your system from [Releases](../../releases):

| System | File | Note |
|---|---|---|
| Windows 10 and 11, 64-bit | `…-windows-setup.exe` or `…-windows-portable.exe` (no installation) | asks for administrator rights on start |
| Debian, Ubuntu and derivatives, 64-bit | `…-linux-amd64.deb` | asks for the password when a test starts |
| Fedora and derivatives, 64-bit | `…-linux-x86_64.rpm` | asks for the password when a test starts |
| macOS, Apple Silicon | `…-macos-arm64.dmg` | asks for the password when a test starts |
| macOS, Intel | `…-macos-x64.dmg` | asks for the password when a test starts |

Administrator rights are needed because the program accesses the disk directly. On Linux and macOS only the testing process gets them, not the whole application.

The files are not signed with a paid certificate, so the system may warn you:

- **Windows:** in the SmartScreen window choose *More info* → *Run anyway*.
- **macOS:** after the first attempt to open the app, go to *System Settings → Privacy & Security* and choose *Open Anyway*. If a test ends with "Access denied", allow TatraBit *Full Disk Access* in the same place.

### Current state

This is an early version, so start with *Read only* mode and please report any problems.

- **Windows:** tested on a simulated disk.
- **Linux:** reading and writing tested on a virtual (loop) disk.
- **macOS:** not yet tried by a person on a real computer.

## Building from source

Requires [Node.js](https://nodejs.org) 22.12 or newer.

```
npm install
npm run dev:sim    # try it on a simulated disk, no administrator rights needed
npm start          # real disks; on Windows run the terminal as administrator
npm test
npm run dist       # raises the version and builds packages for the current system into dist/
```

Packages are built on the system they are for. Building the rpm package needs `rpmbuild`.

To publish a release, run `npm run bump`, commit, and push a tag with the same version, for example `v26.12.5`. GitHub Actions then builds packages for all systems and prepares a draft release.

Built with Electron, React and TypeScript. Versions follow [CalVer](https://calver.org): `YY.MM.build`.

Developed with AI assistance ([Claude](https://claude.com)).

## License

[MIT](LICENSE) © 2026 IQxCode, [iqxcode@gmail.com](mailto:iqxcode@gmail.com)
