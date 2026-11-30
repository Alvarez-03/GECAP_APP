<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import { iniciarSesionOperador } from '../services/authService'
import {
  ChevronLeft,
  ShieldCheck,
  Lock,
  Mail,
  Eye,
  EyeOff,
  AlertCircle,
  ArrowRight,
  Loader2
} from 'lucide-vue-next'

const router = useRouter()
const email = ref('')
const password = ref('')
const showPassword = ref(false)
const cargando = ref(false)
const mensajeError = ref('')

const handleLogin = async () => {
  mensajeError.value = ''

  if (!email.value.trim() || !password.value) {
    mensajeError.value = 'Por favor ingresa tu correo institucional y contraseña.'
    return
  }

  cargando.value = true

  try {
    const resultado = await iniciarSesionOperador(email.value.trim(), password.value)
    if (resultado.success) {
      localStorage.setItem('operador_gecap', JSON.stringify(resultado.perfil))
      router.push('/policia/MenuPrincipal')
    }
  } catch (error) {
    mensajeError.value = error.message || 'Credenciales inválidas o cuenta no autorizada.'
  } finally {
    cargando.value = false
  }
}

const volver = () => {
  router.push('/')
}
</script>

<template>
  <div class="min-h-dvh lg:min-h-screen bg-gecap-darkblue/90 flex flex-col lg:items-center lg:justify-center lg:p-8 font-sans">

    <!-- ================================================= -->
    <!-- DISEÑO MÓVIL (< lg)                               -->
    <!-- ================================================= -->
    <div class="lg:hidden min-h-dvh flex flex-col bg-white">
      <!-- Cabecera superior oscura -->
      <div
        class="relative bg-gecap-darkblue text-white px-5 pt-5 pb-14 flex flex-col items-center text-center overflow-hidden"
        style="background-image: radial-gradient(circle at 50% 35%, rgba(30, 58, 138, 0.45), transparent 70%);"
      >
        <div class="w-full flex items-center justify-between mb-3 z-10">
          <button
            type="button"
            @click="volver"
            class="text-slate-200 hover:text-white transition cursor-pointer flex items-center gap-1 text-xs font-semibold"
          >
            <ChevronLeft class="w-4 h-4" />
            <span>Volver</span>
          </button>

          <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            <ShieldCheck class="w-3 h-3" />
            <span>Centro de Mando</span>
          </span>
        </div>

        <div class="w-20 h-20 rounded-full bg-slate-900/90 ring-2 ring-amber-400/60 shadow-lg flex items-center justify-center overflow-hidden mb-3">
          <img
            src="/LOGO_GECAP.png"
            alt="Escudo GECAP"
            class="w-full h-full object-contain p-1.5"
          />
        </div>

        <h1 class="text-xl font-black tracking-wide text-white uppercase">GECAP Tuluá</h1>
        <p class="text-[11px] text-slate-300 font-medium leading-snug max-w-[250px] mt-0.5">
          Gestión Estratégica de Cuadrantes y Atención Policial
        </p>
      </div>

      <!-- Tarjeta blanca redondeada superpuesta -->
      <div class="flex-1 -mt-6 bg-white rounded-t-3xl px-6 pt-7 pb-5 flex flex-col justify-between shadow-[0_-8px_24px_rgba(15,23,42,0.12)]">
        <div class="space-y-4">
          <div class="space-y-1">
            <h2 class="text-xl font-black text-slate-900 leading-tight">
              Acceso Operativo Policial
            </h2>
            <p class="text-xs text-slate-500 font-medium">
              Ingresa con tus credenciales institucionales autorizadas.
            </p>
          </div>

          <!-- Alerta de Error -->
          <div
            v-if="mensajeError"
            class="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs flex items-start gap-2"
          >
            <AlertCircle class="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
            <span>{{ mensajeError }}</span>
          </div>

          <form @submit.prevent="handleLogin" class="space-y-4">
            <!-- Correo Institucional -->
            <div>
              <label class="block text-xs font-bold text-slate-800 mb-1.5">
                Correo institucional
              </label>
              <div class="relative flex items-center">
                <Mail class="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  v-model="email"
                  type="email"
                  required
                  placeholder="operador@policia.gov.co"
                  class="w-full bg-white border border-slate-200 focus:border-slate-900 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-800 font-medium placeholder-slate-400 focus:outline-none transition-colors"
                />
              </div>
            </div>

            <!-- Contraseña -->
            <div>
              <label class="block text-xs font-bold text-slate-800 mb-1.5">
                Contraseña
              </label>
              <div class="relative flex items-center">
                <Lock class="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  required
                  placeholder="Tu contraseña"
                  class="w-full bg-white border border-slate-200 focus:border-slate-900 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-800 font-medium placeholder-slate-400 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  @click="showPassword = !showPassword"
                  class="absolute right-3 text-slate-400 hover:text-slate-700 cursor-pointer p-1 transition-colors"
                >
                  <component :is="showPassword ? EyeOff : Eye" class="w-4 h-4" />
                </button>
              </div>
            </div>

            <!-- Botón Ingresar -->
            <div class="pt-1">
              <button
                type="submit"
                :disabled="cargando"
                class="w-full bg-amber-400 hover:bg-amber-500 text-slate-950 font-black py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] cursor-pointer disabled:opacity-50"
              >
                <Loader2 v-if="cargando" class="w-4 h-4 animate-spin" />
                <span>{{ cargando ? 'Autenticando...' : 'Ingresar al Sistema' }}</span>
                <ArrowRight v-if="!cargando" class="w-4 h-4" />
              </button>
            </div>
          </form>

          <div class="pt-3 border-t border-slate-100 text-center text-[11px] text-slate-400 font-medium">
            Uso exclusivo para personal autorizado de despacho y cuadrantes.
          </div>
        </div>

        <p class="text-[10px] text-slate-400 text-center font-medium pt-6">
          Policía Nacional & Alcaldía Municipal de Tuluá
        </p>
      </div>
    </div>

    <!-- ================================================= -->
    <!-- DISEÑO ESCRITORIO (>= lg)                          -->
    <!-- ================================================= -->
    <div class="hidden lg:grid lg:grid-cols-12 w-full max-w-4xl bg-white rounded-3xl shadow-2xl overflow-hidden min-h-[540px]">

      <!-- Columna Izquierda: Marca e Insignia GECAP -->
      <div
        class="lg:col-span-5 bg-gecap-darkblue text-white p-8 flex flex-col justify-between relative"
        style="background-image: radial-gradient(circle at 50% 42%, rgba(30, 58, 138, 0.45), transparent 70%);"
      >
        <div class="flex items-center justify-between">
          <button
            type="button"
            @click="volver"
            class="text-slate-200 hover:text-white transition cursor-pointer inline-flex items-center gap-1 text-xs font-semibold"
          >
            <ChevronLeft class="w-4 h-4" />
            <span>Volver</span>
          </button>

          <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/10 border border-white/15 text-[10px] font-bold uppercase tracking-wider text-amber-300">
            <ShieldCheck class="w-3.5 h-3.5" />
            <span>Operadores</span>
          </span>
        </div>

        <div class="flex flex-col items-center text-center my-auto py-4 gap-2">
          <h1 class="text-2xl font-black tracking-wide text-amber-500 uppercase">GECAP Tuluá</h1>
          <h2 class="text-2xl font-black tracking-wide text-white uppercase">
              Acceso Operativo Policial
          </h2>
          <p class="text-xs text-slate-300 font-medium max-w-[235px] leading-relaxed mt-1">
            Gestión Estratégica de Cuadrantes y Atención Policial para la Ciudad de Tuluá.
          </p>
        </div>

        <div class="text-center text-[11px] text-slate-300/80 font-medium">
          Policía Nacional & Alcaldía Municipal
        </div>
      </div>

      <!-- Columna Derecha: Formulario -->
      <div class="lg:col-span-7 p-10 flex flex-col justify-center">
        <div class="w-full max-w-md mx-auto space-y-5">
          <div class="space-y-1">
            <p class="text-xs text-slate-500 font-medium">
              Ingresa con tu correo institucional y contraseña para gestionar alertas.
            </p>
          </div>

          <!-- Alerta de Error -->
          <div
            v-if="mensajeError"
            class="bg-red-50 border border-red-200 text-red-700 p-3 rounded-xl text-xs flex items-start gap-2"
          >
            <AlertCircle class="w-4 h-4 shrink-0 text-red-600 mt-0.5" />
            <span>{{ mensajeError }}</span>
          </div>

          <form @submit.prevent="handleLogin" class="space-y-4">
            <!-- Correo Institucional -->
            <div>
              <label class="block text-xs font-bold text-slate-800 mb-1.5">
                Correo institucional
              </label>
              <div class="relative flex items-center">
                <Mail class="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  v-model="email"
                  type="email"
                  required
                  placeholder="operador@policia.gov.co"
                  class="w-full bg-white border border-slate-200 focus:border-slate-900 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-800 font-medium placeholder-slate-400 focus:outline-none transition-colors"
                />
              </div>
            </div>

            <!-- Contraseña -->
            <div>
              <label class="block text-xs font-bold text-slate-800 mb-1.5">
                Contraseña
              </label>
              <div class="relative flex items-center">
                <Lock class="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
                <input
                  v-model="password"
                  :type="showPassword ? 'text' : 'password'"
                  required
                  placeholder="Tu contraseña"
                  class="w-full bg-white border border-slate-200 focus:border-slate-900 rounded-xl pl-10 pr-10 py-2.5 text-sm text-slate-800 font-medium placeholder-slate-400 focus:outline-none transition-colors"
                />
                <button
                  type="button"
                  @click="showPassword = !showPassword"
                  class="absolute right-3 text-slate-400 hover:text-slate-700 cursor-pointer p-1 transition-colors"
                >
                  <component :is="showPassword ? EyeOff : Eye" class="w-4 h-4" />
                </button>
              </div>
            </div>

            <!-- Botón Ingresar -->
            <div class="pt-1">
              <button
                type="submit"
                :disabled="cargando"
                class="w-full bg-amber-400 hover:bg-amber-500 text-slate-950 font-black py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] cursor-pointer disabled:opacity-50"
              >
                <Loader2 v-if="cargando" class="w-4 h-4 animate-spin" />
                <span>{{ cargando ? 'Autenticando...' : 'Ingresar al Sistema' }}</span>
                <ArrowRight v-if="!cargando" class="w-4 h-4" />
              </button>
            </div>
          </form>

          <div class="pt-4 border-t border-slate-100 text-center text-xs text-slate-400 font-medium">
            Acceso monitoreado • Uso exclusivo para personal autorizado.
          </div>
        </div>
      </div>

    </div>

  </div>
</template>