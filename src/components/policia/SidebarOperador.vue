<script setup>
import { ref, computed } from 'vue'
import {
  RefreshCw,
  ChevronDown,
  ChevronUp,
  CheckSquare,
  Square,
  Siren,
  Bell,
  House,
  Search,
  Crosshair,
  Shield,
  Flag,
  X
} from 'lucide-vue-next'

const props = defineProps({
  bases: { type: Array, default: () => [] },
  alertas: { type: Array, default: () => [] },
  cargando: { type: Boolean, default: false },
  idsSeleccionados: { type: Array, default: () => [] },
  alertasSeleccionadas: { type: Array, default: () => [] }
})

const emit = defineEmits([
  'Back',
  'centrar',
  'centrarAlerta',
  'recargar',
  'update:idsSeleccionados',
  'update:alertasSeleccionadas'
])

// Control de acordeones
const mostrarBases = ref(true)
const mostrarAlertas = ref(true)

// Búsqueda unificada y filtros
const busqueda = ref('')
const filtroTipoBase = ref('TODOS')
const filtroEstadoAlerta = ref('TODAS')

// Catálogo oficial usando prefijos/códigos clave para coincidencia exacta sin importar sufijos
const ESTADOS_OFICIALES = [
  { label: 'Todas', value: 'TODAS', activeClass: 'bg-slate-600 text-white border-slate-500' },
  { label: 'Pendiente', value: 'PENDIENTE', activeClass: 'bg-red-600 text-white border-red-500' },
  { label: '5.14 Desplazándose', value: '5.14', activeClass: 'bg-amber-600 text-white border-amber-500' },
  { label: '5.03 En Sitio', value: '5.03', activeClass: 'bg-blue-600 text-white border-blue-500' },
  { label: '5.50 Finalizado', value: '5.50', activeClass: 'bg-emerald-600 text-white border-emerald-500' }
]

// Función auxiliar para verificar si una alerta coincide con el estado seleccionado
const coincideConEstado = (alerta, filtro) => {
  if (filtro === 'TODAS') return true
  const estadoReal = (alerta.estado_actual || 'PENDIENTE').toUpperCase().trim()
  if (filtro === 'PENDIENTE') return estadoReal === 'PENDIENTE'
  return estadoReal.includes(filtro)
}

// Conteo rápido por estado
const conteoPorEstado = computed(() => {
  const conteo = {
    TODAS: props.alertas.length,
    PENDIENTE: 0,
    '5.14': 0,
    '5.03': 0,
    '5.50': 0
  }
  props.alertas.forEach((a) => {
    const est = (a.estado_actual || 'PENDIENTE').toUpperCase().trim()
    if (est === 'PENDIENTE') conteo.PENDIENTE += 1
    else if (est.includes('5.14')) conteo['5.14'] += 1
    else if (est.includes('5.03')) conteo['5.03'] += 1
    else if (est.includes('5.50')) conteo['5.50'] += 1
  })
  return conteo
})

// Conteo rápido por tipo de base
const conteoPorTipoBase = computed(() => {
  let cais = 0
  let estaciones = 0
  props.bases.forEach((b) => {
    const tipo = (b.tipo || '').toUpperCase()
    if (tipo.includes('CAI')) cais += 1
    else if (tipo.includes('ESTACION')) estaciones += 1
  })
  return {
    TODOS: props.bases.length,
    CAI: cais,
    ESTACION: estaciones
  }
})

// Filtrado dinámico de alertas (estado + búsqueda)
const alertasFiltradas = computed(() => {
  const query = busqueda.value.trim().toLowerCase()
  return props.alertas.filter((a) => {
    if (!coincideConEstado(a, filtroEstadoAlerta.value)) return false
    if (!query) return true

    const campos = [
      a.codigo_seguimiento,
      a.tipo_alerta,
      a.estado_actual,
      a.descripcion,
      a.nombre_ciudadano,
      a.unidad_cuadrante
    ]
    return campos.some(val => val && String(val).toLowerCase().includes(query))
  })
})

