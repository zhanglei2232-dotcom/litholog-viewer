import { useWellData } from '../store/useWellData.js'

const COLUMN_LABELS = {
  system:'系', epoch:'统', group:'组', section:'段', sequence:'层序',
  layerNo:'层号', layerThick:'层厚', cumThick:'累计厚度', lithology:'岩性',
  lithDesc:'岩性描述', dolomite:'白云石%', calcite:'方解石%', silica:'硅质%',
  clay:'粘土%', grainContent:'颗粒%', algaeContent:'藻含量%', terrigenous:'陆源碎屑%',
  intercrystalPore:'晶间孔', vugPore:'溶孔', frameworkPore:'格架孔', fracture:'裂缝',
  porosity:'孔隙度%', permeability:'渗透率mD', samplePos:'取样',
  carbonIsotope:'δ¹³C', oxygenIsotope:'δ¹⁸O', systemTract:'体系域',
  sedCycle:'沉积旋回', cycle4:'四级旋回', cycle3:'三级旋回',
  facies:'相', subFacies:'亚相', microfacies:'微相',
}

const PPM_PRESETS = [2, 5, 10, 20, 50]

export default function ControlPanel({ onExport, onReset }) {
  const { wellName, pixelsPerMeter, visibleColumns, depthRange,
    setPixelsPerMeter, toggleColumn, setDepthRange } = useWellData()

  return (
    <div style={{ width: 240, minWidth: 240, borderRight: '2px solid #d1d5db', background: '#f8fafc', display: 'flex', flexDirection: 'column', height: '100vh', overflow: 'hidden' }}>
      {/* header */}
      <div style={{ background: '#1e3a5f', color: '#fff', padding: '12px 16px' }}>
        <div style={{ fontSize: '13px', opacity: 0.7 }}>当前井</div>
        <div style={{ fontSize: '15px', fontWeight: 600, marginTop: 2 }}>{wellName || '未加载'}</div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 16 }}>
        {/* depth range */}
        <section>
          <div style={sectionTitle}>深度范围 (m)</div>
          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            <label style={labelStyle}>
              从
              <input type="number" value={depthRange.min} onChange={e => setDepthRange({ ...depthRange, min: +e.target.value })} style={inputStyle} />
            </label>
            <label style={labelStyle}>
              到
              <input type="number" value={depthRange.max} onChange={e => setDepthRange({ ...depthRange, max: +e.target.value })} style={inputStyle} />
            </label>
          </div>
        </section>

        {/* zoom */}
        <section>
          <div style={sectionTitle}>缩放 (px/m)</div>
          <div style={{ display: 'flex', gap: 4, marginTop: 6, flexWrap: 'wrap' }}>
            {PPM_PRESETS.map(v => (
              <button key={v} onClick={() => setPixelsPerMeter(v)}
                style={{ padding: '3px 8px', borderRadius: 4, border: '1px solid #d1d5db', fontSize: 14, cursor: 'pointer', background: pixelsPerMeter === v ? '#1e3a5f' : '#fff', color: pixelsPerMeter === v ? '#fff' : '#374151' }}>
                {v}
              </button>
            ))}
          </div>
        </section>

        {/* columns */}
        <section>
          <div style={sectionTitle}>显示列</div>
          <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 3 }}>
            {Object.entries(COLUMN_LABELS).map(([key, label]) => (
              <label key={key} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 14, cursor: 'pointer', color: '#374151' }}>
                <input type="checkbox" checked={visibleColumns.includes(key)} onChange={() => toggleColumn(key)} style={{ cursor: 'pointer' }} />
                {label}
              </label>
            ))}
          </div>
        </section>
      </div>

      {/* actions */}
      <div style={{ padding: '12px 16px', borderTop: '1px solid #e5e7eb', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <button onClick={onExport} style={{ ...actionBtn, background: '#2563eb', color: '#fff' }}>导出高清 PNG</button>
        <button onClick={onReset} style={{ ...actionBtn, background: '#fff', color: '#374151' }}>重新上传</button>
      </div>
    </div>
  )
}

const sectionTitle = { fontSize: 11, fontWeight: 600, color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }
const labelStyle = { display: 'flex', alignItems: 'center', gap: 4, fontSize: 14, color: '#374151' }
const inputStyle = { width: 70, padding: '2px 4px', border: '1px solid #d1d5db', borderRadius: 4, fontSize: 14 }
const actionBtn = { padding: '7px 0', borderRadius: 6, border: '1px solid #d1d5db', cursor: 'pointer', fontSize: 13, fontWeight: 500, width: '100%' }
