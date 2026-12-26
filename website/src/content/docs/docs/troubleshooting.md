---
title: Troubleshooting
description: Common messages and what to do about them.
---

## My disk is not in the list

- Internal disks are hidden. Turn on **Show fixed disks** in Settings. Some external disks also report themselves as fixed.
- Try another port or cable. The list refreshes by itself.

## The volume could not be locked

A program is using the disk. Close open files and file manager windows. If that does not help, turn on **Force volumes to dismount** in Settings. Programs with open files may lose unsaved work.

## Access denied

- **Windows:** run TatraBit as administrator.
- **macOS:** allow TatraBit **Full Disk Access** in System Settings → Privacy & Security.

## The pkexec program is missing

On Linux, install the `polkit` package (`pkexec` or `policykit-1` on Debian and Ubuntu).

## The disk was disconnected or stopped responding

Check the cable and power, and connect the disk directly rather than through a hub. If it keeps happening with another cable and port, the disk itself is probably failing.

## The disk is write-protected

Memory cards and some USB drives have a physical switch. Some flash drives also switch to read-only permanently when they wear out.

## Windows wants to format the disk after a test

This is expected after *Write and read*, because the file system was erased. Format the disk if the test found no errors.

## The speed is lower than advertised

Check that the disk is in a fast enough port. Manufacturers usually state the best case. A larger block size can also help.

## Something else

[Open an issue](https://github.com/iqxcode/tatrabit/issues) with your system, the TatraBit version and the text report. Remove the serial number of the disk first.
