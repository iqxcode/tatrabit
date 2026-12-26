---
title: Settings
description: Every setting, its default value and what it changes.
---

## Disk list

| Setting | Default | What it does |
|---|---|---|
| Show fixed disks | off | adds internal disks to the list |
| Show system disks | off | allows them to be read; writing is always blocked |

## Test

| Setting | Default | What it does |
|---|---|---|
| Block size | 1 MiB | 64 KiB to 16 MiB. A smaller block locates a fault more precisely, a larger one is faster |
| Number of passes | 1 | 1 to 100 |
| Range start and end | 0 and 100 % | tests only part of the disk |
| Random block spacing | 10 % | smallest distance between consecutive blocks in random modes, 0 to 25 % |
| Extra attempts on error | 2 | 0 to 10 |
| Slow block above | 500 ms | blocks over this time count as slow |
| Stop after this many errors | 0 | 0 means the test always runs to the end |

## Writing

| Setting | Default | What it does |
|---|---|---|
| Data to write | Random data | see below |
| Verification | After writing the whole disk | the other choice is right after each block, which does not reveal fake capacity |
| Write without caching | on | slower, but speeds and errors are more accurate |
| Force volumes to dismount | off | dismounts them even if a program has files open on the disk |

The test data can be random data, the sector address, all zeros, all ones, `0x55`, `0xAA`, a custom hex pattern such as `DE AD BE EF`, or a cycle `0x55 → 0xAA → 0xFF → 0x00` that changes with each pass. Set four passes to use the whole cycle.

## Application

| Setting | Default | What it does |
|---|---|---|
| Show the block time chart | on | the table and the report always include it |
| Keep the computer awake during a test | on | prevents sleep |
| Notify when the test ends | on | shows a notification if the window is in the background |
| Save the report automatically | on | text, CSV and an image |
| Appearance | Same as system | light or dark |

The language is in the top bar: Slovak, Czech, English or German.
