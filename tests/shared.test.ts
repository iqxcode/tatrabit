import { describe, expect, it } from 'vitest'
import { DEFAULT_SETTINGS, diskBlockReason, parseHexPattern, sanitizeSettings, type DiskInfo } from '../src/shared/types'

const disk = (d: Partial<DiskInfo>): DiskInfo => ({
  id: '/dev/sdb',
  name: 'x',
  serial: '',
  uniqueId: '',
  bus: 'USB',
  size: 1,
  removable: true,
  system: false,
  readOnly: false,
  offline: false,
  volumes: [],
  ...d
})

describe('ochrana diskov', () => {
  const all = { ...DEFAULT_SETTINGS, showFixedDisks: true, showSystemDisks: true }
  it('predvolene povolí iba vymeniteľné', () => {
    expect(diskBlockReason(disk({}), 'write', DEFAULT_SETTINGS)).toBeNull()
    expect(diskBlockReason(disk({ removable: false }), 'read', DEFAULT_SETTINGS)).not.toBeNull()
    expect(diskBlockReason(disk({ removable: false, system: true }), 'read', DEFAULT_SETTINGS)).not.toBeNull()
  })
  it('povolenie pevných nepovolí systémové', () => {
    const s = { ...DEFAULT_SETTINGS, showFixedDisks: true }
    expect(diskBlockReason(disk({ removable: false }), 'write', s)).toBeNull()
    expect(diskBlockReason(disk({ removable: false, system: true }), 'read', s)).not.toBeNull()
  })
  it('na systémový disk sa nedá zapisovať nikdy', () => {
    expect(diskBlockReason(disk({ system: true, removable: false }), 'read', all)).toBeNull()
    expect(diskBlockReason(disk({ system: true, removable: false }), 'write', all)).not.toBeNull()
  })
})

describe('nastavenia', () => {
  it('z nezmyslov spraví platné hodnoty', () => {
    expect(sanitizeSettings(null)).toEqual(DEFAULT_SETTINGS)
    const s = sanitizeSettings({ blockSize: 777, repeats: -5, rangeStart: 80, rangeEnd: 10, pattern: 'zle', customPattern: 'xyz' })
    expect(s).toMatchObject({ blockSize: 1048576, repeats: 1, rangeStart: 80, rangeEnd: 81, pattern: 'random' })
    expect(s.customPattern).toBe(DEFAULT_SETTINGS.customPattern)
  })
  it('hex vzor', () => {
    expect([...parseHexPattern('0xDE, ad:be ef')!]).toEqual([0xde, 0xad, 0xbe, 0xef])
    expect(parseHexPattern('ABC')).toBeNull()
    expect(parseHexPattern('')).toBeNull()
  })
})
