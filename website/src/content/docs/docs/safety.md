---
title: Safety
description: What can go wrong, and how TatraBit protects you from erasing the wrong disk.
---

:::danger[Risk of data loss]
**Write and read** permanently erases the data in the tested range. It cannot be recovered. Even **Read only** can worsen a disk that is already failing.
:::

## Before you start

- Back up your data. If the disk is already failing and holds data you need, save the data first and test later.
- Disconnect disks you are not going to test.
- Check the name and size of the selected disk.

## What TatraBit does for you

- **The system disk is never written to.** Showing it in Settings only allows reading.
- **Fixed and system disks are hidden** until you enable them.
- **Writing has to be confirmed.** For a fixed disk you also type a word.
- **The disk is identified again** right before the start by its path, size, serial number and unique ID. If it changed, the test does not start.
- **Volumes are dismounted before writing.** If a program is using the disk, the test stops with a message.
- **In Read only mode** the disk is opened without the right to write.

## Liability

You use TatraBit at your own risk. It is provided "as is", without warranty of any kind, and the author is not liable for data loss or any other damage. A test without errors does not guarantee that the disk will not fail in the future.
