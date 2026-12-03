<script setup>
import { ref, watch, nextTick, onBeforeUnmount } from 'vue'
import { Check } from 'lucide-vue-next'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import markerIcon from 'leaflet/dist/images/marker-icon.png'
import markerShadow from 'leaflet/dist/images/marker-shadow.png'

const DefaultIcon = L.icon({
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41]
})
L.Marker.prototype.options.icon = DefaultIcon

const props = defineProps({
  modelValue: {
    type: Boolean,
    required: true
  },
  latitud: {
    type: Number,
    required: true
  },
  longitud: {
    type: Number,
    required: true
  }
})

const emit = defineEmits(['update:modelValue', 'cambio-coordenadas', 'confirmar'])

const mapContainerMini = ref(null)
let miniMap = null
let miniMarker = null

const inicializarOActualizarMapa = async () => {
  await nextTick()
  if (!mapContainerMini.value) return

  if (!miniMap) {
    miniMap = L.map(mapContainerMini.value).setView([props.latitud, props.longitud], 15)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19
    }).addTo(miniMap)

    miniMarker = L.marker([props.latitud, props.longitud], { draggable: true }).addTo(miniMap)

    miniMarker.on('dragend', () => {
      const position = miniMarker.getLatLng()
      emit('cambio-coordenadas', { lat: position.lat, lng: position.lng })
    })

    miniMap.on('click', (event) => {
      const { lat, lng } = event.latlng
      miniMarker.setLatLng([lat, lng])
      emit('cambio-coordenadas', { lat, lng })
    })
  } else {
    miniMap.setView([props.latitud, props.longitud], 15)
    miniMarker.setLatLng([props.latitud, props.longitud])
    miniMap.invalidateSize()
  }
}

watch(
  () => props.modelValue,
  (abierto) => {
    if (abierto) {
      inicializarOActualizarMapa()
    }
  }
)

onBeforeUnmount(() => {
  if (miniMap) {
    miniMap.remove()
    miniMap = null
    miniMarker = null
  }
})

const cerrar = () => {
  emit('update:modelValue', false)
}
</script>

<template>
  <div
    v-if="modelValue"
    class="absolute inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex flex-col justify-end sm:justify-center p-0 sm:p-4"
  >
    <div class="bg-white w-full sm:max-w-md sm:rounded-2xl rounded-t-2xl shadow-2xl overflow-hidden flex flex-col h-[450px]">
      <div class="p-3 bg-slate-900 text-white flex items-center justify-between">
        <div>
          <h3 class="text-base font-black uppercase tracking-wider">Ajustar Ubicación del Incidente</h3>
          <p class="text-[10px] text-slate-400">Mueve el mapa o arrastra el marcador rojo al lugar exacto</p>
        </div>
        <button type="button" @click="cerrar" class="text-slate-400 hover:text-white font-bold text-base p-1 cursor-pointer">
          ✕
        </button>
      </div>

      <div ref="mapContainerMini" class="flex-1 w-full z-10"></div>

      <div class="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2">
        <span class="text-[10px] text-slate-500 font-mono">
          Lat: {{ latitud.toFixed(4) }}, Lng: {{ longitud.toFixed(4) }}
        </span>
        <button
          type="button"
          @click="emit('confirmar')"
          class="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-base font-black uppercase tracking-wider flex items-center gap-1.5 shadow cursor-pointer"
        >
          <Check class="w-4 h-4" />
          Confirmar Ubicación
        </button>
      </div>
    </div>
  </div>
</template>