<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { Download, Share, CheckCircle2 } from 'lucide-vue-next'

const deferredPrompt = ref(null)
const puedeInstalar = ref(false)
const yaInstalada = ref(false)
const esIos = ref(false)
const mostrarAyudaIos = ref(false)

const detectarModoStandalone = () => {
  const matchMediaStandalone = window.matchMedia('(display-mode: standalone)').matches
  const navigatorStandalone = window.navigator.standalone === true
  yaInstalada.value = matchMediaStandalone || navigatorStandalone
}

const detectarIos = () => {
  const ua = window.navigator.userAgent.toLowerCase()
  esIos.value = /iphone|ipad|ipod/.test(ua) && !window.MSStream
}

const onBeforeInstallPrompt = (e) => {
  // Evita que el mini-banner automático aparezca antes de tiempo
  e.preventDefault()
  deferredPrompt.value = e
  puedeInstalar.value = true
}

const onAppInstalled = () => {
  yaInstalada.value = true
  puedeInstalar.value = false
  deferredPrompt.value = null
  mostrarAyudaIos.value = false
}

const instalarApp = async () => {
  if (deferredPrompt.value) {
    deferredPrompt.value.prompt()
    const { outcome } = await deferredPrompt.value.userChoice
    if (outcome === 'accepted') {
      puedeInstalar.value = false
    }
    deferredPrompt.value = null
    return
  }

  if (esIos.value && !yaInstalada.value) {
    mostrarAyudaIos.value = !mostrarAyudaIos.value
  }
}

onMounted(() => {
  detectarModoStandalone()
  detectarIos()
  window.addEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  window.addEventListener('appinstalled', onAppInstalled)
})

onBeforeUnmount(() => {
  window.removeEventListener('beforeinstallprompt', onBeforeInstallPrompt)
  window.removeEventListener('appinstalled', onAppInstalled)
})
</script>

<template>
  <div v-if="!yaInstalada" class="relative inline-flex flex-col items-start">
    <button
      v-if="puedeInstalar || esIos"
      type="button"
      @click="instalarApp"
      class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white border border-blue-500/50 shadow transition cursor-pointer"
    >
      <Share v-if="esIos && !puedeInstalar" class="w-4 h-4" />
      <Download v-else class="w-4 h-4" />
      <span>{{ esIos && !puedeInstalar ? 'Instalar en iPhone' : 'Descargar App' }}</span>
    </button>

    <!-- Guía rápida para iOS Safari -->
    <div
      v-if="mostrarAyudaIos"
      class="mt-2 w-64 p-3 rounded-xl bg-slate-900 border border-slate-700 text-[11px] text-slate-300 shadow-xl z-30 space-y-1.5"
    >
      <p class="font-bold text-white">Instalar GECAP en iOS</p>
      <p class="leading-relaxed text-slate-400">
        Toca el botón <span class="text-white font-semibold">Compartir</span> en Safari y luego selecciona
        <span class="text-white font-semibold">“Agregar a inicio”</span>.
      </p>
    </div>
  </div>

  <div
    v-else
    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[11px] font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30"
  >
    <CheckCircle2 class="w-3.5 h-3.5" />
    <span>App instalada</span>
  </div>
</template>