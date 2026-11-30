<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import { useRouter } from 'vue-router'
import { toast } from 'vue3-toastify'
import {IdCard,Phone,ShieldCheck,Pencil,KeyRound,User,X,Loader2} from 'lucide-vue-next'
import NavbarCiudadano from '../components/ciudadano/NavbarCiudadano.vue'
import HeaderCiudadano from '../components/ciudadano/HeaderCiudadano.vue'
import { useAuthStore } from '../stores/authStore'
import { supabase } from '../services/supabase'

const router = useRouter()
const authStore = useAuthStore()

// Propiedad computada reactiva desde Pinia
const usuario = computed(() => authStore.usuario || authStore.user)
const loading = computed(() => authStore.loading)

// Estado del bottom sheet de edición
const mostrarSheetEditar = ref(false)
const guardandoPerfil = ref(false)

const formEditar = reactive({
  nombre_completo: '',
  telefono: ''
})

const inicialUsuario = computed(() => {
  const nombre = usuario.value?.nombre_completo?.trim()
  return nombre ? nombre.charAt(0).toUpperCase() : 'C'
})

const documentoFormateado = computed(() => {
  const tipo = usuario.value?.tipo_documento || ''
  const num = usuario.value?.numero_documento || ''
  return `${tipo} ${num}`.trim() || 'No registrado'
})

onMounted(async () => {
  try {
    if (!usuario.value) {
      const usuarioGuardado = localStorage.getItem('usuario_gecap')
      if (!usuarioGuardado) {
        router.push('/login')
      }
    }
  } catch (error) {
    console.error('Error al cargar el perfil desde Pinia:', error)
    toast.error('No se pudo cargar la información del perfil.', { position: 'top-center' })
    router.push('/login')
  }
})

const abrirEditarPerfil = () => {
  formEditar.nombre_completo = usuario.value?.nombre_completo || ''
  formEditar.telefono = usuario.value?.telefono || ''
  mostrarSheetEditar.value = true
}

const cerrarEditarPerfil = () => {
  if (guardandoPerfil.value) return
  mostrarSheetEditar.value = false
}

const guardarCambiosPerfil = async () => {
  const nombreLimpio = formEditar.nombre_completo.trim()
  const telefonoLimpio = formEditar.telefono.trim()

  if (!nombreLimpio) {
    toast.warning('El nombre completo no puede estar vacío.', { position: 'top-center' })
    return
  }

  try {
    guardandoPerfil.value = true

    const userId = usuario.value?.id
    const userEmail = usuario.value?.email

    // Actualiza en la tabla de usuarios/ciudadanos de Supabase
    let query = supabase
      .from('ciudadanos')
      .update({
        nombre_completo: nombreLimpio,
        telefono: telefonoLimpio
      })

    if (userId) {
      query = query.eq('id', userId)
    } else if (userEmail) {
      query = query.eq('email', userEmail)
    }

    const { error } = await query
    if (error) throw error

    // Sincronizar estado local en Pinia y localStorage
    const actualizado = {
      ...usuario.value,
      nombre_completo: nombreLimpio,
      telefono: telefonoLimpio
    }

    if (authStore.usuario) authStore.usuario = actualizado
    if (authStore.user) authStore.user = actualizado
    localStorage.setItem('usuario_gecap', JSON.stringify(actualizado))

    toast.success('Perfil actualizado correctamente.', { position: 'top-center' })
    mostrarSheetEditar.value = false
  } catch (err) {
    console.error('Error al actualizar perfil:', err)
    toast.error(err?.message || 'No se pudieron guardar los cambios.', { position: 'top-center' })
  } finally {
    guardandoPerfil.value = false
  }
}

const irCambiarPassword = () => {
  router.push('/olvidar-password')
}
</script>

