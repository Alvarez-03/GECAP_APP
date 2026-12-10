import L from 'leaflet'

export const TULUA_CENTER = [4.0848, -76.1992]
export const TULUA_ZOOM = 14
export const RADIO_AGRUPACION_METROS = 260

// Distancia aproximada en metros entre dos coordenadas
export const distanciaMetros = (lat1, lng1, lat2, lng2) => {
  const dLat = (lat2 - lat1) * 111320
  const dLng = (lng2 - lng1) * 111320 * Math.cos((lat1 * Math.PI) / 180)
  return Math.hypot(dLat, dLng)
}

// Genera paleta de 256 colores de baja densidad (celeste/azul) a alta densidad (rojo)
export const crearGradienteColor = () => {
  const gradCanvas = document.createElement('canvas')
  gradCanvas.width = 256
  gradCanvas.height = 1
  const gctx = gradCanvas.getContext('2d')
  const grad = gctx.createLinearGradient(0, 0, 256, 0)
  grad.addColorStop(0.0, 'rgba(56, 189, 248, 0.0)')
  grad.addColorStop(0.2, 'rgba(56, 189, 248, 0.55)')
  grad.addColorStop(0.45, 'rgba(34, 197, 94, 0.7)')
  grad.addColorStop(0.7, 'rgba(250, 204, 21, 0.82)')
  grad.addColorStop(0.88, 'rgba(249, 115, 22, 0.9)')
  grad.addColorStop(1.0, 'rgba(220, 38, 38, 0.95)')
  gctx.fillStyle = grad
  gctx.fillRect(0, 0, 256, 1)
  return gctx.getImageData(0, 0, 256, 1).data
}

const palette = crearGradienteColor()

// Capa personalizada de mapa de calor sobre Canvas en Leaflet
export const crearCapaCalorCanvas = (puntos) => {
  const HeatmapLayer = L.Layer.extend({
    onAdd(map) {
      this._map = map
      this._canvas = L.DomUtil.create('canvas', 'leaflet-heatmap-layer leaflet-zoom-animated')
      this._canvas.style.position = 'absolute'
      this._canvas.style.pointerEvents = 'none'
      this._canvas.style.zIndex = '450'
      map.getPanes().overlayPane.appendChild(this._canvas)

      map.on('move moveend resize viewreset', this._reset, this)
      this._reset()
    },

    onRemove(map) {
      map.off('move moveend resize viewreset', this._reset, this)
      if (this._canvas && this._canvas.parentNode) {
        this._canvas.parentNode.removeChild(this._canvas)
      }
      this._canvas = null
      this._map = null
    },

    _reset() {
      if (!this._map || !this._canvas) return
      const size = this._map.getSize()
      const topLeft = this._map.containerPointToLayerPoint([0, 0])

      L.DomUtil.setPosition(this._canvas, topLeft)
      this._canvas.width = size.x
      this._canvas.height = size.y

      this._draw()
    },

    _draw() {
      if (!this._map || !this._canvas) return
      const ctx = this._canvas.getContext('2d')
      const width = this._canvas.width
      const height = this._canvas.height
      ctx.clearRect(0, 0, width, height)

      if (!this._points || this._points.length === 0) return

      const alphaCanvas = document.createElement('canvas')
      alphaCanvas.width = width
      alphaCanvas.height = height
      const actx = alphaCanvas.getContext('2d')

      const radio = 48

      for (const [lat, lng, intensidad] of this._points) {
        const pt = this._map.latLngToContainerPoint([lat, lng])
        if (
          pt.x < -radio * 2 ||
          pt.x > width + radio * 2 ||
          pt.y < -radio * 2 ||
          pt.y > height + radio * 2
        ) {
          continue
        }

        const grad = actx.createRadialGradient(pt.x, pt.y, 2, pt.x, pt.y, radio)
        const fuerza = Math.min(1, Math.max(0.25, intensidad * 0.65))
        grad.addColorStop(0, `rgba(0,0,0,${fuerza})`)
        grad.addColorStop(0.55, `rgba(0,0,0,${fuerza * 0.45})`)
        grad.addColorStop(1, 'rgba(0,0,0,0)')

        actx.fillStyle = grad
        actx.beginPath()
        actx.arc(pt.x, pt.y, radio, 0, Math.PI * 2)
        actx.fill()
      }

      const imgData = actx.getImageData(0, 0, width, height)
      const data = imgData.data
      for (let i = 3; i < data.length; i += 4) {
        const alpha = data[i]
        if (alpha > 0) {
          const idx = Math.min(255, alpha) * 4
          data[i - 3] = palette[idx]
          data[i - 2] = palette[idx + 1]
          data[i - 1] = palette[idx + 2]
          data[i] = palette[idx + 3]
        }
      }
      ctx.putImageData(imgData, 0, 0)
    }
  })

  const layer = new HeatmapLayer()
  layer._points = puntos
  return layer
}