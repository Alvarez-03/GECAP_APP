<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  Users,
  Search,
  ArrowLeft,
  RefreshCw,
  MapPin,
  Loader2,
  UserCheck,
  Ban,
  Lock,
  Unlock,
  AlertTriangle,
  ChevronLeft,
  ChevronRight
} from 'lucide-vue-next'
import { toast } from 'vue3-toastify'
import 'vue3-toastify/dist/index.css'

import { supabase } from '../services/supabase'
import { cambiarEstadoCiudadanoService } from '../services/authService'

const router = useRouter()

// Estado de datos y paginación
const ciudadanos = ref([])
const cargando = ref(true)
const cargandoPagina = ref(false)
const busqueda = ref('')
const filtroEstado = ref('todos') // 'todos' | 'activos' | 'bloqueados'
const procesandoId = ref(null)

const paginaActual = ref(1)
const porPagina = 10
const totalRegistrosFiltrados = ref(0)

// Contadores globales para las tarjetas KPI y pestañas
const conteoTotal = ref(0)
const conteoActivos = ref(0)
const conteoBloqueados = ref(0)

// Estados para el Modal de Confirmación
const mostrarModalConfirmacion = ref(false)
const ciudadanoSeleccionado = ref(null)

// Obtener contadores globales sin descargar todos los registros
const cargarEstadisticasGlobales = async () => {
  try {
    const [resTotal, resActivos, resBloqueados] = await Promise.all([
      supabase.from('ciudadanos').select('*', { count: 'exact', head: true }),
      supabase.from('ciudadanos').select('*', { count: 'exact', head: true }).neq('activo', false),
      supabase.from('ciudadanos').select('*', { count: 'exact', head: true }).eq('activo', false)
    ])

    if (!resTotal.error) conteoTotal.value = resTotal.count ?? 0
    if (!resActivos.error) conteoActivos.value = resActivos.count ?? 0
    if (!resBloqueados.error) conteoBloqueados.value = resBloqueados.count ?? 0
  } catch (error) {
    console.warn('No se pudieron actualizar las estadísticas globales:', error)
  }
}

// Consultar de 10 en 10 desde Supabase según página, filtro y búsqueda
const cargarPaginaCiudadanos = async (pagina = 1, esCargaInicial = false) => {
  try {
    if (esCargaInicial) {
      cargando.value = true
    } else {
      cargandoPagina.value = true
    }

    const desde = (pagina - 1) * porPagina
    const hasta = desde + porPagina - 1

    let query = supabase
      .from('ciudadanos')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })

    // Filtro por estado (Todos / Activos / Bloqueados)
    if (filtroEstado.value === 'activos') {
      query = query.neq('activo', false)
    } else if (filtroEstado.value === 'bloqueados') {
      query = query.eq('activo', false)
    }

    // Filtro de búsqueda en servidor para soportar miles de registros
    const termino = busqueda.value.trim()
    if (termino) {
      const patron = `%${termino}%`
      query = query.or(
        `nombre_completo.ilike.${patron},numero_documento.ilike.${patron},email.ilike.${patron},telefono.ilike.${patron},direccion.ilike.${patron}`
      )
    }

    const { data, error, count } = await query.range(desde, hasta)

    if (error) throw error

    ciudadanos.value = data || []
    totalRegistrosFiltrados.value = count ?? 0
    paginaActual.value = pagina
  } catch (error) {
    console.error('Error al cargar ciudadanos:', error)
    toast.error('No se pudo cargar la lista de ciudadanos.', { position: 'top-center' })
  } finally {
    cargando.value = false
    cargandoPagina.value = false
  }
}

const recargarTodo = async () => {
  await Promise.all([
    cargarEstadisticasGlobales(),
    cargarPaginaCiudadanos(paginaActual.value, ciudadanos.value.length === 0)
  ])
}

onMounted(() => {
  recargarTodo()
})

// Debounce suave al escribir en el buscador para no saturar consultas
let debounceTimer = null
watch(busqueda, () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    cargarPaginaCiudadanos(1, false)
  }, 300)
})

const cambiarFiltroEstado = (nuevoFiltro) => {
  if (filtroEstado.value === nuevoFiltro) return
  filtroEstado.value = nuevoFiltro
  cargarPaginaCiudadanos(1, false)
}

