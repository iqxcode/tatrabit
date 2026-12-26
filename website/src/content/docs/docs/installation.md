---
title: Installation
description: Which file to download for Windows, Linux and macOS, and how to open it.
---

Download the file for your system from [GitHub Releases](https://github.com/iqxcode/tatrabit/releases).

| System | File |
|---|---|
| Windows 10 and 11, 64-bit | `…-windows-setup.exe`, or `…-windows-portable.exe` without installation |
| Debian, Ubuntu and derivatives, 64-bit | `…-linux-amd64.deb` |
| Fedora and derivatives, 64-bit | `…-linux-x86_64.rpm` |
| macOS, Apple Silicon | `…-macos-arm64.dmg` |
| macOS, Intel | `…-macos-x64.dmg` |

## Windows

Run the file. The program is not signed with a paid certificate, so SmartScreen may stop it. Choose **More info**, then **Run anyway**.

TatraBit asks for administrator rights every time it starts, because it accesses the disk directly.

## Linux

Install the package from the folder you downloaded it to:

```sh
sudo apt install ./TatraBit-*-linux-amd64.deb      # Debian, Ubuntu
sudo dnf install ./TatraBit-*-linux-x86_64.rpm     # Fedora
```

The password is requested when a test starts. Only the testing process runs as root, not the whole application. There is no AppImage, because root cannot see files mounted by your user.

## macOS

1. Open the `.dmg` and move TatraBit to Applications.
2. Try to open it. macOS will refuse, because the app is not notarized by Apple.
3. Go to **System Settings → Privacy & Security** and choose **Open Anyway**.

The password is requested when a test starts. If a test ends with "Access denied", allow TatraBit **Full Disk Access** in the same place.

:::note
Nobody has tried the macOS version on a real computer yet. Please [report](https://github.com/iqxcode/tatrabit/issues) how it goes.
:::

## Check the download

Each release includes `SHA256SUMS.txt`. Compare its line for your file with the output of:

```sh
sha256sum <file>          # Linux
shasum -a 256 <file>      # macOS
certutil -hashfile <file> SHA256   # Windows
```
