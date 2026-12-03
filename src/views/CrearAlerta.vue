<script setup>
import { ref, onMounted, onBeforeUnmount, watch } from 'vue'
import { useRouter, useRoute } from 'vue-router'
import { Loader2, MapPin, Navigation, ChevronRight } from 'lucide-vue-next'
import { toast } from 'vue3-toastify'
import HeaderCiudadano from '../components/ciudadano/HeaderCiudadano.vue'
import NavbarCiudadano from '../components/ciudadano/NavbarCiudadano.vue'
import CardTipoAlerta from '../components/ciudadano/CardTipoAlerta.vue'
import PasoDescripcionAlerta from '../components/ciudadano/PasoDescripcionAlerta.vue'
import PasoEvidenciasAlerta from '../components/ciudadano/PasoEvidenciasAlerta.vue'
import ModalUbicacionAlerta from '../components/ciudadano/ModalUbicacionAlerta.vue'
import { crearAlertaController } from '../controllers/crearAlertaController'
import { setupSpeech } from '../utils/speechHelper'
import { useEvidenciasFotos } from '../composables/useEvidenciasFotos'
import { useUbicacionAlerta } from '../composables/useUbicacionAlerta'

const router = useRouter()
const route = useRoute()

const {
  coords,
  errorUbicacion,
  latManual,
  obtenerLatitudActual,
  obtenerLongitudActual,
  establecerCoordenadasManuales,
  tieneUbicacionValida
} = useUbicacionAlerta(route.query)

const {
  archivosFotos,
  previsualizacionesFotos,
  fileInputRef,
  abrirSelectorEvidencia,
  handleSeleccionarFotos,
  eliminarFoto,
  limpiarFotos
} = useEvidenciasFotos({ toast, maxFotos: 4 })

const currentStep = ref(1)
const cargando = ref(true)
const enviando = ref(false)
const listaTiposReportes = ref([])
const tipoReporteSeleccionado = ref(null)
const descripcionAudio = ref('')
const grabandoVoz = ref(false)
const datosListos = ref(false)
const mostrarModalMapa = ref(false)

const actualizarParametrosURL = (nuevosParametros = {}) => {
  const alertaSeleccionada = listaTiposReportes.value.find(item => item.id === tipoReporteSeleccionado.value)
  const lat = obtenerLatitudActual()
  const lng = obtenerLongitudActual()
  const accuracy = coords.value.accuracy ? Math.round(coords.value.accuracy) : (route.query.accuracy || '')

  router.replace({
    query: {
      ...route.query,
      tipo_id: tipoReporteSeleccionado.value || route.query.tipo_id || '',
      situacion: alertaSeleccionada?.situacion || route.query.situacion || '',
      codigo: alertaSeleccionada?.codigo || route.query.codigo || '',
      descripcion: descripcionAudio.value || route.query.descripcion || '',
      lat,
      lng,
      accuracy,
      ...nuevosParametros
    }
  })
}

const { iniciarReconocimientoVoz, iniciarEscucha, detenerEscucha, leerTextoEnVozAlta } = setupSpeech({
  descripcionAudio,
  actualizarParametrosURL: (texto) => actualizarParametrosURL({ descripcion: texto }),
  grabandoVozRef: grabandoVoz,
  toast
})

watch(
  () => [coords.value.latitude, coords.value.longitude],
  ([nuevaLat, nuevaLng]) => {
    if (datosListos.value && nuevaLat && nuevaLng && nuevaLat !== Infinity && nuevaLng !== Infinity && latManual.value === null) {
      actualizarParametrosURL()
    }
  }
)

onMounted(async () => {
  try {
    cargando.value = true
    const data = await crearAlertaController.obtenerTodos()
    listaTiposReportes.value = data

    if (route.query.tipo_id) {
      const idParam = Number(route.query.tipo_id)
      const existe = listaTiposReportes.value.some(item => item.id === idParam)
      if (existe) tipoReporteSeleccionado.value = idParam
    }

    if (route.query.descripcion) {
      descripcionAudio.value = route.query.descripcion
    }

    iniciarReconocimientoVoz((texto) => {
      actualizarParametrosURL({ descripcion: texto })
    })
  } catch (error) {
    console.error('Error al cargar tipos de reportes:', error)
    toast.error('No se pudieron cargar las categorías de reporte.')
  } finally {
    cargando.value = false
    setTimeout(() => {
      datosListos.value = true
    }, 200)
  }
})

onBeforeUnmount(() => {
  if (grabandoVoz.value) {
    detenerEscucha()
  }
})

const abrirSelectorUbicacion = () => {
  mostrarModalMapa.value = true
}

const handleCambioCoordenadasMapa = ({ lat, lng }) => {
  establecerCoordenadasManuales(lat, lng)
}

