import { supabase } from './supabase'
import { verificacionService } from './verifikService'

const MENSAJE_CIUDADANO_BLOQUEADO =
  'No puedes cambiar tu contraseña porque te encuentras bloqueado de GECAP.'

  const validarEstadoActivoPorEmail = async (emailLimpio) => {
    const { data, error } = await supabase.rpc('validar_estado_recuperacion_ciudadano', {
      p_email: emailLimpio
    })
  
    if (error) {
      console.warn('Advertencia al consultar estado activo vía RPC:', error.message)
      return
    }
  
    const fila = Array.isArray(data) ? data[0] : data
    if (fila && fila.bloqueado === true) {
      throw new Error(MENSAJE_CIUDADANO_BLOQUEADO)
    }
  }

// registrar ciudadano
export const registrarCiudadano = async (userData) => {
  try {
    // 1. Validar antecedentes con Verifik usando los datos correctos (userData)
    try {
      const resultadoVerificacion = await verificacionService.consultarAntecedentesPoliciales(
        userData.documentType, 
        userData.documentNumber
      )

      if (resultadoVerificacion.tieneAntecedentes) {
        throw new Error('El registro ha sido rechazado por políticas de seguridad ciudadana (antecedentes judiciales detectados).')
      }
    } catch (verifikError) {
      if (verifikError.message.includes('rechazado')) {
        throw verifikError
      }
      console.warn('Advertencia en validación externa:', verifikError.message)
    }

    if (!userData.email) {
      throw new Error('El correo electrónico es obligatorio.')
    }

    // 2. Crear autenticación en Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: userData.email,
      password: userData.password,
    })

    if (authError) {
      if (authError.message.includes('already registered')) {
        throw new Error('Este correo electrónico ya se encuentra registrado en el sistema.')
      }
      throw new Error(authError.message)
    }

    const userId = authData.user?.id
    if (!userId) throw new Error('No se pudo obtener el identificador del usuario.')

    // 3. Insertar perfil en la tabla 'ciudadanos' usando 'user_id' de manera uniforme
    const { error: dbError } = await supabase
      .from('ciudadanos')
      .insert([
        {
          user_id: userId, 
          tipo_documento: userData.documentType,
          numero_documento: userData.documentNumber,
          nombre_completo: userData.fullName,
          email: userData.email,
          telefono: userData.phone,
          direccion: userData.neighborhood || null,
          rol: 'CIUDADANO',
          activo: true
        }
      ])

    if (dbError) {
      console.error('Error en base de datos:', dbError)
      throw new Error('Error al guardar el perfil del ciudadano en la base de datos.')
    }

    return { success: true, user: authData.user }
  } catch (error) {
    console.error('Error en el servicio de registro:', error.message)
    throw new Error(error.message || 'Ocurrió un error inesperado de conexión con el servidor.')
  }
}

// validar credenciales de ciudadano
export const iniciarSesionCiudadano = async (email, password) => {
  try {
    // 1. Autenticar credenciales en Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    })

    if (authError) {
      throw new Error('Correo o contraseña incorrectos.')
    }

    const userId = authData.user.id

    // 2. Buscar perfil en la tabla 'ciudadanos' usando 'user_id' (unificado con la BD)
    const { data: perfilData, error: perfilError } = await supabase
      .from('ciudadanos')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()

    if (perfilError) {
      console.warn('Advertencia al consultar el perfil:', perfilError.message)
    }

    // 3. Respaldo por correo si por alguna razón no lo encontró por user_id
    let perfilFinal = perfilData

    if (!perfilFinal) {
      const { data: perfilPorEmail } = await supabase
        .from('ciudadanos')
        .select('*')
        .eq('email', email)
        .maybeSingle()
      
      perfilFinal = perfilPorEmail
    }

    // 4. VALIDAR SI EL USUARIO ESTÁ BLOQUEADO (activo === false)
    if (perfilFinal && perfilFinal.activo === false) {
      // Cerramos la sesión de inmediato en Supabase ya que está bloqueado
      await supabase.auth.signOut()
      throw new Error('Tu cuenta se encuentra bloqueada por políticas de seguridad de la plataforma. Contacta al administrador.')
    }

    return { 
      success: true, 
      session: authData.session, 
      user: authData.user,
      perfil: perfilFinal || { email: authData.user.email, nombre_completo: 'Ciudadano' } 
    }
  } catch (error) {
    console.error('Error en inicio de sesión:', error.message)
    throw new Error(error.message || 'Error al iniciar sesión.')
  }
}

export const cerrarSesionCiudadano = async () => {
  try {
    const { error } = await supabase.auth.signOut()
    if (error) throw error

    localStorage.removeItem('ciudadano_gecap')
    
    return { success: true }
  } catch (error) {
    console.error('Error al cerrar sesión:', error.message)
    throw new Error('No se pudo cerrar la sesión correctamente.')
  }
}
export const verificarCiudadanoPorEmail = async (email) => {
  try {
    if (!email || !email.includes('@')) {
      throw new Error('Por favor ingresa un correo electrónico válido.')
    }

    const emailLimpio = email.trim().toLowerCase()

    await validarEstadoActivoPorEmail(emailLimpio)

    // Usar la RPC con SECURITY DEFINER para omitir bloqueos por RLS
    const { data: existe, error } = await supabase.rpc('existe_correo_ciudadano', {
      p_email: emailLimpio
    })

    if (error) {
      console.error('Error al consultar RPC:', error.message)
      throw new Error('Error al consultar el correo en la base de datos.')
    }

    if (!existe) {
      throw new Error('El correo electrónico no se encuentra registrado en el sistema.')
    }

    return { success: true }
  } catch (error) {
    throw new Error(error.message || 'Error al validar el correo.')
  }
}

