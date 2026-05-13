# 地质综合柱状图 Web 项目 — Cursor 开发指南

> 基于「胡家坝」原图 + 「南江杨坝」数据包，用 Vibe Coding 方式在浏览器端还原专业地质综合柱状图

---

## 一、项目整体认知

### 1.1 图件结构解析（参照原图从左到右）

| 列序 | 列名 | 数据来源文件 | 类型 |
|------|------|-------------|------|
| 1 | 系 | 系.txt | 区间标注 |
| 2 | 统 | 统.txt | 区间标注 |
| 3 | 组 | 组.txt | 区间标注 |
| 4 | 段 | 段.txt | 区间标注 |
| 5 | 层序 | 层序.txt | 区间标注（SQ1-SQ4） |
| 6 | 层号 | 层号.txt | 每层编号 |
| 7 | 层厚(m) | 层厚.txt | 数字 |
| 8 | 累计厚度(m) | 累计厚度.txt | 数字 |
| 9 | 数据统计（岩性填充） | 岩性.txt + 岩性_1.txt | 矩形填色 |
| 10 | 数据描述 | 岩性描述.txt | 文本注释 |
| 11 | 白云石 % | 白云石.txt | 点状散点图（0-100）|
| 12 | 方解石 % | 方解石.txt | 点状散点图（0-100）|
| 13 | 硅质 % | 硅质.txt | 点状散点图（0-100）|
| 14 | 粘土 % | 粘土.txt | 点状散点图（0-100）|
| 15 | 颗粒含量 % | 颗粒含量.txt | 点状散点图（0-100）|
| 16 | 藻含量 % | 藻含量.txt | 点状散点图（0-100）|
| 17 | 陆源碎屑 % | 陆源碎屑.txt | 点状散点图（0-100）|
| 18 | 晶间孔 | 晶间孔.txt | 点状散点图 |
| 19 | 溶孔 | 溶孔.txt | 点状散点图 |
| 20 | 格架孔 | 格架孔.txt | 点状散点图 |
| 21 | 裂缝 | 裂缝.txt | 点状散点图 |
| 22 | 孔隙度(%) | 孔隙度.txt | 折线图 |
| 23 | 渗透率(mD) | 渗透率.txt | 折线图 |
| 24 | 取样位置 | 取样位置.txt | 三角形标记 |
| 25 | 岩心照片 | 砂岩.png / 杨坝.JPG | 图片条带 |
| 26 | 野外照片 | — | 图片 |
| 27 | C同位素 | C同位素.txt | 折线图 |
| 28 | O同位素 | O同位素.txt | 折线图 |
| 29 | 石系域(体系域) | 体系域.txt（HST/TST） | 区间色块 |
| 30 | 沉积旋回 | 沉积旋回.txt | 三角旋回图 |
| 31 | 四级旋回 | 四级.txt | 三角旋回图 |
| 32 | 三级旋回 | 三级.txt | 三角旋回图 |
| 33 | 相 | 相.txt | 区间标注 |
| 34 | 亚相 | 亚相.txt | 区间标注 |
| 35 | 微相 | 微相.txt | 区间标注 |

### 1.2 数据文件格式规律

所有 txt 文件均为 **GBK 编码**，分两类：

**区间类（有开始/结束深度）：**
```
井名  开始深度(米)  结束深度(米)  文本描述/颜色/代码
南江杨坝  9.700  17.000  泥晶灰岩  深灰色
```

**点值类（单深度点）：**
```
井名  开始深度(米)  开始垂深(米)  数据值
南江杨坝  14.366  14.366  92.000
```

---

## 二、技术选型

```
前端框架：React 18 + Vite
图表渲染：Canvas 2D API（手动绘制，不用 echarts/d3，性能最佳）
样式：Tailwind CSS
文件解析：自写 GBK 解码器（iconv-lite 或 TextDecoder）
构建工具：Vite
```

**为什么用 Canvas 而不是 SVG/EChart？**
- 柱状图列数多（35列）、数据行数多（500-800行），SVG 会卡顿
- Canvas 可精确控制每个像素，与原图最接近
- 支持高分辨率导出为 PNG

---

## 三、项目目录结构

