// src/utils/speechHelper.js
export function setupSpeech({ descripcionAudio, actualizarParametrosURL, grabandoVozRef, toast }) {
  let recognition = null
  let textoBaseAntesDeGrabar = ''
  let textoFinalAcumulado = ''
  let detenidaManualmente = false
  let onResultActual = null

  const notificarResultado = (textoCompleto) => {
    descripcionAudio.value = textoCompleto
    if (typeof onResultActual === 'function') {
      onResultActual(textoCompleto)
    } else if (typeof actualizarParametrosURL === 'function') {
      actualizarParametrosURL(textoCompleto)
    }
  }

  const crearInstancia = (onResultCallback) => {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      toast.warning('Tu navegador no soporta transcripción por voz.', { position: 'top-center' })
      return null
    }

    try {
      const instance = new SpeechRecognition()
      instance.lang = 'es-CO'
      // Modo continuo: el usuario decide cuándo parar de hablar
      instance.continuous = true
      instance.interimResults = true
      instance.maxAlternatives = 1

      instance.onresult = (event) => {
        let interino = ''
        let nuevoFinal = ''

        for (let i = event.resultIndex; i < event.results.length; i++) {
          const transcripcion = event.results[i][0]?.transcript || ''
          if (event.results[i].isFinal) {
            nuevoFinal += transcripcion + ' '
          } else {
            interino += transcripcion
          }
        }

        if (nuevoFinal.trim()) {
          textoFinalAcumulado = `${textoFinalAcumulado} ${nuevoFinal.trim()}`.trim()
        }

        const partes = [textoBaseAntesDeGrabar, textoFinalAcumulado, interino.trim()].filter(Boolean)
        notificarResultado(partes.join(' '))
      }

      instance.onerror = (event) => {
        grabandoVozRef.value = false

        if (event.error === 'network') {
          toast.info(
            'El dictado por voz no pudo conectarse (puede deberse al tipo de navegador, red, VPN o firewall). Escribe en el cuadro.',
            { position: 'top-center' }
          )
        } else if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          toast.warning('Permiso de micrófono denegado en el navegador.', {
            position: 'top-center'
          })
        } else if (event.error === 'audio-capture') {
          toast.error('No se detectó un micrófono disponible.', {
            position: 'top-center'
          })
        } else if (event.error === 'no-speech') {
          if (!detenidaManualmente) {
            toast.info('No se detectó voz. Intenta hablar de nuevo.', {
              position: 'top-center'
            })
          }
        } else if (event.error !== 'aborted') {
          toast.error('No se pudo capturar la voz.', {
            position: 'top-center'
          })
        }
      }

      instance.onend = () => {
        grabandoVozRef.value = false
        if (textoFinalAcumulado.trim() && detenidaManualmente) {
          toast.success('¡Audio transcrito y listo en tu reporte!', { position: 'top-center' })
        }
      }

      return instance
    } catch (e) {
      console.error('Error al inicializar SpeechRecognition:', e)
      return null
    }
  }

  const iniciarReconocimientoVoz = (onResultCallback) => {
    onResultActual = onResultCallback
    recognition = crearInstancia(onResultCallback)
    return recognition
  }

  const iniciarEscucha = (onResultCallback) => {
    onResultActual = onResultCallback
    textoBaseAntesDeGrabar = (descripcionAudio.value || '').trim()
    textoFinalAcumulado = ''
    detenidaManualmente = false

    // Siempre creamos una instancia limpia para evitar estados residuales
    recognition = crearInstancia(onResultCallback)
    if (!recognition) return false

    try {
      recognition.start()
      return true
    } catch (e) {
      console.warn('No se pudo iniciar el reconocimiento de voz:', e)
      return false
    }
  }

  const detenerEscucha = () => {
    detenidaManualmente = true
    if (recognition) {
      try {
        recognition.stop()
      } catch (e) {
        console.warn('Error al detener reconocimiento de voz:', e)
      }
    }
    grabandoVozRef.value = false
  }

  const leerTextoEnVozAlta = (texto) => {
    if (!('speechSynthesis' in window)) {
      toast.error('Tu navegador no soporta reproducción de voz.')
      return
    }

    window.speechSynthesis.cancel()

    if (!texto || texto.trim() === '') {
      toast.warning('No hay texto para leer.')
      return
    }

    const utterance = new SpeechSynthesisUtterance(texto)
    utterance.lang = 'es-CO'
    utterance.rate = 1.7
    utterance.pitch = 0.3

    const voces = window.speechSynthesis.getVoices()
    const vozEspanol = voces.find(v => v.lang.startsWith('es'))
    if (vozEspanol) utterance.voice = vozEspanol

    window.speechSynthesis.speak(utterance)
  }

  return {
    iniciarReconocimientoVoz,
    iniciarEscucha,
    detenerEscucha,
    leerTextoEnVozAlta
  }
}