const confirmarUbicacionManual = () => {
  mostrarModalMapa.value = false
  actualizarParametrosURL()
  toast.success('Ubicación ajustada correctamente.', { position: 'top-center' })
}

const seleccionarTipo = (id) => {
  tipoReporteSeleccionado.value = id
  actualizarParametrosURL({ tipo_id: id })
}

const handleActualizacionDescripcion = (nuevoTexto) => {
  descripcionAudio.value = nuevoTexto
  actualizarParametrosURL({ descripcion: nuevoTexto })
}

const toggleGrabacionVoz = () => {
  if (grabandoVoz.value) {
    detenerEscucha()
    actualizarParametrosURL({ descripcion: descripcionAudio.value })
    return
  }

  grabandoVoz.value = true
  const iniciado = iniciarEscucha((texto) => {
    actualizarParametrosURL({ descripcion: texto })
  })

  if (!iniciado) {
    grabandoVoz.value = false
  } else {
    toast.info('Habla ahora. Pulsa "Detener y enviar" cuando termines.', { position: 'top-center' })
  }
}

const siguientePaso = () => {
  if (grabandoVoz.value) {
    detenerEscucha()
  }

  if (currentStep.value === 1) {
    if (!tipoReporteSeleccionado.value) {
      toast.warning('Por favor selecciona un tipo de alerta.', { position: 'top-center' })
      return
    }
    currentStep.value = 2
  } else if (currentStep.value === 2) {
    if (!descripcionAudio.value.trim()) {
      toast.warning('Por favor escribe o dicta una descripción breve.', { position: 'top-center' })
      return
    }
    currentStep.value = 3
  }
}

const pasoAnterior = () => {
  if (grabandoVoz.value) {
    detenerEscucha()
  }
  if (currentStep.value > 1) {
    currentStep.value--
  }
}

const enviarReporte = async () => {
  if (grabandoVoz.value) {
    detenerEscucha()
  }

  const latitud = obtenerLatitudActual()
  const longitud = obtenerLongitudActual()

  if (!tieneUbicacionValida(latitud, longitud)) {
    toast.warning('Por favor define tu ubicación exacta en el mapa antes de enviar.', { position: 'top-center' })
    abrirSelectorUbicacion()
    return
  }

  const alertaSeleccionada = listaTiposReportes.value.find(item => item.id === tipoReporteSeleccionado.value)

  try {
    enviando.value = true

    const alertaCreada = await crearAlertaController.registrarAlerta({
      tipo_alerta: `${alertaSeleccionada?.codigo || ''}\n${alertaSeleccionada?.situacion || ''}`,
      descripcion: descripcionAudio.value || 'Sin descripción adicional',
      latitud,
      longitud
    }, archivosFotos.value)

    limpiarFotos()
    toast.success('¡Reporte registrado exitosamente!', { position: 'top-center' })

    router.push({
      path: '/reporteConfirmado',
      query: {
        codigo_seguimiento: alertaCreada.codigo_seguimiento,
        tipo_id: tipoReporteSeleccionado.value,
        situacion: alertaSeleccionada?.situacion || '',
        codigo: alertaSeleccionada?.codigo || '',
        descripcion: descripcionAudio.value || 'Sin descripción adicional',
        lat: latitud,
        lng: longitud,
        accuracy: Math.round(coords.value.accuracy || 0),
        id_cuadrante: alertaCreada.id_cuadrante || '',
        cuadrante: alertaCreada.cuadrante_nombre || '',
        zona: alertaCreada.cuadrante_numero_zona ?? ''
      }
    })
  } catch (error) {
    console.error('Error al guardar el reporte:', error)
  } finally {
    enviando.value = false
  }
}

const cancelarReporte = () => {
  if (grabandoVoz.value) {
    detenerEscucha()
  }
  router.push('/homeCiudadano')
}
</script>

