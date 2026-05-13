import { decodeGBK } from './gbkDecoder.js'
import { parseIntervalFile } from './intervalParser.js'
import { parsePointFile } from './pointParser.js'

const INTERVAL_MAP = {
  '岩性.txt': 'lithology',
  '岩性_1.txt': 'lithologyAlt',
  '层厚.txt': 'layerThick',
  '层号.txt': 'layerNo',
  '累计厚度.txt': 'cumThick',
  '段.txt': 'section',
  '组.txt': 'group',
  '统.txt': 'epoch',
  '系.txt': 'system',
  '层序.txt': 'sequence',
  '亚相.txt': 'subFacies',
  '微相.txt': 'microfacies',
  '相.txt': 'facies',
  '体系域.txt': 'systemTract',
  '沉积旋回.txt': 'sedCycle',
  '三级.txt': 'cycle3',
  '四级.txt': 'cycle4',
  '岩性描述.txt': 'lithDesc',
  '岩性描述_1.txt': 'lithDescAlt',
  '镜下照片.txt': 'microPhoto',
  '野外照片.txt': 'fieldPhoto',
}

const POINT_MAP = {
  '白云石.txt': 'dolomite',
  '方解石.txt': 'calcite',
  '硅质.txt': 'silica',
  '粘土.txt': 'clay',
  '颗粒含量.txt': 'grainContent',
  '藻含量.txt': 'algaeContent',
  '陆源碎屑.txt': 'terrigenous',
  '晶间孔.txt': 'intercrystalPore',
  '溶孔.txt': 'vugPore',
  '格架孔.txt': 'frameworkPore',
  '裂缝.txt': 'fracture',
  '孔隙度.txt': 'porosity',
  '渗透率.txt': 'permeability',
  '取样位置.txt': 'samplePos',
  'C同位素.txt': 'carbonIsotope',
  'O同位素.txt': 'oxygenIsotope',
}

export function parseAllFiles(fileMap) {
  const wellData = {}
  for (const [filename, buffer] of fileMap) {
    const text = decodeGBK(buffer)
    if (INTERVAL_MAP[filename]) {
      wellData[INTERVAL_MAP[filename]] = parseIntervalFile(text)
    } else if (POINT_MAP[filename]) {
      wellData[POINT_MAP[filename]] = parsePointFile(text)
    }
  }
  return wellData
}

export function parseAllFilesFromText(textMap) {
  const wellData = {}
  for (const [filename, text] of textMap) {
    if (INTERVAL_MAP[filename]) {
      wellData[INTERVAL_MAP[filename]] = parseIntervalFile(text)
    } else if (POINT_MAP[filename]) {
      wellData[POINT_MAP[filename]] = parsePointFile(text)
    }
  }
  return wellData
}