```
litholog-viewer/
├── public/
│   └── sample-data/           # 放示例数据文件（可删）
├── src/
│   ├── main.jsx
│   ├── App.jsx                 # 根组件，管理文件上传和数据状态
│   ├── components/
│   │   ├── FileUploader.jsx    # 文件夹/zip上传组件
│   │   ├── LithoChart.jsx      # 主画布组件（Canvas渲染入口）
│   │   └── DepthRuler.jsx      # 深度刻度尺（固定左侧）
│   ├── renderer/
│   │   ├── index.js            # 总渲染调度器
│   │   ├── columns/
│   │   │   ├── StrataColumn.js     # 地层列（系/统/组/段/层序）
│   │   │   ├── LayerInfoColumn.js  # 层号/层厚/累计厚度
│   │   │   ├── LithologyColumn.js  # 岩性填充列
│   │   │   ├── ScatterColumn.js    # 矿物含量散点列
│   │   │   ├── LineColumn.js       # 孔隙度/渗透率折线列
│   │   │   ├── PhotoColumn.js      # 岩心照片列
│   │   │   ├── IsotopeColumn.js    # C/O同位素列
│   │   │   ├── CycleColumn.js      # 旋回三角列
│   │   │   └── FaciesColumn.js     # 相/亚相/微相列
│   │   └── utils/
│   │       ├── depthToY.js         # 深度→像素转换
│   │       └── lithologyColor.js   # 岩性名称→填充颜色/花纹
│   ├── parser/
│   │   ├── index.js            # 解析入口，分发给各子解析器
│   │   ├── gbkDecoder.js       # GBK 转 UTF-8
│   │   ├── intervalParser.js   # 解析区间类文件
│   │   └── pointParser.js      # 解析点值类文件
│   └── store/
│       └── useWellData.js      # Zustand 全局数据 store
├── index.html
├── vite.config.js
├── tailwind.config.js
└── package.json
```

---

## 四、分步实现（按顺序给 Cursor 下指令）

---

### Step 1 — 初始化项目

**在 Cursor 终端执行：**
```bash
npm create vite@latest litholog-viewer -- --template react
cd litholog-viewer
npm install
npm install zustand iconv-lite tailwindcss @tailwindcss/vite
npx tailwindcss init -p
```

**给 Cursor 的 Prompt：**
```
帮我在 src/App.jsx 中创建一个双栏布局：
- 左侧是文件上传区域（可拖拽上传整个文件夹或 zip 包）
- 右侧是图表展示区域（暂时显示"待渲染"占位文本）
使用 Tailwind CSS 样式，整体背景白色，专业工程图纸风格。
```

---

### Step 2 — 文件解析器

**给 Cursor 的 Prompt：**
```
在 src/parser/ 目录下创建以下文件：

1. gbkDecoder.js
   - 导出函数 decodeGBK(arrayBuffer)
   - 使用 TextDecoder('gbk') 将 ArrayBuffer 转为 UTF-8 字符串
   - 如果浏览器不支持 gbk，fallback 到 cp936

2. intervalParser.js
   - 导出函数 parseIntervalFile(text)
   - 跳过第一行（表头）
   - 按空白符分割每行，提取：wellName, depthFrom, depthTo, description（第4列及之后合并）
   - 清理 description 中的 "0x0D0x0A" 替换为换行符
   - 返回数组 [{wellName, depthFrom, depthTo, description}]

3. pointParser.js
   - 导出函数 parsePointFile(text)
   - 跳过第一行（表头）
   - 提取：wellName, depth, tvd, value（数字）
   - 返回数组 [{wellName, depth, tvd, value}]

4. index.js（解析总入口）
   - 导出函数 parseAllFiles(fileMap)
   - fileMap 是 { filename: ArrayBuffer } 的 Map
   - 根据文件名判断类型并分发给对应解析器
   - 文件名到字段的映射表：
     岩性.txt → lithology（interval，含颜色字段）
     岩性_1.txt → lithologyAlt
     层厚.txt → layerThick（interval）
     层号.txt → layerNo（interval）
     累计厚度.txt → cumThick（interval）
     段.txt → section（interval）
     组.txt → group（interval）
     统.txt → epoch（interval）
     系.txt → system（interval）
     层序.txt → sequence（interval）
     亚相.txt → subFacies（interval）
     微相.txt → microfacies（interval）
     相.txt → facies（interval）
     体系域.txt → systemTract（interval）
     沉积旋回.txt → sedCycle（interval）
     三级.txt → cycle3（interval）
     四级.txt → cycle4（interval）
     段.txt → stage（interval）
     白云石.txt → dolomite（point）
     方解石.txt → calcite（point）
     硅质.txt → silica（point）
     粘土.txt → clay（point）
     颗粒含量.txt → grainContent（point）
     藻含量.txt → algaeContent（point）
     陆源碎屑.txt → terrigenous（point）
     晶间孔.txt → intercrystalPore（point）
     溶孔.txt → vugPore（point）
     格架孔.txt → frameworkPore（point）
     裂缝.txt → fracture（point）
     孔隙度.txt → porosity（point）
     渗透率.txt → permeability（point）
     取样位置.txt → samplePos（point）
     C同位素.txt → carbonIsotope（point）
     O同位素.txt → oxygenIsotope（point）
     岩性描述.txt → lithDesc（interval）
     岩性描述_1.txt → lithDescAlt（interval）
   - 返回 wellData 对象包含以上所有字段
```