<template>
  <div class="h-dvh bg-slate-100 flex justify-center items-center p-0 font-sans overflow-hidden">
    <div class="w-full h-full max-w-md bg-white shadow-2xl flex flex-col justify-between relative overflow-hidden">

      <HeaderCiudadano @salir="cancelarReporte" />

      <!-- BARRA DE PROGRESO DE PASOS -->
      <div class="bg-gecap-background px-4 py-2.5 flex items-center justify-between text-gecap-darkblue border-b border-slate-800">
        <div class="flex items-center gap-2">
          <span class="w-6 h-6 rounded-full bg-gecap-blue text-white flex items-center justify-center text-xs font-black">
            {{ currentStep }}
          </span>
          <span class="text-xs font-black uppercase tracking-wider">
            {{ currentStep === 1 ? 'Tipo de Alerta' : currentStep === 2 ? 'Descripción' : 'Evidencias' }}
          </span>
        </div>
        <span class="text-[10px] font-bold text-gecap-darkblue">Paso {{ currentStep }} de 3</span>
      </div>

      <main class="flex-1 px-4 py-4 flex flex-col justify-start overflow-y-auto space-y-4">

        <!-- PASO 1: ELEGIR TIPO DE REPORTE -->
        <div v-if="currentStep === 1" class="space-y-3">
          <div class="text-center">
            <h2 class="text-base sm:text-lg font-black tracking-tight text-slate-900 uppercase">
              SELECCIONA EL TIPO DE ALERTA
            </h2>
            <p class="text-xs text-slate-500 font-medium mt-0.5">Elige la situación que mejor describa el incidente</p>
          </div>

          <div v-if="cargando" class="flex flex-col items-center justify-center py-10">
            <Loader2 class="w-8 h-8 animate-spin text-red-600 mb-2" />
            <p class="text-base text-slate-400 font-bold">Cargando tipos de alertas...</p>
          </div>

          <div v-else class="max-h-[340px] overflow-y-auto pr-1 space-y-2.5 scroll-smooth custom-scrollbar pb-2">
            <CardTipoAlerta
              v-for="item in listaTiposReportes"
              :key="item.id"
              :titulo="item.situacion"
              :descripcion="item.descripcion"
              :codigo="item.codigo"
              :seleccionado="tipoReporteSeleccionado === item.id"
              @seleccionar="seleccionarTipo(item.id)"
            />
          </div>

          <div class="pt-2">
            <button
              type="button"
              @click="siguientePaso"
              class="w-full bg-gecap-red hover:bg-gecap-red/80 text-white font-black py-3 px-6 rounded-xl shadow-lg flex items-center justify-center gap-2 transition-all cursor-pointer uppercase tracking-wider text-base"
            >
              Siguiente
              <ChevronRight class="w-5 h-5" />
            </button>
          </div>
        </div>

        <!-- PASO 2: DESCRIPCIÓN Y AUDIO -->
        <PasoDescripcionAlerta
          v-if="currentStep === 2"
          :descripcion="descripcionAudio"
          :grabando-voz="grabandoVoz"
          @update:descripcion="handleActualizacionDescripcion"
          @toggle-voz="toggleGrabacionVoz"
          @reproducir-audio="leerTextoEnVozAlta(descripcionAudio)"
          @anterior="pasoAnterior"
          @siguiente="siguientePaso"
        />

        <!-- PASO 3: EVIDENCIAS Y ENVÍO -->
        <PasoEvidenciasAlerta
          v-if="currentStep === 3"
          v-model:file-input-ref="fileInputRef"
          :archivos-fotos="archivosFotos"
          :previsualizaciones-fotos="previsualizacionesFotos"
          :enviando="enviando"
          :max-fotos="4"
          @abrir-selector="abrirSelectorEvidencia"
          @seleccionar-fotos="handleSeleccionarFotos"
          @eliminar-foto="eliminarFoto"
          @anterior="pasoAnterior"
          @enviar="enviarReporte"
        />

      </main>

      <!-- Pie con GPS y Selector de Ubicación -->
      <div class="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
        <div class="flex items-center gap-1.5 overflow-hidden">
          <span v-if="errorUbicacion || coords.latitude === Infinity" class="text-[10px] font-semibold text-gecap-blue flex items-center gap-1">
            <MapPin class="w-3.5 h-3.5 shrink-0" />
            <span>Sin GPS / Ajusta la ubicación</span>
          </span>
          <span v-else class="text-[10px] font-bold text-slate-600 flex items-center gap-1 tracking-tight truncate">
            <MapPin class="w-3.5 h-3.5 text-gecap-blue shrink-0 animate-bounce" />
            <span class="truncate">GPS: {{ obtenerLatitudActual().toFixed(5) }}, {{ obtenerLongitudActual().toFixed(5) }}</span>
          </span>
        </div>

        <button
          type="button"
          @click="abrirSelectorUbicacion"
          class="px-2.5 py-1 bg-gecap-darkblue hover:bg-gecap-darkblue text-white rounded-lg text-[10px] font-black uppercase tracking-wider flex items-center gap-1 transition-all shadow-sm cursor-pointer shrink-0"
        >
          <Navigation class="w-3 h-3" />
          Cambiar Ubicación
        </button>
      </div>

      <!-- Modal Mapa -->
      <ModalUbicacionAlerta
        v-model="mostrarModalMapa"
        :latitud="obtenerLatitudActual()"
        :longitud="obtenerLongitudActual()"
        @cambio-coordenadas="handleCambioCoordenadasMapa"
        @confirmar="confirmarUbicacionManual"
      />

      <NavbarCiudadano />

    </div>
  </div>
</template>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 4px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: #f1f5f9;
  border-radius: 8px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 8px;
}
</style>