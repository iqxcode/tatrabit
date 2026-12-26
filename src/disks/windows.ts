import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process'
import { createInterface } from 'node:readline'
import { MsgError } from '../shared/i18n'
import type { DiskInfo } from '../shared/types'

/**
 * Jeden trvalo bežiaci PowerShell: na každý riadok vstupu vypíše zoznam diskov ako jeden riadok JSON.
 * Štart PowerShellu trvá ~1 s, ďalšie dopyty sú rýchle. Skončí sám, keď sa zavrie stdin.
 */
const SCRIPT = `
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding $false
while ($null -ne [Console]::In.ReadLine()) {
  try {
    $wmi = @{}; Get-CimInstance Win32_DiskDrive | ForEach-Object { $wmi[[int]$_.Index] = $_ }
    $ld = @{}; Get-CimInstance Win32_LogicalDisk | ForEach-Object { $ld[$_.DeviceID] = $_ }
    $parts = @(Get-Partition -ErrorAction SilentlyContinue)
    $out = @(Get-Disk | Where-Object { $_.Size -gt 0 } | ForEach-Object {
      $d = $_; $w = $wmi[[int]$d.Number]
      $vols = @($parts | Where-Object { $_.DiskNumber -eq $d.Number -and [int][char]$_.DriveLetter -ne 0 } | ForEach-Object {
        $l = "$($_.DriveLetter):"; $v = $ld[$l]
        @{ mount = $l; label = "$($v.VolumeName)"; fs = "$($v.FileSystem)" }
      })
      $name = "$($d.FriendlyName)".Trim(); if (-not $name) { $name = "$($w.Model)".Trim() }
      @{ number = [int]$d.Number; name = $name; serial = "$($d.SerialNumber)".Trim(); uniqueId = "$($d.UniqueId)".Trim()
         bus = "$($d.BusType)"; size = [int64]$d.Size; media = "$($w.MediaType)"
         system = [bool]($d.IsBoot -or $d.IsSystem); readOnly = [bool]$d.IsReadOnly; offline = [bool]$d.IsOffline
         volumes = $vols }
    })
    $json = ConvertTo-Json @{ disks = $out } -Depth 5 -Compress
  } catch { $json = ConvertTo-Json @{ error = "$_" } -Compress }
  [Console]::Out.WriteLine($json); [Console]::Out.Flush()
}
`

const REMOVABLE_BUSES = new Set(['USB', 'SD', 'MMC', '1394'])

interface RawDisk extends Omit<DiskInfo, 'removable' | 'id'> {
  number: number
  media: string
}

let ps: ChildProcessWithoutNullStreams | null = null
let waiting: { resolve: (line: string) => void; reject: (e: Error) => void }[] = []

function helper(): ChildProcessWithoutNullStreams {
  if (ps) return ps
  const encoded = Buffer.from(SCRIPT, 'utf16le').toString('base64')
  const exe = `${process.env.SystemRoot ?? 'C:\\Windows'}\\System32\\WindowsPowerShell\\v1.0\\powershell.exe`
  const child = spawn(exe, ['-NoProfile', '-NonInteractive', '-EncodedCommand', encoded], { windowsHide: true })
  const drop = (): void => {
    if (ps === child) ps = null
    const w = waiting
    waiting = []
    w.forEach((x) => x.reject(new MsgError('err.list', { text: 'PowerShell' })))
  }
  child.on('error', drop)
  child.on('exit', drop)
  child.stdin.on('error', () => {})
  child.stderr.resume()
  createInterface({ input: child.stdout }).on('line', (line) => waiting.shift()?.resolve(line))
  return (ps = child)
}

export async function listWindowsDisks(): Promise<DiskInfo[]> {
  const child = helper()
  let timer: NodeJS.Timeout | undefined
  const line = await new Promise<string>((resolve, reject) => {
    waiting.push({ resolve, reject })
    timer = setTimeout(() => child.kill(), 30000)
    child.stdin.write('\n')
  }).finally(() => clearTimeout(timer))
  const data = JSON.parse(line) as { disks?: RawDisk[]; error?: string }
  if (!data.disks) throw new MsgError('err.list', { text: data.error ?? '' })
  return data.disks
    .sort((a, b) => a.number - b.number)
    .map(({ media, number, ...d }) => ({
      ...d,
      id: `\\\\.\\PhysicalDrive${number}`,
      name: d.name || `Disk ${number}`,
      removable: !d.system && (REMOVABLE_BUSES.has(d.bus) || /removable|external/i.test(media))
    }))
}

export const stopDiskHelper = (): void => void ps?.stdin.end()