---

### Step 3 — 文件上传组件

**给 Cursor 的 Prompt：**
```
创建 src/components/FileUploader.jsx：
- 支持拖拽上传文件夹（webkitdirectory 属性）
- 支持点击选择多个 txt 文件
- 上传后遍历所有文件，读取为 ArrayBuffer
- 调用 parseAllFiles(fileMap) 解析数据
- 解析完成后通过 props.onDataLoaded(wellData) 回调传出
- 显示已识别的文件列表和解析状态
- 使用拖拽高亮效果，显示"拖拽数据文件夹到此处"
```

---

### Step 4 — 深度坐标系工具函数

**给 Cursor 的 Prompt：**
```
创建 src/renderer/utils/depthToY.js：

导出函数 createDepthScale(options)：
- options: { minDepth, maxDepth, canvasHeight, paddingTop, paddingBottom }
- 返回函数 depthToY(depth)，将深度值线性映射到 canvas Y 坐标
- 同时返回 yToDepth(y) 反向函数
- 返回 pixelsPerMeter 每米对应像素数

导出函数 getDepthRange(wellData)：
- 从所有数据中计算全局 minDepth 和 maxDepth
- 返回 { minDepth, maxDepth, totalThickness }
```

---

### Step 5 — 岩性颜色映射

**给 Cursor 的 Prompt：**
```
创建 src/renderer/utils/lithologyColor.js：

导出对象 LITHOLOGY_STYLES，将岩性名称映射到样式：
{
  "泥晶灰岩":       { fillColor: "#a8d8a8", pattern: "solid" },
  "纹层状藻云岩":   { fillColor: "#f5deb3", pattern: "wavy" },
  "粉砂质泥岩":     { fillColor: "#c8a882", pattern: "dotted" },
  "白云质砾岩":     { fillColor: "#d4a058", pattern: "gravel" },
  "藻纹层白云岩":   { fillColor: "#90ee90", pattern: "laminated" },
  "含砂屑白云岩":   { fillColor: "#ffe4b5", pattern: "sandy" },
  "泥晶白云岩":     { fillColor: "#b0c4de", pattern: "solid" },
  // 默认
  "default":        { fillColor: "#e8e8e8", pattern: "solid" }
}

导出函数 drawLithologyPattern(ctx, x, y, width, height, lithologyName)：
- 根据 LITHOLOGY_STYLES 获取样式
- 先用 fillColor 填充矩形背景
- 再根据 pattern 类型绘制花纹：
  - solid: 纯色
  - wavy: 水平波浪线（每4px一条）
  - dotted: 点阵（每6px一个点）
  - gravel: 不规则砾石轮廓
  - laminated: 细水平线
  - sandy: 随机小点

导出函数 hexToRgb(hex) 辅助函数
```

---

### Step 6 — 主画布组件框架