// Filtrado dinámico de bases (tipo + búsqueda)
const basesFiltradas = computed(() => {
  const query = busqueda.value.trim().toLowerCase()
  return props.bases.filter((b) => {
    if (filtroTipoBase.value !== 'TODOS' && !b.tipo?.toUpperCase().includes(filtroTipoBase.value)) {
      return false
    }
    if (!query) return true

    const campos = [b.nombre, b.tipo, b.direccion, b.codigo]
    return campos.some(val => val && String(val).toLowerCase().includes(query))
  })
})

// Estilos dinámicos para la etiqueta de estado de cada tarjeta
const obtenerBadgeEstado = (estadoRaw) => {
  const estado = (estadoRaw || 'PENDIENTE').toUpperCase()
  if (estado === 'PENDIENTE') return 'bg-red-500/20 text-red-400 border border-red-500/30'
  if (estado.includes('5.14')) return 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
  if (estado.includes('5.03')) return 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
  if (estado.includes('5.50')) return 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
  return 'bg-slate-700 text-slate-300 border border-slate-600'
}

// Control de selección individual/masiva de bases
const estaBaseSeleccionada = (id) => props.idsSeleccionados.includes(id)
const toggleBase = (id) => {
  let nueva = [...props.idsSeleccionados]
  if (nueva.includes(id)) nueva = nueva.filter(i => i !== id)
  else nueva.push(id)
  emit('update:idsSeleccionados', nueva)
}

// Control de selección individual/masiva de alertas
const estaAlertaSeleccionada = (id) => props.alertasSeleccionadas.includes(id)
const toggleAlerta = (id) => {
  let nueva = [...props.alertasSeleccionadas]
  if (nueva.includes(id)) nueva = nueva.filter(i => i !== id)
  else nueva.push(id)
  emit('update:alertasSeleccionadas', nueva)
}

// Mostrar u ocultar las alertas actualmente visibles según el filtro activo
const seleccionarAlertasFiltradas = () => {
  const idsFiltrados = alertasFiltradas.value.map(a => a.id)
  const combinados = Array.from(new Set([...props.alertasSeleccionadas, ...idsFiltrados]))
  emit('update:alertasSeleccionadas', combinados)
}

const deseleccionarAlertasFiltradas = () => {
  if (filtroEstadoAlerta.value === 'TODAS' && !busqueda.value.trim()) {
    emit('update:alertasSeleccionadas', [])
  } else {
    const idsFiltrados = new Set(alertasFiltradas.value.map(a => a.id))
    emit('update:alertasSeleccionadas', props.alertasSeleccionadas.filter(id => !idsFiltrados.has(id)))
  }
}

const seleccionarTodasEstaciones = () => {
  const idsVisibles = basesFiltradas.value.map(b => b.id)
  const combinados = Array.from(new Set([...props.idsSeleccionados, ...idsVisibles]))
  emit('update:idsSeleccionados', combinados)
}

const deseleccionarTodasEstaciones = () => {
  if (filtroTipoBase.value === 'TODOS' && !busqueda.value.trim()) {
    emit('update:idsSeleccionados', [])
  } else {
    const idsVisibles = new Set(basesFiltradas.value.map(b => b.id))
    emit('update:idsSeleccionados', props.idsSeleccionados.filter(id => !idsVisibles.has(id)))
  }
}
</script>

