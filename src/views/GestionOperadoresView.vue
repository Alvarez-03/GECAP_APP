<script setup>
import { ref, computed, onMounted, watch } from 'vue'
import { useRouter } from 'vue-router'
import {
  Shield,
  Search,
  ArrowLeft,
  RefreshCw,
  Mail,
  UserPlus,
  Award,
  Radio,
  UserCheck,
  Loader2,
  Pencil,
  ChevronLeft,
  ChevronRight
} from 'lucide-vue-next'
import { toast } from 'vue3-toastify'
import 'vue3-toastify/dist/index.css'
import { supabase } from '../services/supabase'
import {
  obtenerCuadrantesService,
  registrarOperadorService,
  actualizarOperadorService
} from '../services/operadorService'
import OperadorModal from '../components/policia/OperadorModal.vue'

const router = useRouter()

// Estado de datos y paginación
const operadores = ref([])
const cargando = ref(true)
const cargandoPagina = ref(false)
const busqueda = ref('')
const cuadrantesLista = ref([])

const paginaActual = ref(1)
const porPagina = 10
const totalRegistrosFiltrados = ref(0)
const conteoTotalOperadores = ref(0)

// Estados del Modal
const mostrarModal = ref(false)
const guardando = ref(false)
const operadorAEditar = ref(null) // null = creando, objeto = editando

// Consultar total de operadores sin descargar toda la tabla
const cargarConteoTotal = async () => {
  try {
    const { count, error } = await supabase
      .from('operador_cuadrantes')
      .select('*', { count: 'exact', head: true })

    if (!error) {
      conteoTotalOperadores.value = count ?? 0
    }
  } catch (error) {
    console.warn('No se pudo obtener el conteo total de operadores:', error)
  }
}

// Consultar operadores de 10 en 10 desde Supabase
const cargarPaginaOperadores = async (pagina = 1, esCargaInicial = false) => {
  try {
    if (esCargaInicial) {
      cargando.value = true
    } else {
      cargandoPagina.value = true
    }

    const desde = (pagina - 1) * porPagina
    const hasta = desde + porPagina - 1

    let query = supabase
      .from('operador_cuadrantes')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })

    const termino = busqueda.value.trim()
    if (termino) {
      const patron = `%${termino}%`
      query = query.or(
        `nombre_completo.ilike.${patron},placa_identificacion.ilike.${patron},email.ilike.${patron},rango.ilike.${patron},rol.ilike.${patron}`
      )
    }

    const { data, error, count } = await query.range(desde, hasta)

    if (error) throw error

    operadores.value = data || []
    totalRegistrosFiltrados.value = count ?? 0
    paginaActual.value = pagina
  } catch (error) {
    console.error('Error al cargar operadores:', error)
    toast.error('No se pudo cargar la información del servidor.', { position: 'top-center' })
  } finally {
    cargando.value = false
    cargandoPagina.value = false
  }
}

// Cargar datos iniciales
const cargarDatos = async () => {
  try {
    const esPrimeraCarga = operadores.value.length === 0
    if (esPrimeraCarga) {
      cargando.value = true
    } else {
      cargandoPagina.value = true
    }

    const [cuadrantesData] = await Promise.all([
      obtenerCuadrantesService(),
      cargarConteoTotal(),
      cargarPaginaOperadores(paginaActual.value, false)
    ])

    cuadrantesLista.value = cuadrantesData || []
  } catch (error) {
    console.error('Error al cargar datos:', error)
    toast.error('No se pudo cargar la información del servidor.', { position: 'top-center' })
  } finally {
    cargando.value = false
    cargandoPagina.value = false
  }
}

onMounted(() => {
  cargarDatos()
})

// Debounce al buscar para no saturar peticiones en cada tecla
let debounceTimer = null
watch(busqueda, () => {
  clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    cargarPaginaOperadores(1, false)
  }, 300)
})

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
  cargarPaginaOperadores(pagina, false)
}

// Obtener iniciales para el avatar circular
const obtenerIniciales = (nombre) => {
  if (!nombre) return 'OP'
  const partes = nombre.trim().split(/\s+/)
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return (partes[0][0] + partes[1][0]).toUpperCase()
}

// Obtener nombre amigable del cuadrante
const obtenerNombreCuadrante = (idCuadrante) => {
  if (!idCuadrante) return 'Sin asignar'
  const cuadrante = cuadrantesLista.value.find(c => c.id === idCuadrante)
  return cuadrante
    ? (cuadrante.nombre || cuadrante.codigo || `Cuadrante (${String(idCuadrante).slice(0, 6)})`)
    : 'Cuadrante no encontrado'
}

// Abrir modal de Registro
const abrirModalRegistro = () => {
  operadorAEditar.value = null
  mostrarModal.value = true
}

// Abrir modal de Edición
const abrirModalEdicion = (op) => {
  operadorAEditar.value = op
  mostrarModal.value = true
}

