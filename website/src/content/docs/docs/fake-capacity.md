---
title: Checking for fake capacity
description: Find out whether a USB drive or memory card really has the space it claims.
---

A counterfeit drive reports more space than it has. Writing past the real end either overwrites older data or is silently thrown away. You usually notice only when files turn out to be damaged.

:::danger
This test erases the drive. Copy your files elsewhere first.
:::

1. In Settings, check that **Data to write** is **Random data** or **Sector address**. Random data is the default.
2. Check that **Verification** is **After writing the whole disk**. This is also the default.
3. Leave the range at 0 to 100 %.
4. Select the drive, choose **Write and read** and start the test.

## What a fake looks like

Writing finishes normally, then verification reports a large continuous area of errors. A genuine drive passes without them.

## Why the settings matter

- With a constant pattern such as zeros, every block looks the same, so TatraBit could not tell that one block replaced another.
- Verifying right after each block reads the data before it is overwritten, possibly from the drive's own cache. The fake would pass.
