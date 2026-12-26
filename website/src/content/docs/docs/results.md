---
title: Reading the results
description: What the statistics, charts, surface map and report files mean.
---

![Report with statistics, charts, surface map and errors](../../../../../docs/report.png)

*A simulated disk with deliberate faults.*

## Is the disk all right?

- **No errors, no slow blocks:** the test found no problem.
- **Slow blocks only:** test again. If the same places stay slow, watch the disk and keep a backup. A single slow block can also be caused by another program using the disk.
- **Bad blocks:** do not trust the disk with data you need. First rule out the cable, port or reader by testing with another one.

## Statistics

Average speed covers all transferred data. Median, minimum and maximum come from individual full blocks over all passes. Only the time spent reading and writing is counted, not preparing and comparing data.

## Charts

- **Speed by position** shows where on the disk the speed changes. Hard disks normally slow down towards the end. A drive that starts fast and then drops while writing has probably filled its cache.
- **Slowest block time** shows the slowest block at each position, so a single problem is not lost in the average.

With several passes, the charts show the last one.

## Surface map

Each cell is 0.1 % of the tested range. In write modes the top half is writing and the bottom half is reading.

| State | Meaning |
|---|---|
| OK | all blocks were processed in time |
| slow | a block exceeded the time limit, or succeeded only after a retry |
| error | a block could not be read or written, or returned different data |
| not tested | the test has not got here |

## Report files

After each test the report is saved automatically. **Reports folder** opens its location, and **Save report…** saves a copy elsewhere.

- **Text:** settings, statistics and the list of errors. Up to 10,000 errors are listed; the total count is always exact.
- **CSV:** speed, slowest block time and state for each of the 1,000 positions, separated by semicolons.
- **PNG:** the picture above.
- **JSON:** all data, only when you save it yourself.

Reports contain the serial number of the disk. Remove it before you publish them if you do not want to share it.
