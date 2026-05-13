export function parseIntervalFile(text) {
  return text.split('\n').slice(1).filter(l => l.trim()).map(line => {
    const cols = line.trim().split(/\s+/)
    const description = cols.slice(3).join(' ').replace(/0x0D0x0A/g, '\n')
    return { wellName: cols[0], depthFrom: +cols[1], depthTo: +cols[2], description }
  })
}
