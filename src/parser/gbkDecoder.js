export function decodeGBK(arrayBuffer) {
  try {
    return new TextDecoder('gbk').decode(arrayBuffer)
  } catch {
    return new TextDecoder('cp936').decode(arrayBuffer)
  }
}