// Cálculos de paginación
const totalPaginas = computed(() => {
  return Math.max(1, Math.ceil(totalRegistrosFiltrados.value / porPagina))
})

const paginasVisibles = computed(() => {
  const total = totalPaginas.value
  const actual = paginaActual.value
  const maxBotones = 5

  if (total <= maxBotones) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }

  let inicio = Math.max(1, actual - 2)
  let fin = Math.min(total, inicio + maxBotones - 1)

  if (fin - inicio < maxBotones - 1) {
    inicio = Math.max(1, fin - maxBotones + 1)
  }

  const paginas = []
  for (let i = inicio; i <= fin; i++) {
    paginas.push(i)
  }
  return paginas
})

const irAPagina = (pagina) => {
  if (pagina < 1 || pagina > totalPaginas.value || pagina === paginaActual.value) return
  cargarPaginaCiudadanos(pagina, false)
}

// Obtener iniciales para el avatar circular
const obtenerIniciales = (nombre) => {
  if (!nombre) return 'CI'
  const partes = nombre.trim().split(/\s+/)
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return (partes[0][0] + partes[1][0]).toUpperCase()
}

// Abrir el modal de confirmación antes de cambiar el estado
const abrirModalConfirmar = (c) => {
  ciudadanoSeleccionado.value = c
  mostrarModalConfirmacion.value = true
}

// Ejecutar el cambio de estado (Bloquear / Activar) tras confirmar en el modal
const confirmarCambioEstado = async () => {
  if (!ciudadanoSeleccionado.value) return

  const ciudadano = ciudadanoSeleccionado.value
  const nuevoEstado = !ciudadano.activo
  const accionTexto = nuevoEstado ? 'activado' : 'bloqueado'

  try {
    procesandoId.value = ciudadano.user_id
    await cambiarEstadoCiudadanoService(ciudadano.user_id, nuevoEstado)

    // Actualizar contadores y recargar la página actual para mantener consistencia con el filtro
    await Promise.all([
      cargarEstadisticasGlobales(),
      cargarPaginaCiudadanos(paginaActual.value, false)
    ])

    toast.success(`¡Ciudadano ${accionTexto} exitosamente!`, { position: 'top-center' })
    mostrarModalConfirmacion.value = false
    ciudadanoSeleccionado.value = null
  } catch (error) {
    console.error('Error al cambiar estado:', error)
    toast.error(error.message || 'No se pudo actualizar el estado del ciudadano.', { position: 'top-center' })
  } finally {
    procesandoId.value = null
  }
}

const volverAlDashboard = () => {
  router.push('/policia/MenuPrincipal')
}
</script>

