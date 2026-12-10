<script setup>
import { X, User, Clock, MapPin } from 'lucide-vue-next'
import {
  obtenerTipoAlerta,
  obtenerEstadoAlerta,
  formatearFechaAlerta
} from '../../composables/useMapaCalorAlertas'

defineProps({
  grupo: {
    type: Object,
    default: null
  }
})

defineEmits(['cerrar'])
</script>

<template>
  <Transition name="slide-left">
    <section
      v-if="grupo"
      class="w-80 sm:w-96 h-full bg-slate-900/95 backdrop-blur-md border-r border-slate-700/90 shadow-2xl z-20 flex flex-col shrink-0"
    >
      <div class="px-4 py-3 bg-slate-800/95 border-b border-slate-700 flex items-center justify-between gap-2">
        <div class="flex items-center gap-2.5 min-w-0">
          <span
            class="w-7 h-7 rounded-full bg-slate-950 text-white text-xs font-black flex items-center justify-center border-2 shrink-0"
            :style="{ borderColor: grupo.colorHex }"
          >
            {{ grupo.cantidad }}
          </span>
          <div class="min-w-0">
            <p class="text-xs font-black uppercase tracking-wide text-white truncate">
              {{ grupo.cantidad }} {{ grupo.cantidad === 1 ? 'Reporte en zona' : 'Reportes en zona' }}
            </p>
            <p class="text-[10px] font-mono text-slate-400 truncate">
              {{ grupo.lat.toFixed(4) }}, {{ grupo.lng.toFixed(4) }}
            </p>
          </div>
        </div>

        <button
          type="button"
          @click="$emit('cerrar')"
          class="p-1.5 rounded-lg bg-slate-900/80 hover:bg-slate-700 text-slate-400 hover:text-white border border-slate-700 transition cursor-pointer"
          title="Cerrar panel de zona"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <div class="flex-1 overflow-y-auto p-3.5 space-y-3 scroll-suave">
        <article
          v-for="(rep, idx) in grupo.items"
          :key="rep.id || rep.codigo_seguimiento || idx"
          class="rounded-2xl bg-slate-800/90 border border-slate-700/90 p-3.5 space-y-2.5 shadow-sm hover:border-slate-500 transition"
        >
          <div class="flex items-center justify-between gap-2">
            <span class="text-[10px] font-black tracking-widest px-2 py-0.5 rounded-md bg-slate-950 text-red-400 border border-slate-700 uppercase">
              #{{ rep.codigo_seguimiento || 'S/N' }}
            </span>
            <span class="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30">
              {{ obtenerEstadoAlerta(rep) }}
            </span>
          </div>

          <div class="space-y-1">
            <h3 class="text-xs font-black text-white uppercase tracking-tight">
              {{ obtenerTipoAlerta(rep) }}
            </h3>
            <p
              v-if="rep.descripcion"
              class="text-xs text-slate-300 leading-relaxed break-words"
            >
              {{ rep.descripcion }}
            </p>
            <p
              v-else
              class="text-[11px] italic text-slate-500"
            >
              Sin descripción registrada en este reporte.
            </p>
          </div>

          <div class="space-y-1.5 text-[11px] text-slate-300 bg-slate-900/80 p-2.5 rounded-xl border border-slate-700/70">
            <div class="flex items-center gap-2">
              <User class="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span class="font-semibold truncate">{{ rep.nombre_ciudadano || 'Ciudadano anónimo' }}</span>
            </div>
            <div class="flex items-center gap-2">
              <Clock class="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span class="text-slate-400">{{ formatearFechaAlerta(rep.created_at) }}</span>
            </div>
            <div class="flex items-center gap-2">
              <MapPin class="w-3.5 h-3.5 text-red-400 shrink-0" />
              <span class="font-mono text-[10px] text-slate-400 truncate">
                {{ rep._lat }}, {{ rep._lng }}
              </span>
            </div>
          </div>
        </article>
      </div>
    </section>
  </Transition>
</template>