// Actualizar contraseña mediante la función RPC segura en Supabase Auth
export const actualizarPasswordCiudadano = async (email, nuevaPassword) => {
  try {
    const emailLimpio = email.trim().toLowerCase()

    await validarEstadoActivoPorEmail(emailLimpio)

    const { error } = await supabase.rpc('actualizar_password_por_email', {
      p_email: emailLimpio,
      p_nuevo_password: nuevaPassword
    })

    if (error) {
      console.error('Error en RPC actualizar password:', error.message)

      if (error.message && error.message.toLowerCase().includes('bloqueado')) {
        throw new Error(MENSAJE_CIUDADANO_BLOQUEADO)
      }

      if (error.message && error.message.includes('La nueva contraseña no puede ser igual')) {
        throw new Error('La nueva contraseña no puede ser igual a la contraseña que ya tenías registrada.')
      }

      throw new Error('No se pudo conectar con el servidor para actualizar la contraseña.')
    }

    return { success: true }
  } catch (error) {
    console.error('Error al cambiar la contraseña:', error.message)
    throw new Error(error.message || 'Ocurrió un error al actualizar la contraseña.')
  }
}

// Cambiar el estado de un ciudadano (Activo / Bloqueado) usando user_id
export const cambiarEstadoCiudadanoService = async (userId, nuevoEstado) => {
  const { data, error } = await supabase
    .from('ciudadanos')
    .update({ activo: nuevoEstado })
    .eq('user_id', userId)
    .select() // 👈 Esto obliga a Supabase a devolver los registros afectados

  if (error) throw error

  // Si data está vacío o no viene nada, significa que la fila no existía o RLS la bloqueó
  if (!data || data.length === 0) {
    throw new Error('No se encontró el registro del ciudadano en la base de datos o las políticas de seguridad (RLS) impidieron la actualización.')
  }

  return true
}

// ==========================================
// SECCIÓN: OPERADORES POLICIALES
// ==========================================
// Registrar operador (Crea el auth y guarda el user_id en la tabla operador_cuadrantes)
export const registrarOperador = async (operatorData) => {
  try {
    if (!operatorData.email || !operatorData.password) {
      throw new Error('El correo electrónico y la contraseña son obligatorios.')
    }

    // 1. Crear autenticación en Supabase Auth para el operador
    const { data: authData, error: authError } = await supabase.auth.signUp({
      email: operatorData.email,
      password: operatorData.password,
    })

    if (authError) {
      if (authError.message.includes('already registered')) {
        throw new Error('Este correo electrónico ya se encuentra registrado como operador.')
      }
      throw new Error(authError.message)
    }

    const userId = authData.user?.id
    if (!userId) throw new Error('No se pudo obtener el identificador de autenticación del operador.')

    // 2. Limpiar id_cuadrante si viene vacío para evitar fallos de UUID en base de datos
    const cuadranteValido = operatorData.id_cuadrante && operatorData.id_cuadrante.trim() !== '' 
      ? operatorData.id_cuadrante 
      : null

    // 3. Insertar perfil en la tabla 'operador_cuadrantes' enlazando el 'user_id'
    const { error: dbError } = await supabase
      .from('operador_cuadrantes')
      .insert([
        {
          user_id: userId,
          nombre_completo: operatorData.nombre_completo,
          placa_identificacion: operatorData.placa_identificacion,
          rango: operatorData.rango || 'Patrullero',
          rol: operatorData.rol || 'OPERADOR',
          email: operatorData.email,
          id_cuadrante: cuadranteValido
        }
      ])

    if (dbError) {
      console.error('Error en base de datos al guardar operador:', dbError)
      throw new Error('Error al guardar el perfil del operador en la tabla operador_cuadrantes.')
    }

    return { success: true, user: authData.user }
  } catch (error) {
    console.error('Error en el servicio de registro de operador:', error.message)
    throw new Error(error.message || 'Ocurrió un error al registrar el operador.')
  }
}

// Iniciar sesión operador policial
export const iniciarSesionOperador = async (email, password) => {
  try {
    // 1. Autenticar credenciales en Supabase Auth
    const { data: authData, error: authError } = await supabase.auth.signInWithPassword({
      email: email,
      password: password,
    })

    if (authError) {
      throw new Error('Credenciales inválidas o no autorizadas.')
    }

    const userId = authData.user.id

    // 2. Consultar el perfil en la tabla de operador_cuadrantes usando 'user_id'
    const { data: operadorData, error: operadorError } = await supabase
      .from('operador_cuadrantes')
      .select('*')
      .eq('user_id', userId)
      .maybeSingle()

    if (operadorError) {
      console.warn('Advertencia al consultar perfil de operador:', operadorError.message)
    }

    return {
      success: true,
      session: authData.session,
      user: authData.user,
      perfil: operadorData || { email: authData.user.email, rol: 'OPERADOR' }
    }
  } catch (error) {
    console.error('Error en inicio de sesión de operador:', error.message)
    throw new Error(error.message || 'Error al iniciar sesión como operador.')
  }
}

// Cerrar sesión general / operador
export const cerrarSesionOperador = async () => {
  try {
    const { error } = await supabase.auth.signOut()
    if (error) throw error

    localStorage.removeItem('operador_gecap')
    return { success: true }
  } catch (error) {
    console.error('Error al cerrar sesión de operador:', error.message)
    throw new Error('No se pudo cerrar la sesión.')
  }
}