---
title: Test modes
description: The four test modes and when to use each one.
---

| Mode | Data on the disk | Good for |
|---|---|---|
| Read only | kept | a disk you still use, a first check |
| Write and read | erased | a new, used or suspicious disk with nothing on it |
| Random read | kept | speed when jumping around the disk |
| Random write and read | erased | the same, including writing |

## Read only

Reads every block and records its time. It finds blocks that cannot be read and blocks that take too long. It cannot tell whether the data is correct, because it does not know what should be there.

## Write and read

Writes test data, reads it back and compares it. It also finds blocks that return different data than was written, and drives with [fake capacity](/docs/fake-capacity/). After the test the disk has to be formatted again.

By default the whole range is written first and verified afterwards. You can change this with **Verification** in [Settings](/docs/settings/).

## Random order

Both modes can go through the blocks in random order. Every block is still tested exactly once per pass. Consecutive blocks are at least 10 % of the tested range apart. You can set this from 0 to 25 %.

On hard disks this takes much longer, because the heads have to move for every block.