// Guardar (Crear o Editar)
const manejarGuardado = async (formData) => {
  if (!formData.nombre_completo || !formData.placa_identificacion || !formData.email) {
    toast.warning('Por favor completa los campos obligatorios (Nombre, Placa, Email).', { position: 'top-center' })
    return
  }

  try {
    guardando.value = true

    // Resolver base policial (estación) asociada automáticamente al cuadrante elegido
    const cuadranteSeleccionado = cuadrantesLista.value.find(c => c.id === formData.id_cuadrante)
    const basePolicialId = cuadranteSeleccionado?.base_policial_id || null

    if (operadorAEditar.value) {
      await actualizarOperadorService(operadorAEditar.value.id, formData, basePolicialId)
      toast.success('¡Operador actualizado exitosamente!', { position: 'top-center' })
    } else {
      if (!formData.password) {
        toast.warning('La contraseña es obligatoria para nuevos operadores.', { position: 'top-center' })
        guardando.value = false
        return
      }
      await registrarOperadorService(formData, basePolicialId)
      toast.success('¡Operador registrado exitosamente!', { position: 'top-center' })
    }

    mostrarModal.value = false
    await Promise.all([
      cargarConteoTotal(),
      cargarPaginaOperadores(paginaActual.value, false)
    ])
  } catch (error) {
    console.error('Error en operación:', error)
    toast.error(`Error: ${error.message || 'Error desconocido'}`, { position: 'top-center' })
  } finally {
    guardando.value = false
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
        <button @click="volverAlDashboard" class="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 flex items-center justify-center transition-colors cursor-pointer" title="Volver">
          <ArrowLeft class="w-5 h-5" />
        </button>
        <div class="w-10 h-10 rounded-xl flex items-center justify-center text-white">
          <img src="/LOGO_GECAP.png" alt="Escudo GECAP" class="w-full h-full object-contain" />
        </div>
        <div>
          <h1 class="text-sm sm:text-base font-black tracking-wider uppercase text-white">
            GECAP — GESTIÓN DE OPERADORES
          </h1>
          <p class="text-[11px] text-slate-400 font-medium">
            Control y supervisión de personal adscrito a cuadrantes policiales
          </p>
        </div>
      </div>

      <div class="flex items-center gap-3">
        <button @click="cargarDatos" :disabled="cargando || cargandoPagina" class="flex items-center gap-2 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-300 px-3.5 py-2 rounded-xl text-base font-bold transition-all cursor-pointer disabled:opacity-50" title="Actualizar datos">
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
          Operadores
        </h2>
        <p class="text-sm text-slate-500 mt-1">
          Gestiona el personal operativo, rangos, placas y cuadrantes asignados en la plataforma.
        </p>
      </div>

      <!-- TARJETA RESUMEN -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <div class="bg-white border border-slate-200/90 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
          <div class="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200/80 text-amber-600 flex items-center justify-center shrink-0">
            <UserCheck class="w-5 h-5" />
          </div>
          <div>
            <div class="text-2xl font-black text-slate-900 leading-none">
              {{ conteoTotalOperadores }}
            </div>
            <div class="text-xs font-medium text-slate-500 mt-1.5">
              Total operadores registrados
            </div>
          </div>
        </div>

        <div class="bg-white border border-slate-200/90 rounded-2xl p-5 flex items-center gap-4 shadow-xs">
          <div class="w-12 h-12 rounded-xl bg-slate-100 border border-slate-200 text-slate-700 flex items-center justify-center shrink-0">
            <Radio class="w-5 h-5" />
          </div>
          <div>
            <div class="text-2xl font-black text-slate-900 leading-none">
              {{ cuadrantesLista.length }}
            </div>
            <div class="text-xs font-medium text-slate-500 mt-1.5">
              Cuadrantes disponibles
            </div>
          </div>
        </div>
      </div>

      <!-- BARRA DE BÚSQUEDA Y BOTÓN REGISTRAR -->
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
        <div class="relative w-full sm:w-96">
          <Search class="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input 
            v-model="busqueda"
            type="text"
            placeholder="Buscar por nombre, placa, correo o rango"
            class="w-full pl-10 pr-4 py-2.5 bg-white border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 shadow-xs focus:outline-none focus:ring-2 focus:ring-gecap-darkblue/20 focus:border-gecap-darkblue transition-all"
          />
        </div>

        <button 
          @click="abrirModalRegistro"
          class="flex items-center justify-center gap-2 bg-amber-400 hover:bg-amber-500 text-slate-950 px-4 py-2.5 rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-xs cursor-pointer self-start sm:self-auto"
        >
          <UserPlus class="w-4 h-4" />
          <span>Registrar Operador</span>
        </button>
      </div>

      <!-- ESTADO DE CARGA INICIAL -->
      <div v-if="cargando" class="flex-1 flex flex-col items-center justify-center py-20 bg-white border border-slate-200 rounded-2xl shadow-xs">
        <Loader2 class="w-9 h-9 animate-spin text-gecap-darkblue mb-3" />
        <p class="text-xs text-slate-500 font-bold uppercase tracking-wider">Cargando operadores...</p>
      </div>

      <!-- ESTADO VACÍO -->
      <div v-else-if="operadores.length === 0" class="flex-1 flex flex-col items-center justify-center py-20 bg-white border border-slate-200 rounded-2xl shadow-xs">
        <Shield class="w-11 h-11 text-slate-300 mb-3" />
        <p class="text-sm font-bold text-slate-700">No se encontraron operadores registrados</p>
        <p class="text-xs text-slate-400 mt-1">Verifica los filtros de búsqueda o registra un nuevo operador.</p>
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
                <th class="py-3.5 px-5">Operador</th>
                <th class="py-3.5 px-4">Placa y Rango</th>
                <th class="py-3.5 px-4">Correo Institucional</th>
                <th class="py-3.5 px-4">Rol</th>
                <th class="py-3.5 px-4">Cuadrante</th>
                <th class="py-3.5 px-4">Registro</th>
                <th class="py-3.5 px-5 text-right">Acciones</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-sm text-slate-700">
              <tr 
                v-for="op in operadores" 
                :key="op.id"
                class="hover:bg-slate-50/90 transition-colors"
              >
                <!-- Nombre + Avatar -->
                <td class="py-3.5 px-5">
                  <div class="flex items-center gap-3">
                    <div class="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-600 font-bold text-xs flex items-center justify-center shrink-0">
                      {{ obtenerIniciales(op.nombre_completo) }}
                    </div>
                    <span class="font-bold text-slate-900 uppercase block truncate">
                      {{ op.nombre_completo || 'Sin nombre' }}
                    </span>
                  </div>
                </td>

                <!-- Placa y Rango -->
                <td class="py-3.5 px-4 whitespace-nowrap">
                  <div class="flex flex-col gap-0.5">
                    <span class="inline-flex items-center gap-1.5 text-slate-800 font-bold text-xs">
                      <Award class="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      {{ op.rango || 'Sin rango' }}
                    </span>
                    <span class="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-500">
                      <Shield class="w-3 h-3 text-slate-400 shrink-0" />
                      Placa: {{ op.placa_identificacion || 'N/A' }}
                    </span>
                  </div>
                </td>

                <!-- Correo Institucional -->
                <td class="py-3.5 px-4 whitespace-nowrap">
                  <span class="inline-flex items-center gap-1.5 text-slate-600 text-xs font-medium">
                    <Mail class="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    {{ op.email || 'No registrado' }}
                  </span>
                </td>

                <!-- Rol -->
                <td class="py-3.5 px-4 whitespace-nowrap">
                  <span class="px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700 border border-slate-200 inline-block">
                    {{ op.rol || 'OPERADOR' }}
                  </span>
                </td>

                <!-- Cuadrante -->
                <td class="py-3.5 px-4 whitespace-nowrap">
                  <span class="inline-flex items-center gap-1.5 text-xs text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-200 font-semibold">
                    <Radio class="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    {{ obtenerNombreCuadrante(op.id_cuadrante) }}
                  </span>
                </td>

                <!-- Fecha Registro -->
                <td class="py-3.5 px-4 whitespace-nowrap text-slate-500 text-xs font-medium">
                  {{ op.created_at ? new Date(op.created_at).toLocaleDateString('es-CO') : 'N/A' }}
                </td>

                <!-- Acciones -->
                <td class="py-3.5 px-5 text-right whitespace-nowrap">
                  <button 
                    @click="abrirModalEdicion(op)"
                    class="px-3 py-1.5 bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 rounded-lg text-xs font-bold transition-all cursor-pointer inline-flex items-center gap-1.5 shadow-2xs"
                    title="Editar Operador"
                  >
                    <Pencil class="w-3.5 h-3.5 text-slate-500" />
                    <span>Editar</span>
                  </button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- PIE DE TABLA CON PAGINACIÓN -->
        <div class="px-5 py-3.5 border-t border-slate-200 bg-slate-50/60 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p class="text-xs text-slate-500 font-medium">
            Mostrando <strong class="text-slate-700">{{ operadores.length }}</strong> de <strong class="text-slate-700">{{ totalRegistrosFiltrados }}</strong> operadores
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

    <!-- COMPONENTE MODAL MODULARIZADO -->
    <OperadorModal 
      v-model="mostrarModal"
      :operadorAEditar="operadorAEditar"
      :cuadrantesLista="cuadrantesLista"
      :guardando="guardando"
      @guardar="manejarGuardado"
    />

    <!-- PIE DE PÁGINA -->
    <footer class="py-4 text-center border-t border-slate-200 bg-white text-[11px] text-slate-400 font-medium">
      GECAP — Sistema Inteligente de Gestión Estratégica de Cuadrantes y Atención Policial © 2026
    </footer>

  </div>
</template>
```[cite: 13]