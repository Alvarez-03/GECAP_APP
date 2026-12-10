<script setup>
import { ref, watch, onMounted, onBeforeUnmount, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { Flame, ArrowLeft, RefreshCw, MapPin } from 'lucide-vue-next'
import {
  TULUA_CENTER,
  TULUA_ZOOM,
  crearCapaCalorCanvas
} from '../../utils/mapaCalorCanvas'
import { useMapaCalorAlertas } from '../../composables/useMapaCalorAlertas'
import FiltrosMapaAlertas from './FiltrosMapaAlertas.vue'
import PanelReportesZona from './PanelReportesZona.vue'

const router = useRouter()

const {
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
} = useMapaCalorAlertas()

const mapContainer = ref(null)
let mapInstance = null
let heatCanvasLayer = null
let badgesLayer = null

const manejarResize = () => {
  if (mapInstance) {
    mapInstance.invalidateSize()
    heatCanvasLayer?._reset?.()
  }
}

const centrarEnTulua = () => {
  if (!mapInstance) return
  cerrarGrupo()
  mapInstance.setView(TULUA_CENTER, TULUA_ZOOM, { animate: false })
  heatCanvasLayer?._reset?.()
}

const actualizarInsignias = () => {
  if (!mapInstance || !badgesLayer) return
  badgesLayer.clearLayers()

  gruposAlertas.value.forEach((grupo) => {
    const activo = grupoSeleccionadoId.value === grupo.id
    const texto = `${grupo.cantidad} ${grupo.cantidad === 1 ? 'alerta' : 'alertas'}`
    const icon = L.divIcon({
      className: 'alert-count-badge-wrapper',
      html: `
        <div
          title="${texto}"
          style="
            width: 26px;
            height: 26px;
            border-radius: 9999px;
            background: #0f172a;
            color: #ffffff;
            border: 2px solid ${activo ? '#ffffff' : grupo.colorHex};
            box-shadow: 0 4px 12px rgba(0,0,0,0.45);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 11px;
            font-weight: 800;
            cursor: pointer;
            transform: translate(-50%, -50%) scale(${activo ? '1.15' : '1'});
            transition: transform 0.15s ease;
          "
        >
          ${grupo.cantidad}
        </div>
      `,
      iconSize: [0, 0],
      iconAnchor: [0, 0]
    })

    const marker = L.marker([grupo.lat, grupo.lng], { icon, interactive: true })
    marker.on('click', () => toggleGrupo(grupo.id))
    marker.addTo(badgesLayer)
  })
}

const inicializarMapa = () => {
  if (!mapContainer.value || mapInstance) return

  mapInstance = L.map(mapContainer.value, {
    center: TULUA_CENTER,
    zoom: TULUA_ZOOM,
    minZoom: TULUA_ZOOM,
    maxZoom: TULUA_ZOOM,
    zoomControl: false,
    scrollWheelZoom: false,
    doubleClickZoom: false,
    touchZoom: false,
    boxZoom: false,
    keyboard: false,
    dragging: true
  })

  L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
    attribution: '&copy; OpenStreetMap'
  }).addTo(mapInstance)

  badgesLayer = L.layerGroup().addTo(mapInstance)

  setTimeout(() => {
    mapInstance?.invalidateSize()
    heatCanvasLayer?._reset?.()
  }, 150)
}

const actualizarMapaCalor = () => {
  if (!mapInstance) return

  mapInstance.invalidateSize()

  if (heatCanvasLayer) {
    mapInstance.removeLayer(heatCanvasLayer)
    heatCanvasLayer = null
  }

  const datos = datosHeatmap.value
  if (datos.length > 0) {
    heatCanvasLayer = crearCapaCalorCanvas(datos)
    heatCanvasLayer.addTo(mapInstance)
  }

  actualizarInsignias()
}

const refrescarTodo = async () => {
  await cargarAlertas()
  await nextTick()
  actualizarMapaCalor()
}

watch([datosHeatmap, gruposAlertas, grupoSeleccionadoId], () => {
  actualizarMapaCalor()
})

onMounted(async () => {
  await nextTick()
  inicializarMapa()
  window.addEventListener('resize', manejarResize)
  await refrescarTodo()
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', manejarResize)
  if (mapInstance) {
    mapInstance.remove()
    mapInstance = null
  }
})
</script>

