// src/composables/useEvidenciasFotos.js
import { ref, onBeforeUnmount } from 'vue'

export function useEvidenciasFotos({ toast, maxFotos = 4 }) {
  const archivosFotos = ref([])
  const previsualizacionesFotos = ref([])
  const fileInputRef = ref(null)

  const abrirSelectorEvidencia = () => {
    if (fileInputRef.value) {
      fileInputRef.value.click()
    }
  }

  const handleSeleccionarFotos = (event) => {
    const files = Array.from(event.target.files || [])
    if (!files.length) return

    if (archivosFotos.value.length + files.length > maxFotos) {
      toast.warning(`Puedes adjuntar un máximo de ${maxFotos} fotos por reporte.`, {
        position: 'top-center'
      })
      event.target.value = ''
      return
    }

    files.forEach((file) => {
      if (!file.type.startsWith('image/')) {
        toast.error(`El archivo ${file.name} no es una imagen válida.`)
        return
      }
      archivosFotos.value.push(file)
      const previewUrl = URL.createObjectURL(file)
      previsualizacionesFotos.value.push(previewUrl)
    })

    event.target.value = ''
  }

  const eliminarFoto = (index) => {
    const url = previsualizacionesFotos.value[index]
    if (url) {
      URL.revokeObjectURL(url)
    }
    previsualizacionesFotos.value.splice(index, 1)
    archivosFotos.value.splice(index, 1)
  }

  const limpiarFotos = () => {
    previsualizacionesFotos.value.forEach((url) => URL.revokeObjectURL(url))
    previsualizacionesFotos.value = []
    archivosFotos.value = []
  }

  onBeforeUnmount(() => {
    limpiarFotos()
  })

  return {
    archivosFotos,
    previsualizacionesFotos,
    fileInputRef,
    abrirSelectorEvidencia,
    handleSeleccionarFotos,
    eliminarFoto,
    limpiarFotos
  }
}