**给 Cursor 的 Prompt：**
```
创建 src/components/LithoChart.jsx：

1. 接收 props: { wellData }
2. 使用 useRef 创建 canvasRef，canvas 宽度固定 2400px，高度根据深度范围自动计算（约 1200px 每 100m）
3. 使用 useEffect 监听 wellData 变化，调用 renderChart(canvas, wellData)
4. 画布外层容器支持水平+垂直滚动（overflow: scroll）
5. 顶部固定表头（sticky top-0），显示各列名称
6. 左侧固定深度刻度尺，每10m一个小刻度，每50m一个大刻度+数字
7. 添加缩放控制按钮（+ / -），调整 pixelsPerMeter（默认10px/m，范围2-50）
8. 添加导出PNG按钮，调用 canvas.toBlob() 下载

列宽配置对象（可调整）：
const COLUMN_CONFIG = [
  { key: 'system',     label: '系',       width: 30 },
  { key: 'epoch',      label: '统',       width: 30 },
  { key: 'group',      label: '组',       width: 30 },
  { key: 'section',    label: '段',       width: 40 },
  { key: 'sequence',   label: '层序',     width: 35 },
  { key: 'layerNo',    label: '层号',     width: 35 },
  { key: 'layerThick', label: '层厚(m)',  width: 40 },
  { key: 'cumThick',   label: '累计(m)',  width: 40 },
  { key: 'lithology',  label: '岩性',     width: 60 },
  { key: 'lithDesc',   label: '岩性描述', width: 120 },
  { key: 'dolomite',   label: '白云石%',  width: 50 },
  { key: 'calcite',    label: '方解石%',  width: 50 },
  { key: 'silica',     label: '硅质%',   width: 50 },
  { key: 'clay',       label: '粘土%',   width: 50 },
  { key: 'grainContent',label:'颗粒%',   width: 50 },
  { key: 'algaeContent',label:'藻含量%', width: 50 },
  { key: 'terrigenous',label: '陆源碎屑%',width:50 },
  { key: 'intercrystalPore',label:'晶间孔',width:40},
  { key: 'vugPore',    label: '溶孔',    width: 40 },
  { key: 'frameworkPore',label:'格架孔', width: 40 },
  { key: 'fracture',   label: '裂缝',    width: 40 },
  { key: 'porosity',   label: '孔隙度%', width: 60 },
  { key: 'permeability',label:'渗透率mD',width: 60 },
  { key: 'samplePos',  label: '取样',    width: 30 },
  { key: 'photo',      label: '岩心照片',width: 80 },
  { key: 'carbonIsotope',label:'δ¹³C',  width: 60 },
  { key: 'oxygenIsotope',label:'δ¹⁸O',  width: 60 },
  { key: 'systemTract',label:'体系域',   width: 40 },
  { key: 'sedCycle',   label: '沉积旋回',width: 40 },
  { key: 'cycle4',     label: '四级旋回',width: 40 },
  { key: 'cycle3',     label: '三级旋回',width: 40 },
  { key: 'facies',     label: '相',      width: 40 },
  { key: 'subFacies',  label: '亚相',    width: 40 },
  { key: 'microfacies',label: '微相',    width: 40 },
]
```

---

### Step 7 — 各列渲染器实现

#### 7.1 地层列（系/统/组/段/层序）

**给 Cursor 的 Prompt：**
```
创建 src/renderer/columns/StrataColumn.js：

导出函数 renderStrataColumn(ctx, config)：
config: { data, x, columnWidth, depthToY, minDepth, maxDepth }

1. 遍历 data（区间数组），对每个区间：
   - 计算 y1 = depthToY(item.depthFrom), y2 = depthToY(item.depthTo)
   - 绘制矩形边框（0.5px 灰色线）
   - 在矩形中央绘制竖向文字（ctx.save → translate → rotate(-PI/2) → fillText → ctx.restore）
   - 文字颜色黑色，字体 10px Arial
2. 相邻相同描述的区间合并显示（只画一个大格子）
3. 最外框用1px黑色描边
```

#### 7.2 岩性填充列

**给 Cursor 的 Prompt：**
```
创建 src/renderer/columns/LithologyColumn.js：

导出函数 renderLithologyColumn(ctx, config)：
config: { data, x, columnWidth, depthToY }

1. 遍历岩性数据
2. 对每个区间调用 drawLithologyPattern(ctx, x, y1, columnWidth, y2-y1, item.description)
3. 绘制区间边框线（0.5px）
4. 在每个区间右侧 2px 处绘制颜色指示块（如有颜色字段）
```

#### 7.3 散点图列（矿物含量/孔隙类型）

