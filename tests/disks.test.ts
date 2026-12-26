import { describe, expect, it } from 'vitest'
import { parseLsblk, type LsblkNode } from '../src/disks/linux'
import { parseMacDisks, parsePlist } from '../src/disks/mac'
import { posixError } from '../src/engine/device'

const node = (n: Partial<LsblkNode>): LsblkNode => ({ name: 'sdb', path: `/dev/${n.name ?? 'sdb'}`, type: 'disk', size: 1000, ...n })
const part = (mount: string | null, extra: Partial<LsblkNode> = {}): LsblkNode =>
  node({ name: 'p1', type: 'part', fstype: 'ext4', mountpoints: [mount], ...extra })
const card = (name: string): string => (name === 'mmcblk0' ? 'SD' : name === 'mmcblk1' ? 'MMC' : '')

describe('Linux', () => {
  it('rozlíši systémový, pevný a vymeniteľný disk', () => {
    const disks = parseLsblk(
      [
        // koreň na LVM v šifrovanom oddiele
        node({ name: 'nvme0n1', tran: 'nvme', children: [part(null, { children: [node({ name: 'luks', type: 'crypt', children: [part('/', { type: 'lvm' })] })] })] }),
        node({ name: 'sda', tran: 'sata', children: [part('/data')] }),
        node({ name: 'sdb', tran: 'usb', vendor: 'SanDisk ', model: 'Ultra', children: [part('/media/x', { label: 'FOTO' })] }),
        node({ name: 'mmcblk0', children: [part(null)] }),
        node({ name: 'mmcblk1' }),
        node({ name: 'mmcblk1boot0' }),
        node({ name: 'zram0', mountpoints: ['[SWAP]'] }),
        node({ name: 'loop0', type: 'loop' }),
        node({ name: 'sdc', size: 0 })
      ],
      card
    )
    expect(disks.map((d) => [d.id, d.system, d.removable])).toEqual([
      ['/dev/nvme0n1', true, false],
      ['/dev/sda', false, false],
      ['/dev/sdb', false, true],
      ['/dev/mmcblk0', false, true],
      ['/dev/mmcblk1', false, false]
    ])
    expect(disks[2]).toMatchObject({ name: 'SanDisk Ultra', bus: 'USB', volumes: [{ mount: '/media/x', label: 'FOTO', fs: 'ext4' }] })
  })

  it('USB disk s bežiacim systémom alebo swapom je systémový, nie vymeniteľný', () => {
    for (const mount of ['/', '/boot/efi', '[SWAP]', '/home']) {
      expect(parseLsblk([node({ tran: 'usb', rm: true, children: [part(mount)] })], card)[0]).toMatchObject({ system: true, removable: false })
    }
  })

  it('rozumie starému formátu lsblk', () => {
    const old = node({ rm: '1', ro: '0', size: '4000', children: [node({ type: 'part', mountpoint: '/mnt' })] })
    const root = node({ name: 'sda', rm: '0', children: [node({ type: 'part', mountpoint: '/' })] })
    expect(parseLsblk([root, old], card)[1]).toMatchObject({ size: 4000, removable: true, readOnly: false })
  })

  it('keď sa systém nedá určiť, chráni všetky pevné disky', () => {
    const disks = parseLsblk([node({ name: 'sda' }), node({ name: 'sdb', tran: 'usb' })], card)
    expect(disks.map((d) => d.system)).toEqual([true, false])
  })
})

const plist = (body: string): string =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n<plist version="1.0">\n${body}\n</plist>\n`

describe('macOS', () => {
  it('číta plist', () => {
    const xml = plist('<dict><key>A &amp; B</key><string>x &lt;1&gt;</string><key>n</key><integer>42</integer>\n<key>t</key><true/><key>e</key><string></string><key>s</key><string/><key>l</key><array><string>disk0</string><dict><key>k</key><false/></dict></array><key>z</key><array/><key>d</key><dict/></dict>')
    expect(parsePlist(xml)).toEqual({ 'A & B': 'x <1>', n: 42, t: true, e: '', s: '', l: ['disk0', { k: false }], z: [], d: {} })
  })

  const root = { ParentWholeDisk: 'disk3', APFSPhysicalStores: [{ APFSPhysicalStore: 'disk0s2' }] }
  const infos = [
    { DeviceIdentifier: 'disk0', Size: 500, Internal: true, RemovableMedia: false, MediaName: 'APPLE SSD', BusProtocol: 'Apple Fabric', WritableMedia: true },
    { DeviceIdentifier: 'disk4', Size: 32, Internal: false, RemovableMedia: true, MediaName: 'Ultra', BusProtocol: 'USB', WritableMedia: true },
    { DeviceIdentifier: 'disk5', Size: 64, Internal: true, RemovableMedia: true, MediaName: 'SD Reader', BusProtocol: 'Secure Digital', WritableMedia: false }
  ]
  const all: Parameters<typeof parseMacDisks>[1] = {
    AllDisksAndPartitions: [
      { DeviceIdentifier: 'disk0', Partitions: [{ DeviceIdentifier: 'disk0s2', Content: 'Apple_APFS' }] },
      { DeviceIdentifier: 'disk3', APFSPhysicalStores: [{ DeviceIdentifier: 'disk0s2' }], APFSVolumes: [{ VolumeName: 'Macintosh HD', MountPoint: '/' }] },
      { DeviceIdentifier: 'disk4', Partitions: [{ VolumeName: 'USB', MountPoint: '/Volumes/USB', Content: 'DOS_FAT_32' }] }
    ]
  }

  it('fyzický disk pod systémovým APFS kontajnerom je systémový', () => {
    const disks = parseMacDisks(infos, all, root)
    expect(disks.map((d) => [d.id, d.system, d.removable, d.readOnly])).toEqual([
      ['/dev/disk0', true, false, false],
      ['/dev/disk4', false, true, false],
      ['/dev/disk5', false, true, true]
    ])
    expect(disks[0].volumes).toEqual([{ mount: '/', label: 'Macintosh HD', fs: '' }])
    expect(disks[1].volumes[0].mount).toBe('/Volumes/USB')
  })

  it('bez údajov o systéme chráni pevné disky', () => {
    expect(parseMacDisks(infos, all, {}).map((d) => d.system)).toEqual([true, false, false])
  })
})

it('errno sa prekladá na zrozumiteľné chyby', () => {
  const e = (code: string): Error => Object.assign(new Error(code), { code })
  expect(posixError(e('EIO')).msg).toEqual({ key: 'win.1117', args: { code: 'EIO' } })
  expect(posixError(e('EBUSY')).msg.key).toBe('err.locked')
  expect(posixError(e('EXYZ')).msg).toEqual({ key: 'err.raw', args: { text: 'EXYZ' } })
})
