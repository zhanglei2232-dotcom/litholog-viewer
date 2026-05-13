/**
 * 将文字按 maxWidth 换行，返回行数组
 */
export function wrapText(ctx, text, maxWidth) {
  if (!text) return []
  const chars = Array.from(text)
  const lines = []
  let line = ''
  for (const ch of chars) {
    const test = line + ch
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line)
      line = ch
    } else {
      line = test
    }
  }
  if (line) lines.push(line)
  return lines
}