**给 Cursor 的 Prompt：**
```
创建 src/renderer/columns/ScatterColumn.js：

导出函数 renderScatterColumn(ctx, config)：
config: { data, x, columnWidth, depthToY, minValue, maxValue, dotColor, dotSize }

1. minValue 默认 0, maxValue 默认 100
2. 对每个点 item：
   - y = depthToY(item.depth)
   - xOffset = x + (item.value - minValue) / (maxValue - minValue) * columnWidth
   - 绘制实心圆点，半径 dotSize（默认2），颜色 dotColor
3. 绘制列边框
4. 绘制零线（x位置对应value=0的竖线，0.5px灰虚线）
```

#### 7.4 折线图列（孔隙度/渗透率）

**给 Cursor 的 Prompt：**
```
创建 src/renderer/columns/LineColumn.js：

导出函数 renderLineColumn(ctx, config)：
config: { data, x, columnWidth, depthToY, minValue, maxValue, lineColor, fillColor }

1. 按深度排序 data
2. 使用 ctx.beginPath() 绘制折线
3. 第一个点 moveTo，后续 lineTo
4. 如果 fillColor 存在，闭合路径到左边框形成填充区域
5. 对数刻度选项（渗透率通常用对数）：isLog = true 时对 value 取 log10
6. 在列顶部绘制刻度标注（min/max值）
```

#### 7.5 旋回三角列

**给 Cursor 的 Prompt：**
```
创建 src/renderer/columns/CycleColumn.js：

导出函数 renderCycleColumn(ctx, config)：
config: { data, x, columnWidth, depthToY }

data 中每条记录有 depthFrom, depthTo, description（"正旋回"或"反旋回"）

对每个旋回区间：
- y1 = depthToY(depthFrom), y2 = depthToY(depthTo)
- height = y2 - y1
- centerX = x + columnWidth / 2

正旋回（向上变浅/变粗）：
  三角形顶点：(x+2, y2), (x+columnWidth-2, y2), (centerX, y1)
  填充蓝色 #4a90d9

反旋回（向下变细）：
  三角形顶点：(x+2, y1), (x+columnWidth-2, y1), (centerX, y2)  
  填充橙色 #e8943a

绘制轮廓线 0.5px 深色
```

#### 7.6 相/亚相/微相列

**给 Cursor 的 Prompt：**
```
创建 src/renderer/columns/FaciesColumn.js：

与 StrataColumn 类似，但：
1. 文字可能包含换行（原数据中 0x0D0x0A 已被替换为 \n）
2. 竖向文字绘制时按 \n 分行
3. 背景色根据相类型填充浅色：
   - 碳酸盐岩台地: #e8f4f8
   - 陆表海: #f8e8e8
   - 混积台地: #f8f4e8
   - 滨岸: #e8f8e8
   - 陆棚: #f0e8f8
```

---

### Step 8 — 渲染总调度器

**给 Cursor 的 Prompt：**
```
创建 src/renderer/index.js：

导出函数 renderChart(canvas, wellData, options)：
options: { pixelsPerMeter = 10, paddingTop = 60, paddingBottom = 40 }

1. 根据 wellData 计算 depthRange = getDepthRange(wellData)
2. 计算 canvasHeight = (depthRange.maxDepth - depthRange.minDepth) * pixelsPerMeter + paddingTop + paddingBottom
3. 设置 canvas.height = canvasHeight
4. 获取 ctx = canvas.getContext('2d')
5. 清空画布，白色背景
6. 创建 depthScale = createDepthScale({...})
7. 计算每列的 x 起始坐标（cumulative sum of COLUMN_CONFIG widths）
8. 按顺序调用各列渲染器
9. 绘制顶部表头（固定在 y=0 到 paddingTop 区域）
10. 绘制左侧深度刻度线（每10m，major at 50m/100m）
11. 绘制全局边框

渲染顺序（严格按此顺序，避免遮挡）：
  a. 背景白色矩形
  b. 水平参考线（每层界面）
  c. 各列内容（从左到右）
  d. 列分隔线
  e. 表头
  f. 深度刻度
```

---

### Step 9 — Zustand 数据状态管理