<template>
  <aside class="h-full w-80 sm:w-88 bg-slate-800 border-r border-slate-700 flex flex-col z-10 shrink-0 shadow-xl font-sans select-none">
    
    <!-- Topbar -->
    <div class="px-4 py-3.5 border-b border-slate-700 flex items-center justify-between bg-slate-800">
      <div class="flex items-center gap-2 text-white">
        <span class="font-black tracking-wide text-sm uppercase">Centro de Control</span>
      </div>
      <button
        type="button"
        @click="$emit('Back')"
        title="Volver al Menú Principal"
        class="w-9 h-9 bg-slate-900/70 hover:bg-slate-700 border border-slate-700 text-slate-300 hover:text-red-400 rounded-xl flex items-center justify-center transition cursor-pointer"
      >
        <House class="w-4 h-4" />
      </button>
    </div>

    <!-- Estado Operativo + Buscador -->
    <div class="p-3.5 bg-slate-900/50 border-b border-slate-700/60 space-y-3">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span class="text-emerald-400 text-[11px] font-black uppercase tracking-wider">
            Red Operativa Activa
          </span>
        </div>
        <button
          type="button"
          @click="$emit('recargar')"
          class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-700/60 transition cursor-pointer"
          title="Actualizar datos"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': cargando }" />
        </button>
      </div>

      <!-- Buscador rápido -->
      <div class="relative">
        <Search class="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          v-model="busqueda"
          type="text"
          placeholder="Buscar alerta, base o CAI..."
          class="w-full pl-8.5 pr-8 py-2 bg-slate-800/90 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-blue-500 transition"
        />
        <button
          v-if="busqueda"
          type="button"
          @click="busqueda = ''"
          class="text-slate-400 hover:text-white absolute right-2.5 top-1/2 -translate-y-1/2 cursor-pointer"
          title="Limpiar búsqueda"
        >
          <X class="w-3.5 h-3.5" />
        </button>
      </div>
    </div>

    <!-- Contenido desplazable -->
    <div class="flex-1 overflow-y-auto custom-scroll">
      
      <!-- SECCIÓN 1: ACORDEÓN DE ALERTAS Y REPORTES -->
      <div class="border-b border-slate-700/60 bg-slate-900/35">
        <button
          type="button"
          @click="mostrarAlertas = !mostrarAlertas"
          class="w-full px-3.5 py-3 flex items-center justify-between text-left hover:bg-slate-700/30 transition cursor-pointer"
        >
          <div class="flex items-center gap-2 min-w-0">
            <Bell class="w-4 h-4 text-red-500 shrink-0" />
            <span class="text-xs font-black text-slate-200 uppercase tracking-wider truncate">
              Alertas y Reportes
            </span>
            <span v-if="conteoPorEstado.PENDIENTE > 0" class="w-2 h-2 rounded-full bg-red-500 animate-ping shrink-0"></span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span class="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300">
              {{ alertasSeleccionadas.length }}/{{ alertas.length }}
            </span>
            <component :is="mostrarAlertas ? ChevronUp : ChevronDown" class="w-4 h-4 text-slate-400" />
          </div>
        </button>

        <!-- Filtros y lista de Alertas -->
        <div v-if="mostrarAlertas" class="px-3.5 pb-3.5 pt-1 space-y-2.5">
          <div class="flex flex-wrap gap-1.5">
            <button
              v-for="est in ESTADOS_OFICIALES"
              :key="est.value"
              type="button"
              @click="filtroEstadoAlerta = est.value"
              class="py-1.5 px-2.5 rounded-lg text-[10px] font-bold border transition cursor-pointer inline-flex items-center gap-1.5"
              :class="filtroEstadoAlerta === est.value
                ? est.activeClass + ' shadow-xs'
                : 'bg-slate-800/80 border-slate-700/80 text-slate-400 hover:text-slate-200 hover:bg-slate-700/50'"
            >
              <span>{{ est.label }}</span>
              <span class="px-1.5 py-0.2 rounded bg-black/25 text-[9px] font-black">
                {{ conteoPorEstado[est.value] ?? 0 }}
              </span>
            </button>
          </div>

          <div class="flex justify-between text-[10px] text-slate-400 px-0.5">
            <button type="button" @click="seleccionarAlertasFiltradas" class="hover:text-white transition underline cursor-pointer">
              Mostrar {{ filtroEstadoAlerta === 'TODAS' ? 'todas' : 'filtradas' }}
            </button>
            <button type="button" @click="deseleccionarAlertasFiltradas" class="hover:text-red-400 transition underline cursor-pointer">
              Ocultar {{ filtroEstadoAlerta === 'TODAS' ? 'todas' : 'filtradas' }}
            </button>
          </div>

          <!-- Lista de Alertas -->
          <div v-if="alertasFiltradas.length === 0" class="text-center py-6 text-[11px] text-slate-500 bg-slate-800/40 rounded-xl border border-slate-700/40">
            No hay alertas que coincidan con el filtro actual.
          </div>

          <div v-else class="space-y-2 max-h-64 overflow-y-auto custom-scroll pr-0.5">
            <div 
              v-for="alerta in alertasFiltradas" 
              :key="alerta.id"
              class="p-2.5 bg-slate-900/70 hover:bg-slate-700/45 border border-slate-700/60 rounded-xl transition flex items-start gap-2.5"
            >
              <button
                type="button"
                @click.stop="toggleAlerta(alerta.id)"
                class="mt-0.5 text-slate-400 hover:text-red-400 transition cursor-pointer shrink-0"
                :title="estaAlertaSeleccionada(alerta.id) ? 'Ocultar en mapa' : 'Mostrar en mapa'"
              >
                <CheckSquare v-if="estaAlertaSeleccionada(alerta.id)" class="w-4 h-4 text-red-500" />
                <Square v-else class="w-4 h-4 text-slate-600" />
              </button>

              <div class="flex-1 min-w-0 space-y-1">
                <div class="flex items-start justify-between gap-2">
                  <span class="text-xs font-bold text-white leading-snug line-clamp-1">
                    <span v-if="alerta.codigo_seguimiento" class="text-slate-400 font-mono mr-1">
                      {{ alerta.codigo_seguimiento }}
                    </span>
                    {{ alerta.tipo_alerta || 'Alerta Ciudadana' }}
                  </span>
                </div>

                <div>
                  <span
                    class="px-2 py-0.5 rounded-md text-[9px] font-black uppercase inline-block"
                    :class="obtenerBadgeEstado(alerta.estado_actual)"
                  >
                    {{ alerta.estado_actual || 'PENDIENTE' }}
                  </span>
                </div>

                <p class="text-[11px] text-slate-400 line-clamp-2 leading-relaxed">
                  {{ alerta.descripcion || 'Sin descripción registrada.' }}
                </p>

                <button
                  type="button"
                  @click="$emit('centrarAlerta', alerta)"
                  class="inline-flex items-center gap-1 text-[10px] font-bold text-blue-400 hover:text-blue-300 transition cursor-pointer pt-0.5"
                >
                  <Crosshair class="w-3 h-3" />
                  <span>Ver en el mapa</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- SECCIÓN 2: ACORDEÓN DE BASES Y CAIS -->
      <div class="border-b border-slate-700/60 bg-slate-900/20">
        <button
          type="button"
          @click="mostrarBases = !mostrarBases"
          class="w-full px-3.5 py-3 flex items-center justify-between text-left hover:bg-slate-700/30 transition cursor-pointer"
        >
          <div class="flex items-center gap-2 min-w-0">
            <Siren class="w-4 h-4 text-gecap-blue shrink-0" />
            <span class="text-xs font-black text-slate-200 uppercase tracking-wider truncate">
              Bases y CAIs
            </span>
          </div>
          <div class="flex items-center gap-2 shrink-0">
            <span class="px-2 py-0.5 rounded-md bg-slate-800 border border-slate-700 text-[10px] font-bold text-slate-300">
              {{ idsSeleccionados.length }}/{{ bases.length }}
            </span>
            <component :is="mostrarBases ? ChevronUp : ChevronDown" class="w-4 h-4 text-slate-400" />
          </div>
        </button>

        <div v-if="mostrarBases" class="px-3.5 pb-3.5 pt-1 space-y-2.5">
          <div class="flex flex-wrap gap-1.5">
            <button
              type="button"
              @click="filtroTipoBase = 'TODOS'"
              class="py-1.5 px-2.5 rounded-lg text-[10px] font-bold border transition cursor-pointer inline-flex items-center gap-1"
              :class="filtroTipoBase === 'TODOS'
                ? 'bg-blue-600 text-white border-blue-500 shadow-xs'
                : 'bg-slate-800/80 border-slate-700/80 text-slate-400 hover:text-slate-200'"
            >
              <span>Todas</span>
              <span class="px-1.5 py-0.2 rounded bg-black/25 text-[9px] font-black">{{ conteoPorTipoBase.TODOS }}</span>
            </button>
            <button
              type="button"
              @click="filtroTipoBase = 'CAI'"
              class="py-1.5 px-2.5 rounded-lg text-[10px] font-bold border transition cursor-pointer inline-flex items-center gap-1"
              :class="filtroTipoBase === 'CAI'
                ? 'bg-red-600 text-white border-red-500 shadow-xs'
                : 'bg-slate-800/80 border-slate-700/80 text-slate-400 hover:text-slate-200'"
            >
              <span>CAIs</span>
              <span class="px-1.5 py-0.2 rounded bg-black/25 text-[9px] font-black">{{ conteoPorTipoBase.CAI }}</span>
            </button>
            <button
              type="button"
              @click="filtroTipoBase = 'ESTACION'"
              class="py-1.5 px-2.5 rounded-lg text-[10px] font-bold border transition cursor-pointer inline-flex items-center gap-1"
              :class="filtroTipoBase === 'ESTACION'
                ? 'bg-blue-600 text-white border-blue-500 shadow-xs'
                : 'bg-slate-800/80 border-slate-700/80 text-slate-400 hover:text-slate-200'"
            >
              <span>Estaciones</span>
              <span class="px-1.5 py-0.2 rounded bg-black/25 text-[9px] font-black">{{ conteoPorTipoBase.ESTACION }}</span>
            </button>
          </div>

          <div class="flex justify-between text-[10px] text-slate-400 px-0.5">
            <button type="button" @click="seleccionarTodasEstaciones" class="hover:text-white transition underline cursor-pointer">
              Mostrar todos
            </button>
            <button type="button" @click="deseleccionarTodasEstaciones" class="hover:text-red-400 transition underline cursor-pointer">
              Ocultar todos
            </button>
          </div>

          <div v-if="basesFiltradas.length === 0" class="text-center py-5 text-[11px] text-slate-500 bg-slate-800/40 rounded-xl border border-slate-700/40">
            No hay bases o CAIs para mostrar.
          </div>

          <div v-else class="space-y-1.5 max-h-60 overflow-y-auto custom-scroll pr-0.5">
            <div
              v-for="base in basesFiltradas"
              :key="base.id"
              class="p-2.5 bg-slate-900/60 hover:bg-slate-700/45 border border-slate-700/50 rounded-xl transition flex items-center justify-between gap-2.5"
            >
              <div class="flex items-center gap-2.5 min-w-0">
                <button
                  type="button"
                  @click.stop="toggleBase(base.id)"
                  class="text-slate-400 hover:text-blue-400 transition cursor-pointer shrink-0"
                  :title="estaBaseSeleccionada(base.id) ? 'Ocultar en mapa' : 'Mostrar en mapa'"
                >
                  <CheckSquare v-if="estaBaseSeleccionada(base.id)" class="w-4 h-4 text-blue-500" />
                  <Square v-else class="w-4 h-4 text-slate-600" />
                </button>

                <div class="w-7 h-7 rounded-lg bg-slate-800 border border-slate-700 flex items-center justify-center shrink-0">
                  <Shield
                    v-if="base.tipo?.toUpperCase().includes('CAI')"
                    class="w-3.5 h-3.5 text-red-400"
                  />
                  <Flag
                    v-else
                    class="w-3.5 h-3.5 text-blue-400"
                  />
                </div>

                <div class="min-w-0">
                  <h4 class="text-xs font-bold text-white truncate">{{ base.nombre }}</h4>
                  <div class="flex items-center gap-1.5 text-[10px] text-slate-400 mt-0.5">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0"></span>
                    <span class="uppercase font-semibold">{{ base.tipo || 'UNIDAD' }}</span>
                    <span>•</span>
                    <span>En línea</span>
                  </div>
                </div>
              </div>

              <button
                type="button"
                @click="$emit('centrar', base)"
                class="p-1.5 rounded-lg text-slate-400 hover:text-blue-400 hover:bg-slate-800 transition cursor-pointer shrink-0"
                title="Centrar en el mapa"
              >
                <Crosshair class="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

    </div>

    <!-- Footer del Sidebar -->
    <div class="p-3 border-t border-slate-700 bg-slate-900/40 text-center text-[10px] text-slate-400 font-mono">
      GECAP v1.0 • Tuluá
    </div>
  </aside>
</template>

<style scoped>
.custom-scroll::-webkit-scrollbar { width: 5px; }
.custom-scroll::-webkit-scrollbar-track { background: rgba(15, 23, 42, 0.4); border-radius: 4px; }
.custom-scroll::-webkit-scrollbar-thumb { background: rgba(51, 65, 85, 0.8); border-radius: 4px; }
.custom-scroll::-webkit-scrollbar-thumb:hover { background: rgba(71, 85, 105, 1); }
</style>