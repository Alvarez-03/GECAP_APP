<script setup>
import { ref, watch } from 'vue'
import { UserPlus, Pencil, Loader2, X } from 'lucide-vue-next'

const props = defineProps({
  modelValue: Boolean,
  operadorAEditar: Object,
  cuadrantesLista: Array,
  guardando: Boolean
})

const emit = defineEmits(['update:modelValue', 'guardar'])

// JSON con los rangos oficiales de la Policía Nacional de Colombia
const rangosPoliciales = {
  "Oficiales - Generales": ["General", "Mayor General", "Brigadier General"],
  "Oficiales - Superiores": ["Coronel", "Teniente Coronel", "Mayor"],
  "Oficiales - Subalternos": ["Capitán", "Teniente", "Subteniente"],
  "Nivel Ejecutivo": ["Comisario", "Subcomisario", "Intendente Jefe", "Intendente", "Subintendente", "Patrullero"],
  "Categoría Patrulleros de Policía": ["Patrullero de Policía"],
  "Suboficiales (En Extinción)": ["Sargento Mayor", "Sargento Primero", "Sargento Viceprimero", "Sargento Segundo", "Cabo Primero", "Cabo Segundo"],
  "Agentes (En Extinción)": ["Agente del Cuerpo Profesional", "Agente del Cuerpo Profesional Especial"],
  "Personal en Formación": ["Alférez", "Cadete", "Estudiante"],
  "Servicio Militar": ["Auxiliar de Policía"]
}

const form = ref({
  nombre_completo: '',
  placa_identificacion: '',
  rango: '',
  rol: 'OPERADOR',
  email: '',
  password: '',
  id_cuadrante: ''
})

// Sincronizar formulario cuando se abre para editar o registrar
watch(() => props.operadorAEditar, (nuevoVal) => {
  if (nuevoVal) {
    form.value = { ...nuevoVal, password: '' }
  } else {
    form.value = {
      nombre_completo: '',
      placa_identificacion: '',
      rango: '',
      rol: 'OPERADOR',
      email: '',
      password: '',
      id_cuadrante: ''
    }
  }
}, { immediate: true })

const cerrar = () => {
  emit('update:modelValue', false)
}

const enviar = () => {
  emit('guardar', form.value)
}
</script>

<template>
  <div v-if="modelValue" class="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
    <div class="bg-white w-full max-w-lg rounded-2xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
      
      <!-- Cabecera -->
      <div class="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
        <div class="flex items-center gap-3">
          <div class="w-9 h-9 rounded-xl bg-amber-50 border border-amber-200 text-amber-600 flex items-center justify-center shrink-0">
            <Pencil v-if="operadorAEditar" class="w-4 h-4" />
            <UserPlus v-else class="w-4 h-4" />
          </div>
          <div>
            <h3 class="text-sm font-black uppercase tracking-wider text-slate-900">
              {{ operadorAEditar ? 'Editar Operador' : 'Registrar Nuevo Operador' }}
            </h3>
            <p class="text-[11px] text-slate-500">
              {{ operadorAEditar ? 'Actualiza los datos y asignación del operador.' : 'Completa los campos para crear una cuenta operativa.' }}
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="cerrar"
          class="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/70 flex items-center justify-center transition-colors cursor-pointer"
          title="Cerrar modal"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <!-- Formulario con Scroll -->
      <div class="p-6 space-y-4 overflow-y-auto flex-1 bg-white">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          <div class="sm:col-span-2 space-y-1.5">
            <label class="text-xs font-bold text-slate-700">Nombre Completo *</label>
            <input
              v-model="form.nombre_completo"
              type="text"
              placeholder="Ej: Teniente Carlos Pérez"
              class="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gecap-darkblue/20 focus:border-gecap-darkblue transition-all"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-bold text-slate-700">Placa de Identificación *</label>
            <input
              v-model="form.placa_identificacion"
              type="text"
              placeholder="Ej: PL-92812"
              class="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gecap-darkblue/20 focus:border-gecap-darkblue transition-all"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-bold text-slate-700">Rango Policial</label>
            <select
              v-model="form.rango"
              class="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gecap-darkblue/20 focus:border-gecap-darkblue transition-all"
            >
              <option value="" disabled>Selecciona un rango...</option>
              <optgroup v-for="(rangos, categoria) in rangosPoliciales" :key="categoria" :label="categoria">
                <option v-for="rango in rangos" :key="rango" :value="rango">{{ rango }}</option>
              </optgroup>
            </select>
          </div>

          <div class="sm:col-span-2 space-y-1.5">
            <label class="text-xs font-bold text-slate-700">Correo Electrónico *</label>
            <input
              v-model="form.email"
              type="email"
              placeholder="Ej: operador.tulua@policia.gov.co"
              class="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gecap-darkblue/20 focus:border-gecap-darkblue transition-all"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-bold text-slate-700">
              Contraseña {{ operadorAEditar ? '(Opcional)' : '*' }}
            </label>
            <input
              v-model="form.password"
              type="password"
              :placeholder="operadorAEditar ? 'Dejar vacía para mantener' : 'Mínimo 6 caracteres'"
              class="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gecap-darkblue/20 focus:border-gecap-darkblue transition-all"
            />
          </div>

          <div class="space-y-1.5">
            <label class="text-xs font-bold text-slate-700">Rol en el Sistema</label>
            <select
              v-model="form.rol"
              class="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gecap-darkblue/20 focus:border-gecap-darkblue transition-all"
            >
              <option value="OPERADOR">OPERADOR</option>
              <option value="SUPERVISOR">SUPERVISOR</option>
              <option value="ADMIN">ADMIN</option>
            </select>
          </div>

          <div class="space-y-1.5 sm:col-span-2">
            <label class="text-xs font-bold text-slate-700">Asignar Cuadrante</label>
            <select
              v-model="form.id_cuadrante"
              class="w-full px-3.5 py-2.5 bg-slate-50/70 border border-slate-200 rounded-xl text-sm text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-gecap-darkblue/20 focus:border-gecap-darkblue transition-all"
            >
              <option value="" disabled>Selecciona un cuadrante...</option>
              <option v-for="c in cuadrantesLista" :key="c.id" :value="c.id">
                {{ c.nombre || c.codigo || `Cuadrante (${String(c.id).slice(0, 6)})` }}
              </option>
            </select>
            <p class="text-[11px] text-slate-400">
              La estación o base policial se asignará automáticamente según el cuadrante elegido.
            </p>
          </div>

        </div>
      </div>

      <!-- Pie del modal -->
      <div class="px-5 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-3 shrink-0">
        <button
          type="button"
          @click="cerrar"
          class="px-4 py-2 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-xl text-xs font-bold transition-colors cursor-pointer"
        >
          Cancelar
        </button>
        <button
          type="button"
          @click="enviar"
          :disabled="guardando"
          class="px-5 py-2 bg-amber-400 hover:bg-amber-500 text-slate-950 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition-all shadow-xs cursor-pointer disabled:opacity-50"
        >
          <Loader2 v-if="guardando" class="w-4 h-4 animate-spin" />
          {{ guardando ? 'Guardando...' : (operadorAEditar ? 'Actualizar Operador' : 'Guardar Operador') }}
        </button>
      </div>

    </div>
  </div>
</template>