**给 Cursor 的 Prompt：**
```
创建 src/store/useWellData.js：

使用 zustand 创建 store：
{
  wellData: null,           // 解析后的数据
  wellName: '',             // 当前井名
  pixelsPerMeter: 10,       // 缩放比例
  visibleColumns: [...],    // 显示哪些列（可切换）
  depthRange: { min: 0, max: 1000 }, // 深度范围过滤
  setWellData: (data) => ...,
  setPixelsPerMeter: (v) => ...,
  toggleColumn: (key) => ...,
  setDepthRange: (range) => ...,
}
```

---

### Step 10 — 控制面板

**给 Cursor 的 Prompt：**
```
创建 src/components/ControlPanel.jsx：

侧边栏控制面板，包含：
1. 井名显示
2. 深度范围滑块（双滑块，过滤显示深度区间）
3. 缩放控制（pixelsPerMeter: 2/5/10/20/50 五档按钮）
4. 列显示/隐藏开关（每列一个 checkbox）
5. 导出按钮（PNG 高清导出）
6. 重新上传按钮
使用 Tailwind 样式，固定在左侧 240px 宽
```

---

## 五、关键 Prompt 技巧

### 遇到 GBK 编码乱码时
```
文件是 GBK 编码的中文，用 new TextDecoder('gbk') 解码 ArrayBuffer，
不要用 FileReader.readAsText() 默认 UTF-8
```

### 遇到 Canvas 性能问题时
```
把所有绘制操作收集到一个 requestAnimationFrame 里，
对不变的列（地层列）缓存到 offscreenCanvas，
只在 pixelsPerMeter 变化时重绘
```

### 遇到竖向文字显示问题时
```
ctx.save()
ctx.translate(x + width/2, y + height/2)
ctx.rotate(-Math.PI / 2)
ctx.fillText(text, 0, 0)
ctx.restore()
文字超过区间高度时用省略号截断
```

---

## 六、完整开发顺序清单

```
□ Step 1  项目初始化 + 基础布局
□ Step 2  文件解析器（GBK解码 + 两种格式解析）
□ Step 3  文件上传组件
□ Step 4  深度坐标系工具
□ Step 5  岩性颜色/花纹映射
□ Step 6  主画布组件框架（含列宽配置）
□ Step 7a 地层列渲染（系/统/组/段/层序）
□ Step 7b 岩性填充列渲染
□ Step 7c 散点图列渲染（矿物含量）
□ Step 7d 折线图列渲染（孔隙度/渗透率）
□ Step 7e 旋回三角列渲染
□ Step 7f 相/亚相/微相列渲染
□ Step 8  渲染总调度器
□ Step 9  状态管理
□ Step 10 控制面板
□ Step 11 联调测试（用南江杨坝数据验证）
□ Step 12 导出功能
□ Step 13 性能优化（OffscreenCanvas 缓存）
```

---

## 七、验证效果对照（用南江杨坝数据）

- 深度范围：0 ~ 839.5 m，共 77 层
- 分层：系（寒武系/震旦系）、段（灯一~灯四+沙滩段）、层序（SQ1~SQ4）
- 旋回：三级旋回7段，四级旋回7段
- 孔隙度：9.66~105.7m 区间约1~4%
- 渗透率：局部高值达4.36 mD（93.81m处）
- 同位素：C同位素、O同位素各约150个测点

如渲染结果与原图（胡家坝图）吻合，项目即告完成。
```

---

## 八、Cursor Rules 配置（.cursorrules）

在项目根目录创建 `.cursorrules` 文件，内容如下，让 Cursor 更理解这个项目：

```
This is a geological lithology log viewer project.
- All text files are GBK encoded, always use TextDecoder('gbk') to decode
- The main rendering is done via HTML5 Canvas 2D API, not SVG or chart libraries
- Depth coordinates: depthToY(depth) converts depth (meters) to canvas Y pixels
- Column layout is defined in COLUMN_CONFIG array in LithoChart.jsx
- Interval data format: {wellName, depthFrom, depthTo, description}
- Point data format: {wellName, depth, tvd, value}
- Chinese geological terms: 系=system, 统=epoch, 组=group, 段=stage/member,
  层序=sequence, 旋回=cycle, 岩性=lithology, 孔隙度=porosity, 渗透率=permeability
- Always preserve Chinese characters in comments and variable names where appropriate
```
