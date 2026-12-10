import { ref, computed, watch } from 'vue'
import { supabase } from '../services/supabase'
import { distanciaMetros, RADIO_AGRUPACION_METROS } from '../utils/mapaCalorCanvas'

export const obtenerTipoAlerta = (a) =>
  String(a?.tipo_alerta || 'INCIDENTE CIUDADANO')
    .replace(/\s+/g, ' ')
    .trim()

export const obtenerEstadoAlerta = (a) =>
  String(a?.estado_actual || 'PENDIENTE').trim()

export const formatearFechaAlerta = (fechaStr) => {
  if (!fechaStr) return 'N/A'
  const fecha = new Date(fechaStr)
  if (Number.isNaN(fecha.getTime())) return 'N/A'
  return fecha.toLocaleDateString('es-CO', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const obtenerLatitud = (a) => {
  const num = Number(a?.latitud)
  return Number.isFinite(num) && num !== 0 ? num : null
}

const obtenerLongitud = (a) => {
  const num = Number(a?.longitud)
  return Number.isFinite(num) && num !== 0 ? num : null
}

const calcularFechaDesdeISO = (dias) => {
  if (!dias || dias === 'TODO') return null
  const fecha = new Date()
  fecha.setDate(fecha.getDate() - Number(dias))
  return fecha.toISOString()
}

export function useMapaCalorAlertas() {
  const alertas = ref([])
  const cargando = ref(false)
  const errorCarga = ref('')
  const rangoDias = ref(30)
  const filtroTipo = ref('TODOS')
  const filtroEstado = ref('TODOS')
  const grupoSeleccionadoId = ref(null)

  const cargarAlertas = async () => {
    cargando.value = true
    errorCarga.value = ''
    grupoSeleccionadoId.value = null

    try {
      let query = supabase
        .from('alertas')
        .select('*')
        .order('created_at', { ascending: false })

      const desdeISO = calcularFechaDesdeISO(rangoDias.value)
      if (desdeISO) {
        query = query.gte('created_at', desdeISO)
      }

      const { data, error } = await query
      if (error) throw error

      alertas.value = Array.isArray(data) ? data : []
    } catch (err) {
      console.error('Error al cargar alertas para el mapa de calor:', err)
      errorCarga.value =
        err?.message || 'No se pudieron cargar las alertas del período seleccionado.'
      alertas.value = []
    } finally {
      cargando.value = false
    }
  }

  watch(rangoDias, () => {
    cargarAlertas()
  })

  const tiposDisponibles = computed(() => {
    const setTipos = new Set()
    alertas.value.forEach((a) => setTipos.add(obtenerTipoAlerta(a)))
    return Array.from(setTipos).sort((a, b) => a.localeCompare(b, 'es'))
  })

  const alertasFiltradas = computed(() => {
    return alertas.value.filter((a) => {
      if (filtroTipo.value !== 'TODOS' && obtenerTipoAlerta(a) !== filtroTipo.value) {
        return false
      }
      if (filtroEstado.value !== 'TODOS') {
        const est = obtenerEstadoAlerta(a).toUpperCase()
        if (!est.includes(filtroEstado.value)) return false
      }
      return true
    })
  })

  const alertasConCoords = computed(() => {
    return alertasFiltradas.value
      .map((a) => {
        const lat = obtenerLatitud(a)
        const lng = obtenerLongitud(a)
        if (lat === null || lng === null) return null

        const est = obtenerEstadoAlerta(a).toUpperCase()
        let intensidad = 0.8
        if (est === 'PENDIENTE') intensidad = 1.0
        else if (est.includes('5.50')) intensidad = 0.55

        return {
          ...a,
          _lat: lat,
          _lng: lng,
          _intensidad: intensidad
        }
      })
      .filter(Boolean)
  })

  const gruposAlertas = computed(() => {
    const puntos = alertasConCoords.value
    if (puntos.length === 0) return []

    const grupos = []

    for (const punto of puntos) {
      let grupoEncontrado = null
      for (const g of grupos) {
        const dist = distanciaMetros(punto._lat, punto._lng, g.lat, g.lng)
        if (dist <= RADIO_AGRUPACION_METROS) {
          grupoEncontrado = g
          break
        }
      }

      if (grupoEncontrado) {
        grupoEncontrado.items.push(punto)
        const total = grupoEncontrado.items.length
        grupoEncontrado.lat =
          grupoEncontrado.items.reduce((acc, item) => acc + item._lat, 0) / total
        grupoEncontrado.lng =
          grupoEncontrado.items.reduce((acc, item) => acc + item._lng, 0) / total
      } else {
        grupos.push({
          lat: punto._lat,
          lng: punto._lng,
          items: [punto]
        })
      }
    }

    return grupos
      .map((g, idx) => {
        const cantidad = g.items.length
        let colorHex = '#38bdf8'
        if (cantidad >= 4) colorHex = '#ef4444'
        else if (cantidad >= 3) colorHex = '#f97316'
        else if (cantidad >= 2) colorHex = '#facc15'

        return {
          id: `grupo-${idx}-${cantidad}`,
          cantidad,
          lat: g.lat,
          lng: g.lng,
          colorHex,
          items: g.items
        }
      })
      .sort((a, b) => b.cantidad - a.cantidad)
  })

  const grupoActivo = computed(() => {
    if (!grupoSeleccionadoId.value) return null
    return gruposAlertas.value.find((g) => g.id === grupoSeleccionadoId.value) || null
  })

  const datosHeatmap = computed(() => {
    const base = grupoActivo.value ? grupoActivo.value.items : alertasConCoords.value
    return base.map((p) => [p._lat, p._lng, p._intensidad])
  })

  const toggleGrupo = (grupoId) => {
    grupoSeleccionadoId.value = grupoSeleccionadoId.value === grupoId ? null : grupoId
  }

  const cerrarGrupo = () => {
    grupoSeleccionadoId.value = null
  }

  return {
    alertas,
    cargando,
    errorCarga,
    rangoDias,
    filtroTipo,
    filtroEstado,
    grupoSeleccionadoId,
    tiposDisponibles,
    alertasConCoords,
    gruposAlertas,
    grupoActivo,
    datosHeatmap,
    cargarAlertas,
    toggleGrupo,
    cerrarGrupo
  }
}