<template>
  <!-- Contenedor Principal Bloqueado a la Altura del Viewport -->
  <div class="w-full max-w-md mx-auto h-dvh flex flex-col bg-slate-100 font-sans overflow-hidden select-none relative">

    <!-- Encabezado -->
    <HeaderCiudadano class="shrink-0" />

    <!-- Contenido Principal -->
    <main class="flex-1 flex flex-col overflow-y-auto relative">

      <div v-if="loading" class="flex-1 flex items-center justify-center text-slate-500 text-xs font-semibold">
        Cargando perfil...
      </div>

      <template v-else>
        <!-- Franja Superior Azul Marino -->
        <div
          class="bg-gecap-darkblue h-24 w-full shrink-0"
          style="background-image: radial-gradient(circle at 50% 40%, rgba(30, 58, 138, 0.45), transparent 70%);"
        ></div>

        <!-- Tarjeta Flotante de Identificación del Usuario -->
        <div class="px-5 -mt-14 pb-6 flex-1 flex flex-col justify-center">
          <div class="bg-white rounded-3xl px-5 pt-0 pb-6 shadow-lg border border-slate-200/70 relative">

            <!-- Avatar Circular Superpuesto -->
            <div class="flex justify-center -mt-11 mb-3">
              <div class="w-22 h-22 rounded-full bg-gecap-darkblue border-[3.5px] border-amber-400 shadow-md flex items-center justify-center text-white text-3xl font-black uppercase">
                {{ inicialUsuario }}
              </div>
            </div>

            <!-- Nombre y Correo -->
            <div class="text-center space-y-1 mb-5">
              <h2 class="text-base font-black text-slate-900 uppercase tracking-tight leading-snug px-2">
                {{ usuario?.nombre_completo || 'Ciudadano' }}
              </h2>
              <p class="text-xs text-slate-500 font-medium truncate px-2">
                {{ usuario?.email || 'correo@ejemplo.com' }}
              </p>
            </div>

            <!-- Sección Información Personal -->
            <div class="space-y-2 mb-6">
              <h3 class="text-[10px] font-black text-slate-400 uppercase tracking-widest px-1">
                Información Personal
              </h3>

              <div class="divide-y divide-slate-100">
                <!-- Fila: No. Documento -->
                <div class="py-3 flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5">
                    <div class="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                      <IdCard class="w-4 h-4" />
                    </div>
                    <span class="text-xs font-semibold text-slate-500">No. Documento</span>
                  </div>
                  <span class="text-xs font-black text-slate-900 tracking-tight">
                    {{ documentoFormateado }}
                  </span>
                </div>

                <!-- Fila: Teléfono -->
                <div class="py-3 flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5">
                    <div class="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                      <Phone class="w-4 h-4" />
                    </div>
                    <span class="text-xs font-semibold text-slate-500">Teléfono</span>
                  </div>
                  <span class="text-xs font-black text-slate-900 tracking-tight">
                    {{ usuario?.telefono || 'No registrado' }}
                  </span>
                </div>

                <!-- Fila: Estado -->
                <div class="py-3 flex items-center justify-between gap-2">
                  <div class="flex items-center gap-2.5">
                    <div class="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center shrink-0">
                      <ShieldCheck class="w-4 h-4" />
                    </div>
                    <span class="text-xs font-semibold text-slate-500">Estado</span>
                  </div>
                  <span class="text-[11px] font-bold text-emerald-700 bg-emerald-100/80 px-2.5 py-0.5 rounded-full">
                    Activo
                  </span>
                </div>
              </div>
            </div>

            <!-- Botones de Acción -->
            <div class="space-y-2.5">
              <button
                type="button"
                @click="abrirEditarPerfil"
                class="w-full bg-gecap-darkblue hover:bg-slate-800 text-white font-bold py-3 px-4 rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] cursor-pointer"
              >
                <Pencil class="w-3.5 h-3.5" />
                <span>Editar perfil</span>
              </button>

              <button
                type="button"
                @click="irCambiarPassword"
                class="w-full bg-white hover:bg-slate-50 text-slate-800 font-bold py-3 px-4 rounded-xl text-xs border border-slate-200 flex items-center justify-center gap-2 transition-all active:scale-[0.99] cursor-pointer"
              >
                <KeyRound class="w-3.5 h-3.5 text-slate-500" />
                <span>Cambiar contraseña</span>
              </button>
            </div>

          </div>
        </div>
      </template>

    </main>

    <!-- Barra de Navegación Inferior -->
    <NavbarCiudadano class="shrink-0" />

    <!-- ================================================= -->
    <!-- BOTTOM SHEET: EDITAR PERFIL                       -->
    <!-- ================================================= -->
    <div
      v-if="mostrarSheetEditar"
      @click.self="cerrarEditarPerfil"
      class="fixed inset-0 z-50 bg-slate-950/60 backdrop-blur-[2px] flex items-end justify-center"
    >
      <div class="w-full max-w-md bg-white rounded-t-3xl px-6 pt-3 pb-7 shadow-2xl animate-slide-up space-y-4">
        <!-- Indicador de arrastre superior -->
        <div class="w-10 h-1 bg-slate-300 rounded-full mx-auto"></div>

        <!-- Encabezado del Sheet -->
        <div class="flex items-center justify-between pt-1">
          <h3 class="text-lg font-black text-slate-900">Editar perfil</h3>
          <button
            type="button"
            @click="cerrarEditarPerfil"
            class="p-1.5 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X class="w-5 h-5" />
          </button>
        </div>

        <!-- Formulario -->
        <form @submit.prevent="guardarCambiosPerfil" class="space-y-4">
          <!-- Nombre completo -->
          <div>
            <label class="block text-xs font-bold text-slate-800 mb-1.5">
              Nombre completo
            </label>
            <div class="relative flex items-center">
              <User class="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                v-model="formEditar.nombre_completo"
                type="text"
                required
                placeholder="Tu nombre completo"
                class="w-full bg-white border border-slate-200 focus:border-slate-900 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-800 font-medium focus:outline-none transition-colors"
              />
            </div>
          </div>

          <!-- Teléfono -->
          <div>
            <label class="block text-xs font-bold text-slate-800 mb-1.5">
              Teléfono
            </label>
            <div class="relative flex items-center">
              <Phone class="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                v-model="formEditar.telefono"
                type="tel"
                placeholder="Número de celular"
                class="w-full bg-white border border-slate-200 focus:border-slate-900 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-800 font-medium focus:outline-none transition-colors"
              />
            </div>
          </div>

          <!-- No. Documento (Solo lectura) -->
          <div>
            <label class="block text-xs font-bold text-slate-800 mb-1.5">
              No. Documento
            </label>
            <div class="relative flex items-center">
              <IdCard class="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
              <input
                :value="documentoFormateado"
                type="text"
                disabled
                class="w-full bg-slate-100 border border-slate-200 rounded-xl pl-10 pr-3.5 py-2.5 text-sm text-slate-500 font-medium cursor-not-allowed"
              />
            </div>
            <p class="text-[11px] text-slate-400 leading-snug mt-1.5">
              El documento no se puede modificar. Si hay un error, contacta a soporte.
            </p>
          </div>

          <!-- Acciones del Sheet -->
          <div class="pt-1 space-y-2">
            <button
              type="submit"
              :disabled="guardandoPerfil"
              class="w-full bg-amber-400 hover:bg-amber-500 text-slate-950 font-black py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 shadow-sm transition-all active:scale-[0.99] cursor-pointer disabled:opacity-50"
            >
              <Loader2 v-if="guardandoPerfil" class="w-4 h-4 animate-spin" />
              <span>{{ guardandoPerfil ? 'Guardando...' : 'Guardar cambios' }}</span>
            </button>

            <button
              type="button"
              @click="cerrarEditarPerfil"
              :disabled="guardandoPerfil"
              class="w-full py-2 text-xs font-bold text-slate-700 hover:text-slate-950 transition cursor-pointer"
            >
              Cancelar
            </button>
          </div>
        </form>
      </div>
    </div>

  </div>
</template>