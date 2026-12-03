<script setup>
import { Video, Send, Loader2, ChevronLeft } from 'lucide-vue-next'

defineProps({
  archivosFotos: {
    type: Array,
    required: true
  },
  previsualizacionesFotos: {
    type: Array,
    required: true
  },
  enviando: {
    type: Boolean,
    required: true
  },
  maxFotos: {
    type: Number,
    default: 4
  }
})

const fileInputRef = defineModel('fileInputRef')

const emit = defineEmits([
  'abrir-selector',
  'seleccionar-fotos',
  'eliminar-foto',
  'anterior',
  'enviar'
])
</script>

<template>
  <div class="space-y-4">
    <div class="text-center">
      <h2 class="text-base sm:text-lg font-black tracking-tight text-slate-900 uppercase">
        AGREGAR EVIDENCIAS (FOTOS)
      </h2>
      <p class="text-xs text-slate-500 font-medium mt-0.5">
        Puedes adjuntar hasta {{ maxFotos }} fotografías opcionales
      </p>
    </div>

    <div class="space-y-3">
      <input
        ref="fileInputRef"
        type="file"
        accept="image/*"
        multiple
        class="hidden"
        @change="emit('seleccionar-fotos', $event)"
      />

      <div
        @click="emit('abrir-selector')"
        class="flex items-center justify-between w-full p-3 bg-gecap-darkblue rounded-2xl shadow-sm border border-slate-100 hover:border-slate-300 transition-all cursor-pointer select-none"
      >
        <div class="flex items-center gap-3.5">
          <div class="w-10 h-10 rounded-xl flex items-center justify-center text-white shadow-inner flex-shrink-0">
            <Video class="w-6 h-6" />
          </div>
          <div class="flex flex-col">
            <span class="text-sm font-black tracking-wide text-white uppercase">
              Tomar o Elegir Fotos {{ archivosFotos.length > 0 ? `(${archivosFotos.length}/${maxFotos})` : '' }}
            </span>
            <span class="text-[10px] font-medium text-white/80 leading-tight mt-0.5">
              Adjunta pruebas para las autoridades.
            </span>
          </div>
        </div>
      </div>

      <div v-if="previsualizacionesFotos.length > 0" class="grid grid-cols-4 gap-2 pt-1">
        <div
          v-for="(img, idx) in previsualizacionesFotos"
          :key="idx"
          class="relative aspect-square rounded-xl overflow-hidden border-2 border-slate-300 shadow-sm"
        >
          <img :src="img" class="w-full h-full object-cover" />
          <button
            type="button"
            @click.stop="emit('eliminar-foto', idx)"
            class="absolute top-1 right-1 bg-slate-900/80 text-white rounded-full w-5 h-5 flex items-center justify-center text-xs font-bold hover:bg-red-600 transition-colors cursor-pointer"
          >
            ✕
          </button>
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
        @click="emit('enviar')"
        :disabled="enviando"
        class="w-2/3 bg-gecap-red hover:bg-gecap-red/80 text-white font-black py-3 rounded-xl shadow-lg flex items-center justify-center gap-1 transition-all cursor-pointer uppercase text-xs"
      >
        <Loader2 v-if="enviando" class="w-4 h-4 animate-spin text-white" />
        <Send v-else class="w-4 h-4 text-white" />
        {{ enviando ? 'Enviando...' : 'Enviar Reporte' }}
      </button>
    </div>
  </div>
</template>