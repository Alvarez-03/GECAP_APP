<script setup>
import { Mic, Square, Volume2, ChevronLeft, ChevronRight } from 'lucide-vue-next'

defineProps({
  descripcion: {
    type: String,
    required: true
  },
  grabandoVoz: {
    type: Boolean,
    required: true
  }
})

const emit = defineEmits([
  'update:descripcion',
  'toggle-voz',
  'reproducir-audio',
  'anterior',
  'siguiente'
])

const onInput = (e) => {
  emit('update:descripcion', e.target.value)
}
</script>

<template>
  <div class="space-y-4">
    <div class="text-center">
      <h2 class="text-base sm:text-lg font-black tracking-tight text-slate-900 uppercase">
        Descripción del reporte
      </h2>
      <p class="text-xs text-slate-500 font-medium mt-0.5">Escribe detalles o usa el dictado por voz</p>
    </div>

    <div class="pt-1">
        <button
            type="button"
            @click="emit('toggle-voz')"
            :class="[
                'flex items-center h-11 mb-2 px-4 rounded-xl text-xs font-bold transition-colors shadow-sm cursor-pointer w-full justify-between gap-2 overflow-hidden',
                grabandoVoz
                ? 'bg-emerald-600 hover:bg-emerald-700 text-white ring-2 ring-emerald-300'
                : 'bg-gecap-darkblue text-white hover:bg-gecap-darkblue/90'
            ]"
            >
            <span class="flex items-center gap-2 min-w-0">
                <Mic v-if="!grabandoVoz" class="w-4 h-4 text-white shrink-0" />
                <span class="truncate">
                {{ grabandoVoz ? 'Te escuchamos! cuentanos lo sucedido' : 'Dictar sucesos para el reporte.' }}
                </span>
            </span>

            <span
                v-if="grabandoVoz"
                class="flex items-center gap-1 bg-white/15 px-2.5 h-7 rounded-lg shrink-0"
            >
                <span class="flex items-center gap-1 h-4">
                <span class="audio-bar"></span>
                <span class="audio-bar audio-bar-2"></span>
                <span class="audio-bar audio-bar-3"></span>
                <span class="audio-bar audio-bar-4"></span>
                </span>
                <Square class="w-3.5 h-3.5 ml-1 fill-white text-white shrink-0" />
                <span class="text-[10px] font-black uppercase tracking-wider">Detener</span>
            </span>
            </button>

      <div class="space-y-2.5 mt-2">
        <div class="flex items-center justify-between mt-1">
          <span class="text-[12px] text-slate-400 font-medium">Escucha tu reporte antes de continuar:</span>
          <button
            type="button"
            @click="emit('reproducir-audio')"
            class="flex items-center gap-1 px-2.5 py-1 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-md text-[11px] font-bold transition-colors cursor-pointer"
          >
            <Volume2 class="w-4 h-4 text-gecap-darkblue" />
            Reproducir audio
          </button>
        </div>

        <div class="relative">
          <textarea
            :value="descripcion"
            @input="onInput"
            rows="4"
            placeholder='Ej: "Dos sujetos sospechosos en moto negra merodeando..."'
            :class="[
              'w-full p-3 text-sm text-slate-800 bg-slate-50 border rounded-xl focus:ring-2 focus:ring-red-600 focus:outline-none resize-none placeholder:text-slate-400 font-medium transition-colors',
              grabandoVoz ? 'border-emerald-400 ring-2 ring-emerald-200 bg-emerald-50/30' : 'border-slate-200'
            ]"
          ></textarea>
        </div>
      </div>
    </div>

    <div class="flex gap-2 pt-4">
      <button
        type="button"
        @click="emit('anterior')"
        class="w-1/3 bg-slate-200 hover:bg-slate-300 text-slate-700 font-black py-3 rounded-xl flex items-center justify-center gap-1 transition-all cursor-pointer uppercase text-xs"
      >
        <ChevronLeft class="w-4 h-4" />
        Atrás
      </button>
      <button
        type="button"
        @click="emit('siguiente')"
        class="w-2/3 bg-gecap-red hover:bg-gecap-red/80 text-white font-black py-3 rounded-xl shadow-lg flex items-center justify-center gap-1 transition-all cursor-pointer uppercase text-xs"
      >
        Siguiente
        <ChevronRight class="w-4 h-4" />
      </button>
    </div>
  </div>
</template>

<style scoped>
@keyframes pulseWave {
  0%, 100% {
    height: 5px;
    opacity: 0.6;
  }
  50% {
    height: 15px;
    opacity: 1;
  }
}

.audio-bar {
  display: inline-block;
  width: 3px;
  height: 6px;
  border-radius: 9999px;
  background-color: #ffffff;
  animation: pulseWave 0.9s infinite ease-in-out;
}

.audio-bar-2 {
  animation-delay: 0.15s;
}

.audio-bar-3 {
  animation-delay: 0.3s;
}

.audio-bar-4 {
  animation-delay: 0.45s;
}

.wave-pill {
  display: inline-block;
  width: 3px;
  height: 6px;
  border-radius: 9999px;
  background-color: #059669;
  animation: pulseWave 0.85s infinite ease-in-out;
}

.wave-pill-2 {
  animation-delay: 0.12s;
}

.wave-pill-3 {
  animation-delay: 0.24s;
}

.wave-pill-4 {
  animation-delay: 0.36s;
}

.wave-pill-5 {
  animation-delay: 0.48s;
}
</style>