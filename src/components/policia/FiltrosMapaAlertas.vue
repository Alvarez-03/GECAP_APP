<script setup>
import { Calendar, Filter } from 'lucide-vue-next'

defineProps({
  rangoDias: {
    type: [Number, String],
    required: true
  },
  filtroTipo: {
    type: String,
    required: true
  },
  filtroEstado: {
    type: String,
    required: true
  },
  tiposDisponibles: {
    type: Array,
    default: () => []
  },
  totalAlertas: {
    type: Number,
    default: 0
  },
  errorCarga: {
    type: String,
    default: ''
  }
})

defineEmits(['update:rangoDias', 'update:filtroTipo', 'update:filtroEstado'])

const opcionesPeriodo = [
  { valor: 7, etiqueta: 'Últimos 7 días' },
  { valor: 30, etiqueta: 'Último mes' },
  { valor: 90, etiqueta: 'Últimos 3 meses' },
  { valor: 'TODO', etiqueta: 'Todo el historial' }
]
</script>

<template>
  <aside
    class="w-full lg:w-80 bg-slate-800/95 border-b lg:border-b-0 lg:border-r border-slate-700 p-4 overflow-y-auto scroll-suave space-y-4 shrink-0 flex flex-col justify-between z-20"
  >
    <div class="space-y-4">
      <!-- Rango de tiempo -->
      <div class="space-y-2">
        <label class="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-300">
          <Calendar class="w-3.5 h-3.5 text-amber-400" />
          <span>Período de consulta</span>
        </label>
        <div class="grid grid-cols-2 gap-1.5">
          <button
            v-for="op in opcionesPeriodo"
            :key="op.valor"
            type="button"
            @click="$emit('update:rangoDias', op.valor)"
            class="py-1.5 px-2.5 rounded-lg text-xs font-bold border transition cursor-pointer"
            :class="
              rangoDias === op.valor
                ? 'bg-amber-400 text-slate-950 border-amber-300'
                : 'bg-slate-900/70 text-slate-400 border-slate-700 hover:text-white'
            "
          >
            {{ op.etiqueta }}
          </button>
        </div>
      </div>

      <!-- Filtros por tipo y estado -->
      <div class="space-y-3 pt-2 border-t border-slate-700/70">
        <div class="space-y-1.5">
          <label class="flex items-center gap-1.5 text-[11px] font-black uppercase tracking-wider text-slate-300">
            <Filter class="w-3.5 h-3.5 text-blue-400" />
            <span>Tipo de alerta</span>
          </label>
          <select
            :value="filtroTipo"
            @change="$emit('update:filtroTipo', $event.target.value)"
            class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
          >
            <option value="TODOS">Todos los tipos ({{ totalAlertas }})</option>
            <option v-for="tipo in tiposDisponibles" :key="tipo" :value="tipo">
              {{ tipo }}
            </option>
          </select>
        </div>

        <div class="space-y-1.5">
          <label class="text-[11px] font-black uppercase tracking-wider text-slate-300 block">
            Estado de atención
          </label>
          <select
            :value="filtroEstado"
            @change="$emit('update:filtroEstado', $event.target.value)"
            class="w-full px-3 py-2 rounded-xl bg-slate-900 border border-slate-700 text-xs text-slate-100 focus:outline-none focus:border-blue-500"
          >
            <option value="TODOS">Todos los estados</option>
            <option value="PENDIENTE">Pendiente</option>
            <option value="5.14">5.14 Desplazándose</option>
            <option value="5.03">5.03 En Sitio</option>
            <option value="5.50">5.50 Finalizado</option>
          </select>
        </div>
      </div>

      <div
        v-if="errorCarga"
        class="p-3 rounded-xl bg-red-500/15 border border-red-500/30 text-xs text-red-300"
      >
        {{ errorCarga }}
      </div>
    </div>

    <p class="text-[11px] text-slate-400 leading-relaxed pt-3 border-t border-slate-700/60">
      Haz clic en un número del mapa para ver los reportes de esa zona con su descripción y datos.
    </p>
  </aside>
</template>