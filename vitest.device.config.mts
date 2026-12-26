import { defineConfig } from 'vitest/config'

/** Test nad blokovým zariadením; spúšťať iba cez scripts/test-device.sh. */
export default defineConfig({
  test: { include: ['tests/device/*.device.ts'], testTimeout: 60000, fileParallelism: false }
})
