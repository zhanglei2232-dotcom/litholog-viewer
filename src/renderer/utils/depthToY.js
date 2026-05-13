export function createDepthScale({ minDepth, maxDepth, canvasHeight, paddingTop = 0, paddingBottom = 0 }) {
  const drawHeight = canvasHeight - paddingTop - paddingBottom
  const range = maxDepth - minDepth
  const pixelsPerMeter = drawHeight / range

  return {
    depthToY: (depth) => paddingTop + (depth - minDepth) * pixelsPerMeter,
    yToDepth: (y) => minDepth + (y - paddingTop) / pixelsPerMeter,
    pixelsPerMeter,
  }
}

export function getDepthRange(wellData) {
  let minDepth = Infinity, maxDepth = -Infinity

  for (const arr of Object.values(wellData)) {
    if (!Array.isArray(arr)) continue
    for (const item of arr) {
      if (item.depthFrom != null) { minDepth = Math.min(minDepth, item.depthFrom); maxDepth = Math.max(maxDepth, item.depthTo) }
      if (item.depth != null) { minDepth = Math.min(minDepth, item.depth); maxDepth = Math.max(maxDepth, item.depth) }
    }
  }

  return { minDepth, maxDepth, totalThickness: maxDepth - minDepth }
}
