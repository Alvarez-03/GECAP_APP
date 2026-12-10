<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { useRouter } from 'vue-router'
import {
  ShieldCheck,
  Siren,
  UserPlus,
  LogIn,
  MapPin,
  IdCard,
  AlertCircle,
  ArrowRight,
  Lock,
  Home,
  FileText,
  User,
  LogOut,
  CheckCircle2,
  Clock,
  Download,
  Share,
  X
} from 'lucide-vue-next'

const router = useRouter()
const mostrarAvisoEmergencia = ref(false)
const capturaActiva = ref('sos')

// Estado PWA
const deferredPrompt = ref(null)
const puedeInstalarNativo = ref(false)
const yaInstalada = ref(false)
const esIos = ref(false)
const mostrarGuiaInstalacion = ref(false)
const mensajeEstadoPwa = ref('')

// Puedes reemplazar `imagenSrc` con la ruta de tus capturas mejoradas en /public o assets (ej. '/caps/sos.png')
const capturasApp = [
  {
    id: 'sos',
    etiqueta: 'Botón SOS',
    titulo: 'Activación rápida de emergencia',
    descripcion: 'Botón principal de alerta inmediata con envío de coordenadas GPS y aviso a la Policía Nacional.',
    imagenSrc: ''
  },
  {
    id: 'gps',
    etiqueta: 'GPS y Cuadrante',
    titulo: 'Ubicación en tiempo real',
    descripcion: 'Lectura precisa de latitud y longitud para ubicar el incidente dentro de su cuadrante correspondiente.',
    imagenSrc: ''
  },
  {
    id: 'historial',
    etiqueta: 'Historial',
    titulo: 'Seguimiento de reportes y dictámenes',
    descripcion: 'Consulta tus incidentes enviados, su estado de atención y el detalle del reporte registrado.',
    imagenSrc: ''
  }
]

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
  e.preventDefault()
  deferredPrompt.value = e
  puedeInstalarNativo.value = true
  mensajeEstadoPwa.value = ''
}

const onAppInstalled = () => {
  yaInstalada.value = true
  puedeInstalarNativo.value = false
  deferredPrompt.value = null
  mostrarGuiaInstalacion.value = false
  mensajeEstadoPwa.value = ''
}

