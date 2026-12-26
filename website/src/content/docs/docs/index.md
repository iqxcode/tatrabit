---
title: Quick start
description: Run your first disk test without risking your data.
---

TatraBit tests a disk, USB drive or memory card block by block and shows where it is slow or damaged. This page takes you through a first test that keeps your data.

:::caution
Back up anything you need first. Even reading can worsen a disk that is already failing. See [Safety](/docs/safety/).
:::

![Main window with the three steps: disk, mode and test](../../../../../docs/home.png)

1. [Install TatraBit](/docs/installation/) and start it. On Windows it asks for administrator rights.
2. Connect the disk and choose **Select disk**. The list shows removable disks. For an internal disk, turn on **Show fixed disks** in Settings.
3. Leave the mode on **Read only**. The data on the disk is kept.
4. Choose **Start test**. On Linux and macOS you enter the administrator password now.
5. Watch the speed chart and the surface map. You can pause or cancel at any time.

When the test ends, TatraBit tells you whether it found errors and saves a report. [Reading the results](/docs/results/) explains what the numbers mean.

## How long it takes

Every block has to be read, so the time depends on the size and speed of the disk. As a guide, reading 1 TB at 150 MB/s takes about 1 hour 50 minutes. *Write and read* goes through the disk twice.

To get a quick impression, set a smaller range in [Settings](/docs/settings/), for example 0 to 10 %.
