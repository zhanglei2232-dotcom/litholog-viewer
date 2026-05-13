export function parsePointFile(text) {
  return text.split('\n').slice(1).filter(l => l.trim()).map(line => {
    const cols = line.trim().split(/\s+/)
    return { wellName: cols[0], depth: +cols[1], tvd: +cols[2], value: +cols[3] }
  })
}