const manejarInstalacionPwa = async () => {
  if (yaInstalada.value) return

  if (deferredPrompt.value) {
    deferredPrompt.value.prompt()
    const { outcome } = await deferredPrompt.value.userChoice
    if (outcome === 'accepted') {
      puedeInstalarNativo.value = false
      mostrarGuiaInstalacion.value = false
    } else {
      mensajeEstadoPwa.value = 'Instalación cancelada. Puedes volver a intentarlo cuando quieras.'
    }
    deferredPrompt.value = null
    return
  }

  // Si aún no hay evento nativo (por ejemplo en dev, iOS o navegador sin prompt automático), muestra la guía
  mostrarGuiaInstalacion.value = !mostrarGuiaInstalacion.value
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

const irAlRegistro = () => {
  router.push('/registro')
}

const irAlLogin = () => {
  router.push('/login')
}

const irAlLoginPolicia = () => {
  router.push('/policia/login')
}

const manejarIntentoEmergencia = () => {
  mostrarAvisoEmergencia.value = true
}
</script>

<template>
  <!-- Contenedor con scroll propio estilizado con Tailwind CSS -->
  <div
    class="h-dvh w-full overflow-y-auto overflow-x-hidden bg-slate-100 text-slate-800 font-sans flex flex-col [scrollbar-width:thin] [scrollbar-color:#1e3a8a_#e2e8f0] [&::-webkit-scrollbar]:w-2.5 [&::-webkit-scrollbar]:track-slate-200 [&::-webkit-scrollbar]:thumb-rounded-full [&::-webkit-scrollbar]:bg-gecap-darkblue [&::-webkit-scrollbar]:border-2 [&::-webkit-scrollbar]:border-slate-200 hover:[&::-webkit-scrollbar]:bg-amber-500"
  >

    <!-- ================================================= -->
    <!-- HERO FULL-BLEED (MÓVIL Y ESCRITORIO)              -->
    <!-- ================================================= -->
    <section
      class="relative w-full bg-gecap-darkblue text-white overflow-hidden shrink-0"
      style="background-image: radial-gradient(circle at 20% 20%, rgba(59, 130, 246, 0.25), transparent 55%), radial-gradient(circle at 85% 75%, rgba(251, 191, 36, 0.14), transparent 50%);"
    >
      <!-- Barra superior -->
      <div class="max-w-6xl mx-auto px-4 sm:px-8 pt-4 sm:pt-6 flex items-center justify-between gap-2 relative z-10">
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-xs">
          <span class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
          <span class="text-[11px] font-bold tracking-wide text-blue-100">
            GECAP • Atención Ciudadana
          </span>
        </div>

        <button
          type="button"
          @click="irAlLoginPolicia"
          class="inline-flex items-center gap-1.5 text-[11px] sm:text-xs font-semibold text-blue-100 hover:text-amber-300 transition cursor-pointer"
        >
          <Lock class="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>Portal Operadores</span>
        </button>
      </div>

      <!-- Contenido principal del Hero -->
      <div class="max-w-6xl mx-auto px-4 sm:px-8 pt-6 pb-16 sm:py-8 lg:py-12 relative z-10">
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">

          <!-- Columna izquierda: Identidad y CTA -->
          <div class="lg:col-span-6 flex flex-col items-center lg:items-start text-center lg:text-left space-y-4">
            <div class="flex items-center gap-3.5">
              <div class="w-16 h-16 sm:w-48 sm:h-48 p-2 flex items-center justify-center shrink-0">
                <img
                  src="/LOGO_GECAP.png"
                  alt="Logo GECAP"
                  class="w-full h-full object-contain"
                />
              </div>
              <div class="text-left">
                <p class="text-base text-blue-100/90 font-medium leading-tight">
                  Gestión Estratégica de Cuadrantes y Atención Policial
                </p>
              </div>
            </div>

            <h1 class="text-3xl tracking-tight text-white leading-[1.08] max-w-xl">
              Tu seguridad conectada en tiempo real con tu cuadrante.
            </h1>

            <p class="text-sm sm:text-base text-blue-100/90 max-w-xl leading-relaxed">
              Envía alertas de emergencia con ubicación GPS, consulta el estado de tus reportes y mantén comunicación ágil con las autoridades.
            </p>

            <!-- Botón de instalación PWA -->
            <div class="w-full sm:w-auto pt-1 space-y-2 relative z-20">
              <div
                v-if="yaInstalada"
                class="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-bold"
              >
                <CheckCircle2 class="w-4 h-4 shrink-0" />
                <span>GECAP ya está instalada en tu dispositivo</span>
              </div>

              <button
                v-else
                type="button"
                @click="manejarInstalacionPwa"
                class="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/25 text-white text-xs sm:text-sm font-bold backdrop-blur-xs transition cursor-pointer"
              >
                <Share v-if="esIos && !puedeInstalarNativo" class="w-4 h-4 text-amber-300 shrink-0" />
                <Download v-else class="w-4 h-4 text-amber-300 shrink-0" />
                <span>{{ esIos && !puedeInstalarNativo ? 'Instalar GECAP en iPhone' : 'Instalar App GECAP' }}</span>
              </button>

              <p v-if="mensajeEstadoPwa" class="text-[11px] text-amber-200">
                {{ mensajeEstadoPwa }}
              </p>

              <!-- Guía cuando aún no hay evento nativo o en iOS -->
              <div
                v-if="mostrarGuiaInstalacion && !yaInstalada"
                class="w-full sm:w-96 p-3.5 rounded-2xl bg-slate-900/95 border border-white/15 text-left text-xs text-slate-200 shadow-2xl space-y-1.5"
              >
                <div class="flex items-center justify-between gap-2">
                  <span class="font-bold text-amber-300">Cómo instalar GECAP</span>
                  <button
                    type="button"
                    @click="mostrarGuiaInstalacion = false"
                    class="text-slate-400 hover:text-white cursor-pointer"
                    aria-label="Cerrar guía de instalación"
                  >
                    <X class="w-4 h-4" />
                  </button>
                </div>

                <p v-if="esIos" class="text-[11px] text-slate-300 leading-relaxed">
                  En Safari, toca el botón <strong class="text-white">Compartir</strong> y elige
                  <strong class="text-white">“Agregar a inicio”</strong>.
                </p>
                <p v-else class="text-[11px] text-slate-300 leading-relaxed">
                  Si el cuadro no se abre automáticamente, abre el menú del navegador (
                  <strong class="text-white">⋮</strong> o barra de direcciones) y selecciona
                  <strong class="text-white">“Instalar aplicación”</strong> o <strong class="text-white">“Agregar a pantalla principal”</strong>. Asegúrate de estar en HTTPS o en <code class="text-amber-200">npm run preview</code> con el Service Worker activo.
                </p>
              </div>
            </div>

            <!-- Botones principales -->
            <div class="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-3 pt-1">
              <button
                type="button"
                @click="irAlRegistro"
                class="bg-amber-400 hover:bg-amber-500 text-slate-950 font-black px-6 py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg transition active:scale-[0.99] cursor-pointer"
              >
                <UserPlus class="w-4 h-4 shrink-0" />
                <span>Registrarme</span>
                <ArrowRight class="w-4 h-4 shrink-0" />
              </button>

              <button
                type="button"
                @click="irAlLogin"
                class="bg-white/10 hover:bg-white/15 border border-white/25 text-white font-bold px-6 py-3.5 rounded-xl text-sm flex items-center justify-center gap-2 backdrop-blur-xs transition active:scale-[0.99] cursor-pointer"
              >
                <LogIn class="w-4 h-4 shrink-0" />
                <span>Iniciar sesión</span>
              </button>
            </div>

            <!-- Beneficios -->
            <div class="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full pt-3 text-left">
              <div class="flex items-center gap-2.5 bg-white/8 border border-white/10 rounded-xl px-3 py-2.5">
                <ShieldCheck class="w-4 h-4 text-emerald-400 shrink-0" />
                <span class="text-xs font-medium text-blue-50">Enlace con la Policía</span>
              </div>
              <div class="flex items-center gap-2.5 bg-white/8 border border-white/10 rounded-xl px-3 py-2.5">
                <MapPin class="w-4 h-4 text-amber-300 shrink-0" />
                <span class="text-xs font-medium text-blue-50">GPS en tiempo real</span>
              </div>
              <div class="flex items-center gap-2.5 bg-white/8 border border-white/10 rounded-xl px-3 py-2.5">
                <IdCard class="w-4 h-4 text-sky-300 shrink-0" />
                <span class="text-xs font-medium text-blue-50">Identidad verificada</span>
              </div>
            </div>
          </div>

          <!-- ================================================= -->
          <!-- COLUMNA DERECHA: CAPTURAS / VISTA PREVIA DE LA APP  -->
          <!-- ================================================= -->
          <div class="lg:col-span-6 w-full">
            <div class="bg-white text-slate-800 rounded-3xl p-4 sm:p-5 shadow-2xl border border-slate-200/90 space-y-3.5">

              <!-- Selector de capturas -->
              <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div>
                  <p class="text-xs font-black uppercase tracking-wider text-slate-900">
                    Así funciona GECAP
                  </p>
                </div>

                <div class="flex items-center gap-1 bg-slate-100 p-1 rounded-xl shrink-0">
                  <button
                    v-for="cap in capturasApp"
                    :key="cap.id"
                    type="button"
                    @click="capturaActiva = cap.id"
                    :class="[
                      'px-2.5 py-1 rounded-lg text-[11px] font-bold transition cursor-pointer',
                      capturaActiva === cap.id
                        ? 'bg-gecap-darkblue text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    ]"
                  >
                    {{ cap.etiqueta }}
                  </button>
                </div>
              </div>

              <!-- Marco tipo pantalla móvil con captura -->
              <div class="max-w-[330px] mx-auto w-full rounded-2xl border border-slate-200 bg-slate-50 shadow-inner overflow-hidden">

                <template v-if="capturasApp.find((c) => c.id === capturaActiva)?.imagenSrc">
                  <img
                    :src="capturasApp.find((c) => c.id === capturaActiva)?.imagenSrc"
                    :alt="capturasApp.find((c) => c.id === capturaActiva)?.titulo"
                    class="w-full h-auto object-cover block"
                  />
                </template>

                <!-- Captura 1: Botón de Emergencia SOS -->
                <div v-else-if="capturaActiva === 'sos'" class="flex flex-col bg-white">
                  <div class="bg-gecap-darkblue text-white px-3.5 py-2.5 flex items-center justify-between text-xs font-bold">
                    <span class="tracking-wide">GECAP</span>
                    <span class="inline-flex items-center gap-1 text-[11px] text-slate-200">
                      <LogOut class="w-3.5 h-3.5" />
                      Salir
                    </span>
                  </div>

                  <div class="px-4 pt-3.5 pb-4 flex flex-col items-center text-center">
                    <p class="w-full text-left text-sm font-black text-slate-900 mb-2.5">
                      Bienvenido, Ciudadano
                    </p>

                    <div class="w-full bg-white rounded-2xl border border-slate-100 shadow-sm p-4 flex flex-col items-center">
                      <div class="w-28 h-28 rounded-full bg-red-600 text-white shadow-[0_0_24px_rgba(220,38,38,0.35)] ring-4 ring-red-100 flex flex-col items-center justify-center gap-1">
                        <Siren class="w-8 h-8 text-white" />
                        <span class="text-[11px] font-black tracking-wider uppercase">Emergencia</span>
                      </div>

                      <p class="text-sm font-black text-slate-900 mt-3 leading-tight">
                        Presiona el botón para reportar
                      </p>
                      <p class="text-[11px] font-semibold text-red-600 mt-1 leading-snug">
                        Envía tu ubicación GPS en tiempo real y alerta a la Policía Nacional.
                      </p>
                    </div>

                    <div class="w-full mt-2.5 py-1.5 px-3 rounded-lg bg-slate-50 border border-slate-100 text-[11px] font-bold text-red-600 flex items-center justify-center gap-1">
                      <MapPin class="w-3.5 h-3.5 shrink-0" />
                      <span>GPS activo en tiempo real</span>
                    </div>
                  </div>

                  <div class="relative bg-gecap-darkblue text-slate-300 px-2 py-2 grid grid-cols-4 items-center text-[9px] font-bold uppercase">
                    <div class="flex flex-col items-center gap-0.5 text-amber-400">
                      <Home class="w-3.5 h-3.5" />
                      <span>Inicio</span>
                    </div>
                    <div class="flex flex-col items-center gap-0.5">
                      <MapPin class="w-3.5 h-3.5" />
                      <span>Mapa</span>
                    </div>
                    <div class="flex flex-col items-center gap-0.5">
                      <FileText class="w-3.5 h-3.5" />
                      <span>Historial</span>
                    </div>
                    <div class="flex flex-col items-center gap-0.5">
                      <User class="w-3.5 h-3.5" />
                      <span>Perfil</span>
                    </div>
                  </div>
                </div>

                <!-- Captura 2: GPS y Cuadrante -->
                <div v-else-if="capturaActiva === 'gps'" class="flex flex-col bg-white">
                  <div class="bg-gecap-darkblue text-white px-3.5 py-2.5 flex items-center justify-between text-xs font-bold">
                    <span>MAPA Y CUADRANTE</span>
                    <span class="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 font-bold">
                      GPS Activo
                    </span>
                  </div>

                  <div class="p-4 space-y-3">
                    <div class="h-36 rounded-xl bg-slate-100 border border-slate-200 relative overflow-hidden flex items-center justify-center">
                      <div class="absolute inset-0 opacity-30" style="background-image: radial-gradient(#64748b 1px, transparent 1px); background-size: 14px 14px;"></div>
                      <div class="relative z-10 flex flex-col items-center">
                        <span class="w-9 h-9 rounded-full bg-gecap-darkblue text-amber-300 flex items-center justify-center shadow-lg ring-4 ring-blue-500/20">
                          <MapPin class="w-5 h-5" />
                        </span>
                        <span class="mt-1.5 px-2.5 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-slate-800 shadow-xs">
                          Ubicación detectada
                        </span>
                      </div>
                    </div>

                    <div class="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-1.5 text-left">
                      <p class="text-[11px] font-black text-slate-900 uppercase tracking-wide">
                        Asignación automática por zona
                      </p>
                      <p class="text-[11px] text-slate-600 leading-snug">
                        Tus coordenadas ayudan a ubicar el incidente y facilitar el despacho del cuadrante correspondiente.
                      </p>
                    </div>
                  </div>
                </div>

                <!-- Captura 3: Historial y Dictamen -->
                <div v-else class="flex flex-col bg-white">
                  <div class="bg-gecap-darkblue text-white px-3.5 py-2.5 flex items-center justify-between text-xs font-bold">
                    <span>HISTORIAL DE REPORTES</span>
                    <span class="text-[10px] text-amber-300 font-bold">Seguimiento</span>
                  </div>

                  <div class="p-4 space-y-2.5 text-left">
                    <div class="p-3 rounded-xl border border-slate-200 bg-slate-50/70 space-y-1">
                      <div class="flex items-center justify-between">
                        <span class="text-[10px] font-black uppercase text-gecap-darkblue">Reporte Registrado</span>
                        <span class="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full">
                          <CheckCircle2 class="w-3 h-3" />
                          Atendido
                        </span>
                      </div>
                      <p class="text-xs font-bold text-slate-900">Incidente reportado con evidencia</p>
                      <p class="text-[11px] text-slate-500">Consulta el detalle y dictamen final desde tu historial.</p>
                    </div>

                    <div class="p-3 rounded-xl border border-slate-200 bg-white space-y-1">
                      <div class="flex items-center justify-between">
                        <span class="text-[10px] font-black uppercase text-slate-500">Estado en curso</span>
                        <span class="inline-flex items-center gap-1 text-[10px] font-bold text-amber-800 bg-amber-100 px-2 py-0.5 rounded-full">
                          <Clock class="w-3 h-3" />
                          En revisión
                        </span>
                      </div>
                      <p class="text-xs font-bold text-slate-800">Trazabilidad completa de tus alertas</p>
                    </div>
                  </div>
                </div>

              </div>

              <!-- Pie descriptivo de la captura activa -->
              <div class="text-center sm:text-left pt-0.5">
                <p class="text-xs font-bold text-slate-900">
                  {{ capturasApp.find((c) => c.id === capturaActiva)?.titulo }}
                </p>
                <p class="text-[11px] text-slate-500 leading-snug mt-0.5">
                  {{ capturasApp.find((c) => c.id === capturaActiva)?.descripcion }}
                </p>
              </div>

            </div>
          </div>

        </div>
      </div>
    </section>

    <!-- ================================================= -->
    <!-- SECCIÓN INFERIOR (SUPERPUESTA EN MÓVIL Y LIMPIA)   -->
    <!-- ================================================= -->
    <main class="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-8 -mt-8 sm:-mt-6 pb-8 relative z-20 flex flex-col justify-between space-y-5">

      <div class="bg-white rounded-3xl shadow-lg border border-slate-200/80 p-5 sm:p-7 space-y-5">

        <!-- Aviso obligatorio de identidad -->
        <div class="bg-amber-50 border-l-4 border-amber-500 p-4 rounded-r-2xl">
          <div class="flex items-start gap-3">
            <AlertCircle class="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div>
              <h3 class="text-xs sm:text-sm font-bold text-amber-900">
                Registro de identidad obligatorio
              </h3>
              <p class="text-xs text-amber-800 mt-0.5 leading-relaxed">
                Por seguridad de la comunidad y protocolos de la Policía Nacional, debes registrarte con tu <strong class="font-semibold">nombre completo y cédula</strong> para habilitar el envío de alertas.
              </p>
            </div>
          </div>
        </div>

        <!-- Acción rápida de emergencia -->
        <div class="space-y-2.5">
          <button
            type="button"
            @click="manejarIntentoEmergencia"
            class="w-full bg-red-50 hover:bg-red-100/80 border border-red-200 text-red-700 font-bold py-3.5 px-4 rounded-2xl text-xs sm:text-sm flex items-center justify-center gap-2 transition cursor-pointer"
          >
            <Siren class="w-4 h-4 text-red-600 animate-pulse shrink-0" />
            <span>¿Quieres enviar una alerta de emergencia?</span>
          </button>

          <div
            v-if="mostrarAvisoEmergencia"
            class="bg-slate-50 border border-slate-200 rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-slate-700"
          >
            <span>
              Para activar el envío de alertas necesitas <strong>iniciar sesión</strong> o <strong>registrarte</strong> primero.
            </span>
            <div class="flex items-center gap-2 shrink-0">
              <button
                type="button"
                @click="irAlLogin"
                class="px-3 py-1.5 rounded-lg bg-gecap-darkblue text-white font-bold text-xs hover:opacity-95 cursor-pointer"
              >
                Ingresar
              </button>
              <button
                type="button"
                @click="irAlRegistro"
                class="px-3 py-1.5 rounded-lg bg-amber-400 text-slate-950 font-black text-xs hover:bg-amber-500 cursor-pointer"
              >
                Registrarme
              </button>
            </div>
          </div>
        </div>

        <!-- Características en tarjetas -->
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div class="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/80 flex items-center gap-3.5">
            <div class="p-2.5 bg-blue-100/80 rounded-xl text-gecap-darkblue shrink-0">
              <IdCard class="w-5 h-5" />
            </div>
            <div>
              <h4 class="text-xs sm:text-sm font-bold text-slate-900">Reporte Identificado</h4>
              <p class="text-xs text-slate-500 leading-snug mt-0.5">
                Mayor confiabilidad y atención oportuna para la ciudad.
              </p>
            </div>
          </div>

          <div class="bg-slate-50/80 p-4 rounded-2xl border border-slate-200/80 flex items-center gap-3.5">
            <div class="p-2.5 bg-blue-100/80 rounded-xl text-gecap-darkblue shrink-0">
              <MapPin class="w-5 h-5" />
            </div>
            <div>
              <h4 class="text-xs sm:text-sm font-bold text-slate-900">GPS en Vivo</h4>
              <p class="text-xs text-slate-500 leading-snug mt-0.5">
                Ubicación exacta y asignación ágil por cuadrante.
              </p>
            </div>
          </div>
        </div>

      </div>

      <!-- Footer -->
      <footer class="pt-2 text-center text-xs text-slate-500 flex flex-col sm:flex-row items-center justify-between gap-2">
        <span>Policía Nacional & Alcaldía Municipal</span>
        <button
          type="button"
          @click="irAlLoginPolicia"
          class="font-semibold text-slate-600 hover:text-gecap-darkblue underline underline-offset-4 cursor-pointer transition"
        >
          ¿Eres operador autorizado por la Policía Nacional de Colombia?
        </button>
      </footer>

    </main>

  </div>
</template>