import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const DEFAULT_COLUMNS = [
  'system','epoch','group','section','sequence','layerNo','layerThick','cumThick',
  'lithology','lithDesc','dolomite','calcite','silica','clay','grainContent',
  'algaeContent','terrigenous','intercrystalPore','vugPore','frameworkPore',
  'fracture','porosity','permeability','samplePos','carbonIsotope','oxygenIsotope',
  'systemTract','sedCycle','cycle4','cycle3','facies','subFacies','microfacies',
  'microPhoto','fieldPhoto',
]

export const useWellData = create(
  persist(
    (set) => ({
      wellData: null,
      wellName: '',
      pixelsPerMeter: 2,
      visibleColumns: [...DEFAULT_COLUMNS],
      depthRange: { min: 0, max: 1000 },

      setWellData: (data) => set({ wellData: data }),
      setPixelsPerMeter: (v) => set({ pixelsPerMeter: Math.min(50, Math.max(2, v)) }),
      toggleColumn: (key) => set(s => ({
        visibleColumns: s.visibleColumns.includes(key)
          ? s.visibleColumns.filter(k => k !== key)
          : [...s.visibleColumns, key]
      })),
      setDepthRange: (range) => set({ depthRange: range }),
    }),
    {
      name: 'well-data-storage',
      // 序列化时去掉 photoImages（Image 对象不可序列化）
      partialize: (state) => ({
        ...state,
        wellData: state.wellData
          ? { ...state.wellData, photoImages: undefined }
          : null,
      }),
    }
  )
)
