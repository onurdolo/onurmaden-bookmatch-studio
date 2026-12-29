import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import './App.css'

type Pattern = 'diamond' | 'vertical' | 'horizontal' | 'repeat'
type ExportFormat = 'image/png' | 'image/jpeg'

const patternLabels: Record<Pattern, string> = {
  diamond: '4 Way Diamond',
  vertical: '2 Way Dikey',
  horizontal: '2 Way Yatay',
  repeat: '4 Way Tekrar',
}

function App() {
  const [image, setImage] = useState<HTMLImageElement | null>(null)
  const [fileName, setFileName] = useState('')
  const [pattern, setPattern] = useState<Pattern>('diamond')
  const [zoom, setZoom] = useState(100)
  const [rotation, setRotation] = useState(0)
  const [mirror, setMirror] = useState(false)
  const [pan, setPan] = useState({ x: 0, y: 0 })
  const [brightness, setBrightness] = useState(100)
  const [contrast, setContrast] = useState(100)
  const [format, setFormat] = useState<ExportFormat>('image/png')
  const [quality, setQuality] = useState(3000)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const loadFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      setImage(img)
      setFileName(file.name)
      setPan({ x: 0, y: 0 })
      setZoom(100)
      setRotation(0)
      URL.revokeObjectURL(url)
    }
    img.src = url
  }

  const resetAdjustments = () => {
    setZoom(100)
    setRotation(0)
    setMirror(false)
    setPan({ x: 0, y: 0 })
    setBrightness(100)
    setContrast(100)
  }

  const getCanvasSize = (img: HTMLImageElement, longEdge: number) => {
    let tileWidth: number
    let tileHeight: number

    if (img.naturalWidth >= img.naturalHeight) {
      tileWidth = longEdge / (pattern === 'vertical' ? 2 : 2)
      tileHeight = tileWidth * img.naturalHeight / img.naturalWidth
    } else {
      tileHeight = longEdge / (pattern === 'horizontal' ? 2 : 2)
      tileWidth = tileHeight * img.naturalWidth / img.naturalHeight
    }

    if (pattern === 'vertical') {
      return { width: tileWidth * 2, height: tileHeight }
    }
    if (pattern === 'horizontal') {
      return { width: tileWidth, height: tileHeight * 2 }
    }
    return { width: tileWidth * 2, height: tileHeight * 2 }
  }

  const drawTile = (
    ctx: CanvasRenderingContext2D,
    img: HTMLImageElement,
    x: number,
    y: number,
    width: number,
    height: number,
    mirrorX: boolean,
    mirrorY: boolean,
  ) => {
    ctx.save()
    ctx.beginPath()
    ctx.rect(x, y, width, height)
    ctx.clip()
    ctx.filter = `brightness(${brightness}%) contrast(${contrast}%)`

    ctx.translate(x + width / 2, y + height / 2)
    ctx.rotate(rotation * Math.PI / 180)
    ctx.scale(mirrorX ? -1 : 1, mirrorY ? -1 : 1)
    ctx.scale(zoom / 100, zoom / 100)
    ctx.translate(pan.x * width, pan.y * height)
    ctx.drawImage(img, -width / 2, -height / 2, width, height)
    ctx.restore()
  }

  const renderCanvas = (targetCanvas: HTMLCanvasElement, longEdge: number) => {
    if (!image) return

    const { width, height } = getCanvasSize(image, longEdge)
    targetCanvas.width = Math.round(width)
    targetCanvas.height = Math.round(height)

    const ctx = targetCanvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, targetCanvas.width, targetCanvas.height)
    ctx.fillStyle = '#f4f1e8'
    ctx.fillRect(0, 0, targetCanvas.width, targetCanvas.height)

    const tileWidth = targetCanvas.width / (pattern === 'vertical' ? 2 : pattern === 'horizontal' ? 1 : 2)
    const tileHeight = targetCanvas.height / (pattern === 'horizontal' ? 2 : pattern === 'diamond' || pattern === 'repeat' ? 2 : 1)

    if (pattern === 'diamond') {
      drawTile(ctx, image, 0, 0, tileWidth, tileHeight, false, false)
      drawTile(ctx, image, tileWidth, 0, tileWidth, tileHeight, true, false)
      drawTile(ctx, image, 0, tileHeight, tileWidth, tileHeight, false, true)
      drawTile(ctx, image, tileWidth, tileHeight, tileWidth, tileHeight, true, true)
    } else if (pattern === 'vertical') {
      drawTile(ctx, image, 0, 0, tileWidth, tileHeight, false, false)
      drawTile(ctx, image, tileWidth, 0, tileWidth, tileHeight, true, false)
    } else if (pattern === 'horizontal') {
      drawTile(ctx, image, 0, 0, tileWidth, tileHeight, false, false)
      drawTile(ctx, image, 0, tileHeight, tileWidth, tileHeight, false, true)
    } else {
      drawTile(ctx, image, 0, 0, tileWidth, tileHeight, false, false)
      drawTile(ctx, image, tileWidth, 0, tileWidth, tileHeight, mirror, false)
      drawTile(ctx, image, 0, tileHeight, tileWidth, tileHeight, false, mirror)
      drawTile(ctx, image, tileWidth, tileHeight, tileWidth, tileHeight, mirror, mirror)
    }
  }

  useEffect(() => {
    if (image && canvasRef.current) renderCanvas(canvasRef.current, 1100)
  }, [image, pattern, zoom, rotation, mirror, pan, brightness, contrast])

  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined)
    }
  }, [])

  const download = () => {
    if (!image) return
    const exportCanvas = document.createElement('canvas')
    renderCanvas(exportCanvas, quality)
    const extension = format === 'image/png' ? 'png' : 'jpg'
    const baseName = fileName.replace(/\.[^.]+$/, '') || 'match-studio'
    exportCanvas.toBlob((blob) => {
      if (!blob) return
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `${baseName}-${pattern}-${quality}.${extension}`
      link.click()
      URL.revokeObjectURL(url)
    }, format, format === 'image/jpeg' ? 0.92 : undefined)
  }

  return (
    <main className="studio">
      <header className="topbar">
        <div className="brand">
          <img
            className="brand-logo"
            src="/onur-maden-logo.jpg"
            alt="Onur Maden"
          />
          <div className="brand-title">
            <strong>ONUR MADEN</strong>
            <span>BOOKMATCH STUDIO</span>
          </div>
        </div>
        <button className="export-top" type="button" onClick={download} disabled={!image}>
          İNDİR
        </button>
      </header>

      <section className="workspace">
        <aside className="left-panel panel">
          <div className="panel-heading">
            <span>01</span>
            <h2>Kaynak Görsel</h2>
          </div>
          <button className="upload-card" type="button" onClick={() => fileInputRef.current?.click()}>
            {image ? (
              <div className="thumb">
                <img src={image.src} alt="Yüklenen mermer plakası" />
                <span>Görseli değiştir</span>
              </div>
            ) : (
              <div className="upload-empty">
                <b>+</b>
                <strong>Fotoğraf seç</strong>
                <span>JPG veya PNG</span>
              </div>
            )}
          </button>
          <input ref={fileInputRef} className="hidden-input" type="file" accept="image/*" onChange={loadFile} />

          <div className="panel-heading section-heading">
            <span>02</span>
            <h2>Desen</h2>
          </div>
          <div className="pattern-grid">
            {(Object.keys(patternLabels) as Pattern[]).map((item) => (
              <button
                type="button"
                key={item}
                className={pattern === item ? 'active' : ''}
                onClick={() => setPattern(item)}
              >
                <span className={`pattern-icon ${item}`}><i /><i /><i /><i /></span>
                <span>{patternLabels[item]}</span>
              </button>
            ))}
          </div>
        </aside>

        <section className="canvas-area">
          <div className="canvas-toolbar">
            <span>{image ? fileName : 'GÖRSEL BEKLENİYOR'}</span>
            {image && <button type="button" onClick={resetAdjustments}>Sıfırla</button>}
          </div>
          <div className={`canvas-stage ${image ? '' : 'empty'}`}>
            {image ? (
              <canvas ref={canvasRef} />
            ) : (
              <button type="button" onClick={() => fileInputRef.current?.click()}>
                <span className="empty-gem">◇</span>
                <strong>Mermer plakası yükleyin</strong>
                <small>Sol panelden JPG veya PNG seçin</small>
              </button>
            )}
          </div>
        </section>

        <aside className="right-panel panel">
          <div className="panel-heading">
            <span>03</span>
            <h2>Damar Hizalama</h2>
          </div>
          <label className="range-row">
            <span><b>Yakınlaştırma</b><em>%{zoom}</em></span>
            <input type="range" min="100" max="300" value={zoom} onChange={(event) => setZoom(Number(event.target.value))} />
          </label>
          <label className="range-row">
            <span><b>Dikey Kaydırma</b><em>{pan.y > 0 ? '+' : ''}{pan.y.toFixed(2)}</em></span>
            <input type="range" min="-0.4" max="0.4" step="0.01" value={pan.y} onChange={(event) => setPan({ ...pan, y: Number(event.target.value) })} />
          </label>
          <label className="range-row">
            <span><b>Yatay Kaydırma</b><em>{pan.x > 0 ? '+' : ''}{pan.x.toFixed(2)}</em></span>
            <input type="range" min="-0.4" max="0.4" step="0.01" value={pan.x} onChange={(event) => setPan({ ...pan, x: Number(event.target.value) })} />
          </label>

          <div className="action-row">
            <button type="button" onClick={() => setRotation((rotation + 90) % 360)}>↻ 90°</button>
            <button type="button" className={mirror ? 'active' : ''} onClick={() => setMirror(!mirror)}>Ayna</button>
          </div>

          <div className="panel-heading section-heading">
            <span>04</span>
            <h2>Görüntü</h2>
          </div>
          <label className="range-row">
            <span><b>Parlaklık</b><em>%{brightness}</em></span>
            <input type="range" min="50" max="150" value={brightness} onChange={(event) => setBrightness(Number(event.target.value))} />
          </label>
          <label className="range-row">
            <span><b>Kontrast</b><em>%{contrast}</em></span>
            <input type="range" min="50" max="150" value={contrast} onChange={(event) => setContrast(Number(event.target.value))} />
          </label>

          <div className="panel-heading section-heading">
            <span>05</span>
            <h2>Dışa Aktar</h2>
          </div>
          <div className="export-options">
            <label>
              <span>Biçim</span>
              <select value={format} onChange={(event) => setFormat(event.target.value as ExportFormat)}>
                <option value="image/png">PNG</option>
                <option value="image/jpeg">JPG</option>
              </select>
            </label>
            <label>
              <span>Çözünürlük</span>
              <select value={quality} onChange={(event) => setQuality(Number(event.target.value))}>
                <option value="1920">1920 px</option>
                <option value="3000">3000 px</option>
                <option value="4000">4000 px</option>
              </select>
            </label>
          </div>
          <button className="download-button" type="button" onClick={download} disabled={!image}>
            Tasarımı İndir
          </button>
        </aside>
      </section>
    </main>
  )
}

export default App
