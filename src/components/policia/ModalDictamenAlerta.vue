<script setup>
import { ref, computed, watch, onMounted } from 'vue'
import {
  X,
  FileCheck2,
  Save,
  RotateCcw,
  Loader2,
  FileDown,
  ClipboardList,
  FileText,
  Copy,
  Check
} from 'lucide-vue-next'
import { toast } from 'vue3-toastify'
import { reportesService } from '../../services/reportesService'
import { construirTextoDictamenPolicial } from '../../utils/plantillaDictamenPolicial'
import { exportarDictamenPolicialPdf } from '../../utils/exportarDictamenPdf'

const props = defineProps({
  alerta: {
    type: Object,
    required: true
  },
  cuadranteNombre: {
    type: String,
    default: ''
  },
  soloLectura: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['cerrar', 'guardado'])

const guardando = ref(false)
const cargandoExistente = ref(false)
const pestanaActiva = ref('formulario') // 'formulario' | 'vista_previa'
const copiado = ref(false)

const obtenerOperadorGuardado = () => {
  try {
    const raw = localStorage.getItem('operador_gecap')
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

const formatearHoraReporte = (alertaObj) => {
  const rawFecha = alertaObj?.created_at || alertaObj?.fecha
  if (!rawFecha) return ''
  const fecha = new Date(rawFecha)
  if (isNaN(fecha.getTime())) return ''
  return fecha.toLocaleTimeString('es-CO', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

const crearFormularioBase = (alertaObj = props.alerta, operadorObj = obtenerOperadorGuardado()) => {
  const ahora = new Date()
  return {
    operadorDocumento: operadorObj?.placa_identificacion || '',
    patrullaResponsable: alertaObj?.unidad_cuadrante || props.cuadranteNombre || '',
    codigoPolicia: '',
    ciudadMunicipio: 'Guadalajara de Buga, Valle del Cauca',
    fecha: ahora.toLocaleDateString('es-CO', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    }),
    horaInicio: formatearHoraReporte(alertaObj),
    horaFinalizacion: ahora.toLocaleTimeString('es-CO', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: false
    }),
    unidadTexto: props.cuadranteNombre || alertaObj?.unidad_cuadrante || '',
    numeroRadicado: alertaObj?.codigo_seguimiento || '',
    direccionExacta:
      alertaObj?.latitud != null && alertaObj?.longitud != null
        ? `Lat: ${alertaObj.latitud}, Lng: ${alertaObj.longitud}`
        : '',
    jefePatrulla: operadorObj?.nombre_completo
      ? `${operadorObj.rango ? `${operadorObj.rango} ` : ''}${operadorObj.nombre_completo} – Placa / ID: ${operadorObj.placa_identificacion || ''}`
      : '',
    acompanante: '',
    medioTransporte: '',
    origenRequerimiento: 'Línea 123 / GECAP',
    motivoInicial: alertaObj?.tipo_alerta || '',
    calidadPersona: 'Requirente',
    nombrePersona: alertaObj?.nombre_ciudadano || '',
    documentoPersona: alertaObj?.ciudadano_documento || '',
    edadPersona: '',
    direccionPersona: '',
    telefonoPersona: '',
    llegadaLugar: '',
    desarrolloIntervencion: '',
    actuacionesMedidas: '',
    elementosIncautados: 'No aplica',
    estadoCaso: 'Caso cerrado',
    novedadesProcedimiento: 'Sin novedad',
    firma1Nombre: operadorObj?.nombre_completo
      ? `${operadorObj.rango ? `${operadorObj.rango} ` : ''}${operadorObj.nombre_completo}`
      : '',
    firma1Id: operadorObj?.placa_identificacion
      ? `Placa / C.C. N.° ${operadorObj.placa_identificacion}`
      : '',
    firma1Cargo: operadorObj?.rol || 'Operador GECAP',
    firma2Nombre: '',
    firma2Id: '',
    firma2Cargo: ''
  }
}

const form = ref(crearFormularioBase())
const detallesProcedimiento = ref('')

const regenerarPlantilla = (mostrarAviso = false) => {
  if (props.soloLectura) return
  const operadorActual = obtenerOperadorGuardado()
  const datosCompletos = {
    ...crearFormularioBase(props.alerta, operadorActual),
    ...form.value
  }
  detallesProcedimiento.value = construirTextoDictamenPolicial({
    alerta: props.alerta,
    operador: operadorActual,
    cuadranteNombre: props.cuadranteNombre,
    datosAdicionales: datosCompletos
  })
  if (mostrarAviso) {
    toast.info('Vista previa sincronizada con los campos del informe.', { position: 'top-center' })
  }
}

const verVistaPreviaDictamen = () => {
  if (!props.soloLectura) {
    regenerarPlantilla(false)
  }
  pestanaActiva.value = 'vista_previa'
}

const copiarTextoDictamen = async () => {
  if (!detallesProcedimiento.value) return
  try {
    await navigator.clipboard.writeText(detallesProcedimiento.value)
    copiado.value = true
    toast.success('Texto del dictamen copiado al portapapeles.', { position: 'top-center' })
    setTimeout(() => {
      copiado.value = false
    }, 2000)
  } catch {
    toast.error('No se pudo copiar el texto.')
  }
}

// Convierte el texto del informe en bloques estructurados similares al PDF
const seccionesDocumento = computed(() => {
  const texto = String(detallesProcedimiento.value || '').trim()
  if (!texto) return []

  const lineas = texto.split('\n')
  const bloques = []
  let seccionActual = null

  const iniciarSeccionSiNoExiste = (titulo = 'Detalles del Procedimiento') => {
    if (!seccionActual) {
      seccionActual = { titulo, lineas: [] }
      bloques.push(seccionActual)
    }
  }

  for (const rawLinea of lineas) {
    const linea = rawLinea.trim()
    if (!linea) continue

    const esTituloPrincipal = linea.startsWith('INFORME DE POLICÍA')
    const esSeccionNumerada = /^[1-9]\.\s+.+/.test(linea)

    if (esTituloPrincipal) {
      seccionActual = { titulo: linea, lineas: [], esEncabezadoPrincipal: true }
      bloques.push(seccionActual)
    } else if (esSeccionNumerada) {
      seccionActual = { titulo: linea, lineas: [], esSeccion: true }
      bloques.push(seccionActual)
    } else {
      iniciarSeccionSiNoExiste('Resumen y Constancia del Procedimiento')
      seccionActual.lineas.push(linea)
    }
  }

  return bloques
})

const fechaEmisionVista = computed(() =>
  new Date().toLocaleString('es-CO', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
)

watch(
  () => props.alerta,
  async (nueva) => {
    if (!nueva) return
    pestanaActiva.value = props.soloLectura ? 'vista_previa' : 'formulario'
    const operadorActual = obtenerOperadorGuardado()
    form.value = crearFormularioBase(nueva, operadorActual)

    if (!props.soloLectura) {
      regenerarPlantilla(false)
    } else {
      detallesProcedimiento.value = ''
    }

    cargandoExistente.value = true
    const { data } = await reportesService.obtenerDictamenPorAlerta(nueva.id)
    if (data) {
      form.value = {
        ...form.value,
        operadorDocumento: data.operador_documento ?? form.value.operadorDocumento,
        patrullaResponsable: data.patrulla_responsable ?? form.value.patrullaResponsable,
        codigoPolicia: data.codigo_policia ?? '',
        ciudadMunicipio: data.ciudad_municipio ?? form.value.ciudadMunicipio,
        fecha: data.fecha_reporte ?? form.value.fecha,
        horaInicio: data.hora_inicio ?? form.value.horaInicio,
        horaFinalizacion: data.hora_finalizacion ?? form.value.horaFinalizacion,
        unidadTexto: data.unidad_texto ?? form.value.unidadTexto,
        numeroRadicado: data.numero_radicado ?? form.value.numeroRadicado,
        direccionExacta: data.direccion_exacta ?? form.value.direccionExacta,
        jefePatrulla: data.jefe_patrulla ?? form.value.jefePatrulla,
        acompanante: data.acompanante ?? '',
        medioTransporte: data.medio_transporte ?? '',
        origenRequerimiento: data.origen_requerimiento ?? form.value.origenRequerimiento,
        motivoInicial: data.motivo_inicial ?? form.value.motivoInicial,
        calidadPersona: data.calidad_persona ?? form.value.calidadPersona,
        nombrePersona: data.nombre_persona ?? form.value.nombrePersona,
        documentoPersona: data.documento_persona ?? form.value.documentoPersona,
        edadPersona: data.edad_persona ?? '',
        direccionPersona: data.direccion_persona ?? '',
        telefonoPersona: data.telefono_persona ?? '',
        llegadaLugar: data.llegada_lugar ?? '',
        desarrolloIntervencion: data.desarrollo_intervencion ?? '',
        actuacionesMedidas: data.actuaciones_medidas ?? '',
        elementosIncautados: data.elementos_incautados ?? form.value.elementosIncautados,
        estadoCaso: data.estado_caso ?? form.value.estadoCaso,
        novedadesProcedimiento: data.novedades_procedimiento ?? form.value.novedadesProcedimiento,
        firma1Nombre: data.firma1_nombre ?? form.value.firma1Nombre,
        firma1Id: data.firma1_id ?? form.value.firma1Id,
        firma1Cargo: data.firma1_cargo ?? form.value.firma1Cargo,
        firma2Nombre: data.firma2_nombre ?? '',
        firma2Id: data.firma2_id ?? '',
        firma2Cargo: data.firma2_cargo ?? ''
      }

      detallesProcedimiento.value = data.detalles_procedimiento || detallesProcedimiento.value
    }
    cargandoExistente.value = false
  },
  { immediate: true }
)

onMounted(() => {
  if (!props.soloLectura && !detallesProcedimiento.value) {
    regenerarPlantilla(false)
  }
})

const handleDescargarPdf = () => {
  try {
    if (!props.soloLectura && !detallesProcedimiento.value.trim()) {
      regenerarPlantilla(false)
    }
    const datosCompletos = {
      ...crearFormularioBase(props.alerta),
      ...form.value
    }
    exportarDictamenPolicialPdf({
      alerta: props.alerta,
      operadorDocumento: datosCompletos.operadorDocumento.trim(),
      patrullaResponsable: datosCompletos.patrullaResponsable.trim(),
      codigoPolicia: datosCompletos.codigoPolicia.trim(),
      cuadranteNombre: props.cuadranteNombre,
      form: datosCompletos,
      detallesProcedimiento: detallesProcedimiento.value.trim()
    })
    toast.success('PDF del dictamen descargado correctamente.')
  } catch (err) {
    console.error('Error al generar PDF del dictamen:', err)
    toast.error('No se pudo generar el PDF del dictamen.')
  }
}

const handleGuardar = async () => {
  if (props.soloLectura) return

  if (!detallesProcedimiento.value.trim()) {
    regenerarPlantilla(false)
  }

  const datosCompletos = {
    ...crearFormularioBase(props.alerta),
    ...form.value
  }

  if (!datosCompletos.operadorDocumento.trim()) {
    pestanaActiva.value = 'formulario'
    toast.warning('Ingresa el número de identificación del operador.')
    return
  }
  if (!datosCompletos.patrullaResponsable.trim()) {
    pestanaActiva.value = 'formulario'
    toast.warning('Ingresa la patrulla responsable.')
    return
  }
  if (!detallesProcedimiento.value.trim()) {
    toast.warning('El texto del dictamen no puede estar vacío.')
    return
  }

  try {
    guardando.value = true
    const dictamen = await reportesService.guardarDictamenAlerta({
      alertaId: props.alerta.id,
      operadorDocumento: datosCompletos.operadorDocumento.trim(),
      patrullaResponsable: datosCompletos.patrullaResponsable.trim(),
      detallesProcedimiento: detallesProcedimiento.value.trim(),
      codigoPolicia: datosCompletos.codigoPolicia?.trim() || null,
      datosFormulario: datosCompletos
    })
    toast.success('Informe de finalización guardado en alerta_dictamenes.')
    emit('guardado', dictamen)
    emit('cerrar')
  } catch (err) {
    toast.error(err?.message || 'Error al guardar el informe final.')
  } finally {
    guardando.value = false
  }
}

const inputClass =
  'w-full bg-white border border-slate-300 rounded-xl px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 disabled:bg-slate-100 disabled:text-slate-500 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-800 transition-all'
</script>

<template>
  <div class="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto">
    <div class="bg-slate-50 text-slate-800 w-full max-w-4xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden my-auto flex flex-col max-h-[92dvh]">

      <!-- ENCABEZADO -->
      <div class="bg-slate-900 text-white px-4 sm:px-6 py-4 flex items-center justify-between gap-3 shrink-0">
        <div class="flex items-center gap-3 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-400 flex items-center justify-center shrink-0">
            <FileCheck2 class="w-5 h-5" />
          </div>
          <div class="min-w-0">
            <h2 class="text-xs sm:text-sm font-black uppercase tracking-wider truncate">
              {{ soloLectura ? 'Informe de Finalización (Solo Lectura)' : 'Informe de Finalización de Procedimiento' }}
            </h2>
            <p class="text-[11px] text-slate-400 truncate mt-0.5">
              Radicado #{{ alerta.codigo_seguimiento || alerta.id }} · Estado: <span class="text-slate-200 font-semibold">{{ alerta.estado_actual }}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          @click="$emit('cerrar')"
          class="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition cursor-pointer shrink-0"
          title="Cerrar ventana"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- BARRA DE PESTAÑAS (FORMULARIO vs VISTA PREVIA DEL DICTAMEN) -->
      <div class="bg-white border-b border-slate-200 px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <div class="inline-flex items-center bg-slate-100 border border-slate-200 rounded-xl p-1">
          <button
            type="button"
            @click="pestanaActiva = 'formulario'"
            :class="pestanaActiva === 'formulario'
              ? 'bg-white text-slate-900 font-bold shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 font-medium'"
            class="px-3.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <ClipboardList class="w-3.5 h-3.5" />
            <span>1. Datos del Informe</span>
          </button>

          <button
            type="button"
            @click="verVistaPreviaDictamen"
            :class="pestanaActiva === 'vista_previa'
              ? 'bg-amber-400 text-slate-950 font-extrabold shadow-2xs'
              : 'text-slate-600 hover:text-slate-900 font-medium'"
            class="px-3.5 py-1.5 rounded-lg text-xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <FileText class="w-3.5 h-3.5" />
            <span>2. Ver Dictamen</span>
          </button>
        </div>

        <div v-if="cargandoExistente" class="flex items-center gap-2 text-slate-500 text-xs font-medium">
          <Loader2 class="w-3.5 h-3.5 animate-spin" />
          <span>Cargando dictamen registrado...</span>
        </div>
      </div>

      <!-- CUERPO DEL MODAL -->
      <div class="p-4 sm:p-6 overflow-y-auto flex-1 space-y-5 text-xs">

        <!-- PESTAÑA 1: FORMULARIO ESTRUCTURADO -->
        <div v-show="pestanaActiva === 'formulario'" class="space-y-4">

          <!-- DATOS CLAVE DE REGISTRO -->
          <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
            <div class="flex items-center justify-between border-b border-slate-100 pb-2">
              <h3 class="text-xs font-black uppercase tracking-wider text-slate-800">
                Datos Clave de Registro
              </h3>
              <span class="text-[11px] text-slate-400">* Campos obligatorios</span>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div>
                <label class="block font-bold text-slate-700 mb-1">Identificación del Operador *</label>
                <input
                  v-model="form.operadorDocumento"
                  type="text"
                  :disabled="soloLectura"
                  placeholder="Placa / Identificación"
                  :class="inputClass"
                />
              </div>
              <div>
                <label class="block font-bold text-slate-700 mb-1">Patrulla Responsable *</label>
                <input
                  v-model="form.patrullaResponsable"
                  type="text"
                  :disabled="soloLectura"
                  placeholder="Ej. Patrulla Cuadrante 01"
                  :class="inputClass"
                />
              </div>
              <div>
                <label class="block font-bold text-slate-700 mb-1">Código Policía / Ley 1801</label>
                <input
                  v-model="form.codigoPolicia"
                  type="text"
                  :disabled="soloLectura"
                  placeholder="Ej. Ley 1801 Art. 27 Num. 1"
                  :class="inputClass"
                />
              </div>
            </div>
          </div>

          <!-- 1. IDENTIFICACIÓN Y UBICACIÓN -->
          <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
            <h3 class="text-xs font-black uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2">
              1. Identificación y Ubicación
            </h3>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Ciudad / Municipio y Depto.</label>
                <input v-model="form.ciudadMunicipio" type="text" :disabled="soloLectura" :class="inputClass" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Hora inicio (llegada reporte)</label>
                <input v-model="form.horaInicio" type="text" :disabled="soloLectura" placeholder="HH:MM" :class="inputClass" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Hora finalización</label>
                <input v-model="form.horaFinalizacion" type="text" :disabled="soloLectura" placeholder="HH:MM" :class="inputClass" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Unidad / Estación / CAI / Cuadrante</label>
                <input v-model="form.unidadTexto" type="text" :disabled="soloLectura" :class="inputClass" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">N.° caso / Radicado / SECAD / 123</label>
                <input v-model="form.numeroRadicado" type="text" :disabled="soloLectura" :class="inputClass" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Dirección exacta</label>
                <input v-model="form.direccionExacta" type="text" :disabled="soloLectura" :class="inputClass" />
              </div>
            </div>
          </div>

          <!-- 2 Y 3. FUNCIONARIOS Y MOTIVO -->
          <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
            <h3 class="text-xs font-black uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2">
              2 y 3. Funcionarios y Motivo del Llamado
            </h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Jefe de patrulla (Grado, Nombre, Placa)</label>
                <input v-model="form.jefePatrulla" type="text" :disabled="soloLectura" :class="inputClass" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Acompañante (Grado, Nombre, Placa)</label>
                <input v-model="form.acompanante" type="text" :disabled="soloLectura" placeholder="Opcional" :class="inputClass" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Sigla vehículo / Medio transporte</label>
                <input v-model="form.medioTransporte" type="text" :disabled="soloLectura" placeholder="Ej. Motocicleta, Panel, A pie" :class="inputClass" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Origen del requerimiento</label>
                <input v-model="form.origenRequerimiento" type="text" :disabled="soloLectura" placeholder="Línea 123 / Central de radio..." :class="inputClass" />
              </div>
            </div>
          </div>

          <!-- 4. PERSONA INVOLUCRADA -->
          <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
            <h3 class="text-xs font-black uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2">
              4. Persona Involucrada Principal
            </h3>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Calidad en el procedimiento</label>
                <input v-model="form.calidadPersona" type="text" :disabled="soloLectura" placeholder="Requirente / Afectado / Testigo..." :class="inputClass" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Nombres y apellidos</label>
                <input v-model="form.nombrePersona" type="text" :disabled="soloLectura" :class="inputClass" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Tipo y número de documento</label>
                <input v-model="form.documentoPersona" type="text" :disabled="soloLectura" :class="inputClass" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Edad / Fecha nacimiento</label>
                <input v-model="form.edadPersona" type="text" :disabled="soloLectura" :class="inputClass" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Dirección de residencia</label>
                <input v-model="form.direccionPersona" type="text" :disabled="soloLectura" :class="inputClass" />
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Teléfono de contacto</label>
                <input v-model="form.telefonoPersona" type="text" :disabled="soloLectura" :class="inputClass" />
              </div>
            </div>
          </div>

          <!-- 5 Y 6. RELATO Y RESULTADO -->
          <div class="bg-white border border-slate-200 rounded-2xl p-4 shadow-2xs space-y-3">
            <h3 class="text-xs font-black uppercase tracking-wider text-slate-800 border-b border-slate-100 pb-2">
              5 y 6. Relato, Actuaciones y Resultado
            </h3>
            <div class="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Llegada al lugar</label>
                <textarea v-model="form.llegadaLugar" rows="2" :disabled="soloLectura" :class="inputClass"></textarea>
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Desarrollo de la intervención</label>
                <textarea v-model="form.desarrolloIntervencion" rows="2" :disabled="soloLectura" :class="inputClass"></textarea>
              </div>
              <div>
                <label class="block font-semibold text-slate-600 mb-1">Actuaciones y medidas aplicadas</label>
                <textarea v-model="form.actuacionesMedidas" rows="3" :disabled="soloLectura" :class="inputClass"></textarea>
              </div>
              <div class="space-y-2.5">
                <div>
                  <label class="block font-semibold text-slate-600 mb-1">Elementos incautados / recuperados</label>
                  <input v-model="form.elementosIncautados" type="text" :disabled="soloLectura" :class="inputClass" />
                </div>
                <div>
                  <label class="block font-semibold text-slate-600 mb-1">Estado final del caso</label>
                  <input v-model="form.estadoCaso" type="text" :disabled="soloLectura" :class="inputClass" />
                </div>
              </div>
            </div>
            <div>
              <label class="block font-semibold text-slate-600 mb-1">Novedades durante el procedimiento</label>
              <input v-model="form.novedadesProcedimiento" type="text" :disabled="soloLectura" :class="inputClass" />
            </div>
          </div>

        </div>

        <!-- PESTAÑA 2: VISTA PREVIA TIPO DOCUMENTO PDF -->
        <div v-show="pestanaActiva === 'vista_previa'" class="space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 class="text-xs font-black uppercase tracking-wider text-slate-900">
                Vista Previa del Dictamen Oficial
              </h3>
              <p class="text-[11px] text-slate-500">
                Diseño estructurado equivalente al documento PDF exportable.
              </p>
            </div>

            <div class="flex flex-wrap items-center gap-2">
              <button
                type="button"
                @click="copiarTextoDictamen"
                class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 font-bold border border-slate-200 shadow-2xs transition cursor-pointer"
              >
                <Check v-if="copiado" class="w-3.5 h-3.5 text-emerald-600" />
                <Copy v-else class="w-3.5 h-3.5 text-slate-500" />
                <span>{{ copiado ? 'Copiado' : 'Copiar texto' }}</span>
              </button>

              <button
                v-if="!soloLectura"
                type="button"
                @click="regenerarPlantilla(true)"
                class="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 font-bold border border-amber-200 transition cursor-pointer"
              >
                <RotateCcw class="w-3.5 h-3.5" />
                <span>Actualizar con campos</span>
              </button>
            </div>
          </div>

          <!-- HOJA DEL DICTAMEN -->
          <div class="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
            <!-- Encabezado tipo PDF -->
            <div class="bg-slate-900 text-white px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
              <div>
                <p class="text-xs font-black tracking-wider uppercase text-white">
                  GECAP • POLICÍA NACIONAL DE COLOMBIA
                </p>
                <p class="text-[11px] text-slate-300 mt-0.5">
                  INFORME OFICIAL DE FINALIZACIÓN DE PROCEDIMIENTO POLICIAL
                </p>
              </div>
              <div class="text-[11px] text-slate-300 sm:text-right font-mono">
                <div>Radicado: #{{ form.numeroRadicado || alerta.codigo_seguimiento || alerta.id || 'SIN-RADICADO' }}</div>
                <div class="text-slate-400">Generado: {{ fechaEmisionVista }}</div>
              </div>
            </div>

            <!-- Recuadro de trazabilidad -->
            <div class="p-5 border-b border-slate-200 bg-slate-50/90">
              <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-white border border-slate-200 rounded-xl p-3.5">
                <div>
                  <span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">ID / Placa Operador</span>
                  <span class="font-bold text-slate-800 text-xs mt-0.5 block">{{ form.operadorDocumento || 'No registrado' }}</span>
                </div>
                <div>
                  <span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Patrulla Responsable</span>
                  <span class="font-bold text-slate-800 text-xs mt-0.5 block">{{ form.patrullaResponsable || 'No registrada' }}</span>
                </div>
                <div>
                  <span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Código / Ley 1801</span>
                  <span class="font-bold text-slate-800 text-xs mt-0.5 block">{{ form.codigoPolicia || 'No aplica' }}</span>
                </div>
                <div>
                  <span class="block text-[10px] font-bold uppercase tracking-wider text-slate-400">Estado del Caso</span>
                  <span class="font-bold text-emerald-700 text-xs mt-0.5 block">{{ form.estadoCaso || alerta.estado_actual || 'Procedimiento finalizado' }}</span>
                </div>
              </div>
            </div>

            <!-- Cuerpo estructurado del dictamen -->
            <div class="p-5 sm:p-6 space-y-5">
              <div v-if="seccionesDocumento.length === 0" class="text-center py-8 text-slate-400 text-xs">
                No hay contenido generado para mostrar en el dictamen.
              </div>

              <template v-for="(bloque, idx) in seccionesDocumento" :key="idx">
                <div
                  v-if="bloque.esEncabezadoPrincipal"
                  class="border-b-2 border-slate-900 pb-2.5"
                >
                  <h4 class="text-sm font-black uppercase tracking-wide text-slate-900">
                    {{ bloque.titulo }}
                  </h4>
                </div>

                <div
                  v-else
                  class="bg-slate-50/60 border border-slate-200/80 rounded-xl p-4 space-y-2"
                >
                  <h5
                    :class="bloque.esSeccion ? 'text-red-700 font-black uppercase tracking-wide text-xs' : 'text-slate-900 font-bold text-xs'"
                    class="border-b border-slate-200/70 pb-1.5"
                  >
                    {{ bloque.titulo }}
                  </h5>

                  <div class="space-y-1.5 pt-0.5">
                    <p
                      v-for="(linea, lIdx) in bloque.lineas"
                      :key="lIdx"
                      class="text-xs leading-relaxed text-slate-700 whitespace-pre-line"
                    >
                      {{ linea }}
                    </p>
                  </div>
                </div>
              </template>
            </div>

            <!-- Pie del documento -->
            <div class="px-5 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500">
              <span>Sistema GECAP • Documento generado para constancia operativa</span>
              <span>{{ form.ciudadMunicipio || 'Guadalajara de Buga, Valle del Cauca' }}</span>
            </div>
          </div>
        </div>

      </div>

      <!-- PIE DEL MODAL -->
      <div class="bg-white px-4 sm:px-6 py-3.5 border-t border-slate-200 flex flex-wrap items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          @click="handleDescargarPdf"
          class="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 flex items-center gap-2 transition cursor-pointer"
        >
          <FileDown class="w-4 h-4 shrink-0" />
          <span>Descargar PDF</span>
        </button>

        <div class="flex items-center gap-2 ml-auto">
          <button
            type="button"
            @click="$emit('cerrar')"
            :disabled="guardando"
            class="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 transition cursor-pointer"
          >
            {{ soloLectura ? 'Cerrar' : 'Cancelar' }}
          </button>

          <button
            v-if="!soloLectura && pestanaActiva === 'formulario'"
            type="button"
            @click="verVistaPreviaDictamen"
            class="px-3.5 sm:px-4 py-2 rounded-xl text-xs font-bold bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 flex items-center gap-1.5 transition cursor-pointer"
          >
            <FileText class="w-4 h-4 text-slate-600" />
            <span>Ver Dictamen</span>
          </button>

          <button
            v-if="!soloLectura"
            type="button"
            @click="handleGuardar"
            :disabled="guardando"
            class="px-4 sm:px-5 py-2 rounded-xl text-xs font-black uppercase tracking-wider bg-amber-400 hover:bg-amber-500 disabled:opacity-50 text-slate-950 flex items-center gap-2 shadow-2xs transition cursor-pointer"
          >
            <Loader2 v-if="guardando" class="w-4 h-4 animate-spin" />
            <Save v-else class="w-4 h-4" />
            <span>{{ guardando ? 'Guardando...' : 'Guardar Dictamen' }}</span>
          </button>
        </div>
      </div>

    </div>
  </div>
</template>