import { lookup } from 'node:dns/promises'
import { isIP } from 'node:net'

// IPv4のプライベート・予約済みアドレスを判定
function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number)

  if (
    parts.length !== 4 ||
    parts.some((part) => !Number.isInteger(part) || part < 0 || part > 255)
  ) {
    return true
  }

  const [a, b] = parts

  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51) ||
    (a === 203 && b === 0)
  )
}

// IPv6のローカル・予約済みアドレスを判定
function isPrivateIPv6(ip: string): boolean {
  const address = ip.toLowerCase().split('%')[0]

  return (
    address === '::' ||
    address === '::1' ||
    address.startsWith('fc') ||
    address.startsWith('fd') ||
    /^fe[89ab]/.test(address) ||
    address.startsWith('ff') ||
    address.startsWith('2001:db8:')
  )
}

// ホスト名が安全な公開IPに解決されるか確認
export async function isSafeMonitorUrl(url: URL): Promise<boolean> {
  const hostname = url.hostname.toLowerCase()

  if (hostname === 'localhost' || hostname.endsWith('.localhost')) {
    return false
  }

  const ipVersion = isIP(hostname)

  if (ipVersion === 4) {
    return !isPrivateIPv4(hostname)
  }

  if (ipVersion === 6) {
    return !isPrivateIPv6(hostname)
  }

  try {
    const addresses = await lookup(hostname, { all: true })

    if (addresses.length === 0) {
      return false
    }

    return addresses.every(({ address, family }) => {
      if (family === 4) {
        return !isPrivateIPv4(address)
      }

      if (family === 6) {
        return !isPrivateIPv6(address)
      }

      return false
    })
  } catch {
    return false
  }
}