<template>
  <div class="min-h-screen bg-slate-50 text-slate-800 flex flex-col font-sans select-none">
    
    <!-- ENCABEZADO -->
    <header class="bg-slate-900 border-b border-slate-800 px-6 py-4 flex items-center justify-between shadow-md">
      <div class="flex items-center gap-3">
        <button 
          @click="volverAlDashboard"
          class="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors cursor-pointer"
          title="Volver"
        >
          <ArrowLeft class="w-5 h-5" />
        </button>
        <div class="w-10 h-10 rounded-xl flex items-center justify-center text-white">
          <img 
            src="/LOGO_GECAP.png" 
            alt="Escudo GECAP" 
            class="w-full h-full object-contain"
          />
        </div>
        <div>
          <h1 class="text-sm sm:text-base font-black tracking-wider uppercase text-white">
            GECAP — GESTIÓN DE CIUDADANOS
          </h1>
          <p class="text-[11px] text-slate-400 font-medium">
            Control, verificación de perfiles y cuentas de usuarios en la plataforma
          </p>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <button 
          @click="recargarTodo"
          :disabled="cargando || cargandoPagina"
          class="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 px-3.5 py-2 rounded-xl text-base font-bold transition-all cursor-pointer disabled:opacity-50"
          title="Actualizar datos"
        >
          <RefreshCw class="w-3.5 h-3.5" :class="{ 'animate-spin': cargando || cargandoPagina }" />
          <span class="hidden sm:inline">Actualizar</span>
        </button>
      </div>
    </header>

    <!-- CUERPO PRINCIPAL -->
    <main class="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-7 flex flex-col space-y-6">
      
      <!-- TÍTULO Y SUBTÍTULO -->
      <div>
        <h2 class="text-2xl sm:text-3xl font-black tracking-tight text-slate-900">
          Ciudadanos
        </h2>
        <p class="text-sm text-slate-500 mt-1">
          Gestiona las cuentas de los ciudadanos registrados en la plataforma.
        </p>
      </div>

      <!-- TARJETAS DE RESUMEN (KPIs) -->
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <!-- Total Ciudadanos -->
        <div class="bg-white border border-slate-200/90 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
          <div class="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
            <Users class="w-5 h-5" />
          </div>
          <div>
            <div class="text-2xl font-black text-slate-900 leading-none">
              {{ conteoTotal }}
            </div>
            <div class="text-xs font-medium text-slate-500 mt-1.5">
              Total ciudadanos
            </div>
          </div>
        </div>

        <!-- Cuentas Activas -->
        <div class="bg-white border border-slate-200/90 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
          <div class="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-600 flex items-center justify-center shrink-0">
            <UserCheck class="w-5 h-5" />
          </div>
          <div>
            <div class="text-2xl font-black text-slate-900 leading-none">
              {{ conteoActivos }}
            </div>
            <div class="text-xs font-medium text-slate-500 mt-1.5">
              Cuentas activas
            </div>
          </div>
        </div>

        <!-- Cuentas Bloqueadas -->
        <div class="bg-white border border-slate-200/90 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
          <div class="w-12 h-12 rounded-xl bg-red-50 border border-red-200/80 text-red-600 flex items-center justify-center shrink-0">
            <Ban class="w-5 h-5" />
          </div>
          <div>
            <div class="text-2xl font-black text-slate-900 leading-none">
              {{ conteoBloqueados }}
            </div>
            <div class="text-xs font-medium text-slate-500 mt-1.5">
              Cuentas bloqueadas
            </div>
          </div>
        </div>
      </div>

      <!-- BARRA DE BÚSQUEDA Y PESTAÑAS DE FILTRO -->
      <div class="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4">
        <div class="relative w-full md:w-96">
          <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input 
            v-model="busqueda"
            type="text"
            placeholder="Buscar por nombre, documento, correo o teléfono"
            class="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-gecap-darkblue/20 focus:border-gecap-darkblue transition-all"
          />
        </div>

        <!-- Pestañas Todos / Activos / Bloqueados -->
        <div class="inline-flex items-center bg-white border border-slate-200 rounded-xl p-1 shadow-xs self-start md:self-auto">
          <button
            @click="cambiarFiltroEstado('todos')"
            :class="filtroEstado === 'todos' ? 'bg-amber-400 text-slate-950 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900 font-medium'"
            class="px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>Todos</span>
            <span class="opacity-80">{{ conteoTotal }}</span>
          </button>
          <button
            @click="cambiarFiltroEstado('activos')"
            :class="filtroEstado === 'activos' ? 'bg-amber-400 text-slate-950 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900 font-medium'"
            class="px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>Activos</span>
            <span class="opacity-80">{{ conteoActivos }}</span>
          </button>
          <button
            @click="cambiarFiltroEstado('bloqueados')"
            :class="filtroEstado === 'bloqueados' ? 'bg-amber-400 text-slate-950 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900 font-medium'"
            class="px-3.5 py-1.5 rounded-lg text-xs transition-all cursor-pointer flex items-center gap-1.5"
          >
            <span>Bloqueados</span>
            <span class="opacity-80">{{ conteoBloqueados }}</span>
          </button>
        </div>
      </div>

      <!-- ESTADO DE CARGA INICIAL -->
      <div v-if="cargando" class="flex-1 flex flex-col items-center justify-center py-20 bg-white border border-slate-200 rounded-2xl shadow-xs">
        <Loader2 class="w-9 h-9 animate-spin text-gecap-darkblue mb-3" />
        <p class="text-xs text-slate-500 font-bold uppercase tracking-wider">Cargando ciudadanos...</p>
      </div>

      <!-- ESTADO VACÍO -->
      <div v-else-if="ciudadanos.length === 0" class="flex-1 flex flex-col items-center justify-center py-20 bg-white border border-slate-200 rounded-2xl shadow-xs">
        <Users class="w-11 h-11 text-slate-300 mb-3" />
        <p class="text-sm font-bold text-slate-700">No se encontraron ciudadanos</p>
        <p class="text-xs text-slate-400 mt-1">Intenta ajustar el término de búsqueda o el filtro seleccionado.</p>
      </div>

      <!-- CONTENEDOR DE TABLA + PAGINACIÓN -->
      <div v-else class="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden relative">
        
        <!-- Indicador sutil al cambiar de página -->
        <div v-if="cargandoPagina" class="absolute inset-0 bg-white/60 backdrop-blur-[1px] z-10 flex items-center justify-center">
          <div class="bg-white border border-slate-200 px-4 py-2 rounded-xl shadow-sm flex items-center gap-2 text-xs font-bold text-slate-700">
            <Loader2 class="w-4 h-4 animate-spin text-gecap-darkblue" />
            <span>Cargando página {{ paginaActual }}...</span>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 bg-slate-50/80 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <th class="py-3.5 px-5">Ciudadano</th>
                <th class="py-3.5 px-4">Documento</th>
                <th class="py-3.5 px-4">Teléfono</th>
                <th class="py-3.5 px-4">Dirección / Sector</th>
                <th class="py-3.5 px-4">Registro</th>
                <th class="py-3.5 px-4">Estado</th>
                <th class="py-3.5 px-5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-sm text-slate-700">
              <tr 
                v-for="c in ciudadanos" 
                :key="c.id || c.user_id"
                class="hover:bg-slate-50/90 transition-colors"
              >
                <!-- Ciudadano (Avatar + Nombre + Correo) -->
                <td class="py-3.5 px-5">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-600 font-bold text-xs flex items-center justify-center shrink-0">
                      {{ obtenerIniciales(c.nombre_completo) }}
                    </div>
                    <div class="min-w-0">
                      <span class="font-bold text-slate-900 block truncate">
                        {{ c.nombre_completo || 'Sin nombre' }}
                      </span>
                      <span class="text-xs text-slate-400 block truncate">
                        {{ c.email || 'No registrado' }}
                      </span>
                    </div>
                  </div>
                </td>

                <!-- Documento (Tipo + Número) -->
                <td class="py-3.5 px-4 whitespace-nowrap">
                  <span class="text-xs font-medium text-slate-400 mr-1.5 uppercase">
                    {{ c.tipo_documento || 'CC' }}
                  </span>
                  <span class="font-bold text-slate-800">
                    {{ c.numero_documento || 'N/A' }}
                  </span>
                </td>

                <!-- Teléfono -->
                <td class="py-3.5 px-4 whitespace-nowrap text-slate-600 font-medium">
                  {{ c.telefono || 'Sin teléfono' }}
                </td>

                <!-- Dirección / Sector -->
                <td class="py-3.5 px-4">
                  <span class="inline-flex items-center gap-1.5 text-slate-600 text-xs">
                    <MapPin v-if="c.direccion" class="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span :class="{ 'text-slate-400': !c.direccion }">
                      {{ c.direccion || 'Sin dirección' }}
                    </span>
                  </span>
                </td>

                <!-- Fecha de Registro -->
                <td class="py-3.5 px-4 whitespace-nowrap text-slate-500 text-xs font-medium">
                  {{ c.created_at ? new Date(c.created_at).toLocaleDateString('es-CO') : 'N/A' }}
                </td>

                <!-- Estado (Activo / Bloqueado) -->
                <td class="py-3.5 px-4 whitespace-nowrap">
                  <span 
                    :class="c.activo !== false
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-red-50 text-red-700 border-red-200'"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border"
                  >
                    <span 
                      :class="c.activo !== false ? 'bg-emerald-500' : 'bg-red-500'"
                      class="w-1.5 h-1.5 rounded-full"
                    ></span>
                    {{ c.activo !== false ? 'Activo' : 'Bloqueado' }}
                  </span>
                </td>

                <!-- Acciones (Bloquear / Desbloquear) -->
                <td class="py-3.5 px-5 text-right whitespace-nowrap">
                  <button 
                    @click="abrirModalConfirmar(c)"
                    :disabled="procesandoId === c.user_id"
                    :class="c.activo !== false
                      ? 'bg-red-50 hover:bg-red-100 text-red-700 border-red-200'
                      : 'bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200'"
                    class="px-3 py-1.5 rounded-lg text-xs font-bold border transition-all cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-50"
                  >
                    <Loader2 v-if="procesandoId === c.user_id" class="w-3.5 h-3.5 animate-spin" />
                    <Lock v-else-if="c.activo !== false" class="w-3.5 h-3.5" />
                    <Unlock v-else class="w-3.5 h-3.5" />
                    <span>{{ c.activo !== false ? 'Bloquear' : 'Desbloquear' }}</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- PIE DE TABLA CON PAGINACIÓN -->
        <div class="px-5 py-3.5 border-t border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p class="text-xs text-slate-500 font-medium">
            Mostrando <strong class="text-slate-700">{{ ciudadanos.length }}</strong> de <strong class="text-slate-700">{{ totalRegistrosFiltrados }}</strong> ciudadanos
          </p>

          <div class="flex items-center gap-1.5">
            <button
              @click="irAPagina(paginaActual - 1)"
              :disabled="paginaActual === 1 || cargandoPagina"
              class="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              title="Página anterior"
            >
              <ChevronLeft class="w-4 h-4" />
            </button>

            <button
              v-for="num in paginasVisibles"
              :key="num"
              @click="irAPagina(num)"
              :disabled="cargandoPagina"
              :class="num === paginaActual
                ? 'bg-amber-400 border-amber-400 text-slate-950 font-black shadow-xs'
                : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-100 font-semibold'"
              class="w-8 h-8 rounded-lg border text-xs flex items-center justify-center transition-all cursor-pointer"
            >
              {{ num }}
            </button>

            <button
              @click="irAPagina(paginaActual + 1)"
              :disabled="paginaActual >= totalPaginas || cargandoPagina"
              class="w-8 h-8 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 flex items-center justify-center transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              title="Página siguiente"
            >
              <ChevronRight class="w-4 h-4" />
            </button>
          </div>
        </div>

      </div>

    </main>

    <!-- MODAL DE CONFIRMACIÓN -->
    <div v-if="mostrarModalConfirmacion" class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
      <div class="bg-white w-full max-w-md rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col">
        
        <!-- Cabecera del Modal -->
        <div class="p-4 bg-slate-50 border-b border-slate-200 flex items-center gap-2.5">
          <div class="w-8 h-8 rounded-lg bg-amber-100 border border-amber-200 text-amber-600 flex items-center justify-center">
            <AlertTriangle class="w-4 h-4" />
          </div>
          <h3 class="text-sm font-black uppercase tracking-wider text-slate-800">
            Confirmar Cambio de Estado
          </h3>
        </div>

        <!-- Contenido del Modal -->
        <div class="p-6 space-y-3 text-slate-700">
          <p class="text-sm font-medium">
            ¿Estás seguro de que deseas 
            <strong :class="ciudadanoSeleccionado?.activo !== false ? 'text-red-600' : 'text-emerald-600'">
              {{ ciudadanoSeleccionado?.activo !== false ? 'bloquear' : 'activar' }}
            </strong> 
            al ciudadano:
          </p>
          <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 font-bold text-center uppercase text-slate-900">
            {{ ciudadanoSeleccionado?.nombre_completo }}
          </div>
          <p class="text-xs text-slate-500">
            {{ ciudadanoSeleccionado?.activo !== false ? 'Al bloquearlo, el usuario no podrá iniciar sesión en la plataforma ni cambiar su contraseña.' : 'Al activarlo, el usuario recuperará el acceso inmediato al sistema.' }}
          </p>
        </div>

        <!-- Botones del Modal -->
        <div class="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3">
          <button 
            @click="mostrarModalConfirmacion = false"
            class="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
          >
            Cancelar
          </button>
          <button 
            @click="confirmarCambioEstado"
            :disabled="procesandoId !== null"
            :class="ciudadanoSeleccionado?.activo !== false ? 'bg-red-600 hover:bg-red-700' : 'bg-emerald-600 hover:bg-emerald-700'"
            class="px-5 py-2 text-white rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all shadow-sm cursor-pointer disabled:opacity-50"
          >
            <Loader2 v-if="procesandoId !== null" class="w-4 h-4 animate-spin" />
            {{ ciudadanoSeleccionado?.activo !== false ? 'Sí, Bloquear' : 'Sí, Activar' }}
          </button>
        </div>

      </div>
    </div>

    <!-- PIE DE PÁGINA -->
    <footer class="py-4 text-center border-t border-slate-200 bg-white text-[11px] text-slate-400 font-medium">
      GECAP — Sistema Inteligente de Gestión Estratégica de Cuadrantes y Atención Policial © 2026
    </footer>

  </div>
</template>
```[cite: 3, 11, 12]