<template>
  <div class="h-dvh w-full bg-slate-900 text-slate-100 flex flex-col overflow-hidden font-sans">
    <!-- Encabezado superior -->
    <header class="px-4 sm:px-6 py-3.5 bg-slate-800 border-b border-slate-700 flex flex-wrap items-center justify-between gap-3 shrink-0 z-20">
      <div class="flex items-center gap-3">
        <button
          type="button"
          @click="router.back()"
          class="p-2 rounded-xl bg-slate-900/70 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-white transition cursor-pointer"
          title="Volver"
        >
          <ArrowLeft class="w-4 h-4" />
        </button>

        <div class="flex items-center gap-2.5">
          <div class="w-9 h-9 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-400">
            <Flame class="w-5 h-5" />
          </div>
          <div>
            <h1 class="text-sm sm:text-base font-black tracking-wide uppercase text-white">
              Mapa de Calor de Alertas — Tuluá
            </h1>
            <p class="text-[11px] text-slate-400">
              Concentración de alertas y cantidad por punto
            </p>
          </div>
        </div>
      </div>

      <div class="flex items-center gap-2">
        <span class="px-3 py-1.5 rounded-xl bg-slate-900/80 border border-slate-700 text-xs font-bold text-amber-300">
          {{ alertasConCoords.length }} ubicaciones mapeadas
        </span>

        <button
          type="button"
          @click="centrarEnTulua"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900/80 hover:bg-slate-700 border border-slate-700 text-slate-200 text-xs font-bold transition cursor-pointer"
          title="Centrar en Tuluá"
        >
          <MapPin class="w-3.5 h-3.5 text-emerald-400" />
          <span>Centrar Tuluá</span>
        </button>

        <button
          type="button"
          @click="refrescarTodo"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition cursor-pointer"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': cargando }" />
          <span>Actualizar</span>
        </button>
      </div>
    </header>

    <!-- Cuerpo principal -->
    <div class="flex-1 flex flex-col lg:flex-row min-h-0 overflow-hidden">
      <FiltrosMapaAlertas
        v-model:rangoDias="rangoDias"
        v-model:filtroTipo="filtroTipo"
        v-model:filtroEstado="filtroEstado"
        :tipos-disponibles="tiposDisponibles"
        :total-alertas="alertas.length"
        :error-carga="errorCarga"
      />

      <main class="flex-1 relative min-h-[320px] flex">
        <PanelReportesZona :grupo="grupoActivo" @cerrar="cerrarGrupo" />

        <div class="flex-1 relative h-full">
          <div ref="mapContainer" class="w-full h-full z-10"></div>

          <!-- Leyenda inferior de concentración y riesgo -->
          <div class="hidden sm:block absolute bottom-4 left-4 z-20 bg-slate-900/95 border border-slate-700/90 rounded-2xl px-4 py-3 shadow-2xl w-64 space-y-2 pointer-events-none">
            <p class="text-[10px] font-black uppercase tracking-wider text-slate-300">
              Concentración y riesgo
            </p>
            <div
              class="h-2 w-full rounded-full"
              style="background: linear-gradient(90deg, #38bdf8 0%, #22c55e 35%, #facc15 65%, #ef4444 100%);"
            ></div>
            <div class="flex justify-between text-[10px] font-semibold text-slate-400">
              <span>Bajo</span>
              <span>Moderado</span>
              <span>Alto</span>
              <span class="text-red-400 font-bold">Crítico</span>
            </div>
          </div>

          <div
            v-if="!cargando && alertasConCoords.length === 0"
            class="absolute inset-4 z-20 pointer-events-none flex items-center justify-center"
          >
            <div class="pointer-events-auto max-w-sm bg-slate-900/95 border border-slate-700 rounded-2xl p-5 text-center shadow-2xl space-y-2">
              <MapPin class="w-6 h-6 text-amber-400 mx-auto" />
              <p class="text-sm font-bold text-white">Sin ubicaciones para generar el mapa de calor</p>
              <p class="text-xs text-slate-400">
                No se encontraron alertas con coordenadas válidas para el período o filtros seleccionados.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  </div>
</template>

<style scoped>
:deep(.alert-count-badge-wrapper) {
  background: transparent !important;
  border: none !important;
}

:deep(.slide-left-enter-active),
:deep(.slide-left-leave-active) {
  transition: transform 0.2s ease, opacity 0.2s ease;
}

:deep(.slide-left-enter-from),
:deep(.slide-left-leave-to) {
  transform: translateX(-16px);
  opacity: 0;
}

:deep(.scroll-suave) {
  scrollbar-width: thin;
  scrollbar-color: rgba(100, 116, 139, 0.35) transparent;
}

:deep(.scroll-suave::-webkit-scrollbar) {
  width: 5px;
  height: 5px;
}

:deep(.scroll-suave::-webkit-scrollbar-track) {
  background: transparent;
}

:deep(.scroll-suave::-webkit-scrollbar-thumb) {
  background-color: rgba(100, 116, 139, 0.32);
  border-radius: 9999px;
}

:deep(.scroll-suave::-webkit-scrollbar-thumb:hover) {
  background-color: rgba(148, 163, 184, 0.55);
}
</style>