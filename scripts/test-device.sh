#!/bin/sh
# Vytvorí dočasný disk (Linux: súbor cez loop, macOS: disk v pamäti), pripojí ho a spustí nad ním test zariadenia.
# Skutočných diskov sa nedotkne. Vyžaduje root: sudo env "PATH=$PATH" sh scripts/test-device.sh
set -eu
cd "$(dirname "$0")/.."
[ "$(id -u)" = 0 ] || { echo "Spusti ako root" >&2; exit 1; }

SIZE=67108864

if [ "$(uname)" = Darwin ]; then
  DEVICE=$(hdiutil attach -nomount "ram://$((SIZE / 512))" | awk '{print $1}')
  trap 'hdiutil detach -force "$DEVICE" >/dev/null || true' EXIT
  diskutil eraseDisk HFS+ TATRABIT "$DEVICE"
  MOUNT=/Volumes/TATRABIT
else
  WORK=$(mktemp -d)
  MOUNT="$WORK/mnt"
  mkdir "$MOUNT"
  truncate -s "$SIZE" "$WORK/disk.img"
  DEVICE=$(losetup --find --show "$WORK/disk.img")
  trap 'umount "$MOUNT" 2>/dev/null || true; losetup -d "$DEVICE"; rm -f "$WORK/disk.img"; rmdir "$MOUNT" "$WORK"' EXIT
  mkfs.ext4 -q "$DEVICE"
  mount "$DEVICE" "$MOUNT"
fi

echo "Testovacie zariadenie: $DEVICE"
TATRABIT_TEST_DEVICE="$DEVICE" TATRABIT_TEST_SIZE="$SIZE" TATRABIT_TEST_MOUNT="$MOUNT" \
  node node_modules/vitest/vitest.mjs run --config vitest.device.config.mts
