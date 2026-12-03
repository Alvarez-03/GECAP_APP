// src/composables/useUbicacionAlerta.js
import { ref } from 'vue'
import { useGeolocation } from '@vueuse/core'

export const LAT_DEFECTO = 4.0847
export const LNG_DEFECTO = -76.1954

export function useUbicacionAlerta(routeQuery = {}) {
  const { coords, error: errorUbicacion } = useGeolocation({
    enableHighAccuracy: true,
    maximumAge: 0,
    timeout: 10000
  })

  const latManual = ref(routeQuery.lat ? parseFloat(routeQuery.lat) : null)
  const lngManual = ref(routeQuery.lng ? parseFloat(routeQuery.lng) : null)

  const obtenerLatitudActual = () => {
    if (latManual.value !== null && !Number.isNaN(latManual.value)) {
      return latManual.value
    }
    if (coords.value.latitude && coords.value.latitude !== Infinity && coords.value.latitude !== 0) {
      return coords.value.latitude
    }
    return routeQuery.lat ? parseFloat(routeQuery.lat) : LAT_DEFECTO
  }

  const obtenerLongitudActual = () => {
    if (lngManual.value !== null && !Number.isNaN(lngManual.value)) {
      return lngManual.value
    }
    if (coords.value.longitude && coords.value.longitude !== Infinity && coords.value.longitude !== 0) {
      return coords.value.longitude
    }
    return routeQuery.lng ? parseFloat(routeQuery.lng) : LNG_DEFECTO
  }

  const establecerCoordenadasManuales = (lat, lng) => {
    latManual.value = lat
    lngManual.value = lng
  }

  const tieneUbicacionValida = (latitud, longitud) => {
    const usaCoordenadasPorDefecto =
      latManual.value === null &&
      (coords.value.latitude === Infinity || !coords.value.latitude) &&
      latitud === LAT_DEFECTO &&
      longitud === LNG_DEFECTO

    return Boolean(latitud && longitud && latitud !== Infinity && !usaCoordenadasPorDefecto)
  }

  return {
    coords,
    errorUbicacion,
    latManual,
    lngManual,
    obtenerLatitudActual,
    obtenerLongitudActual,
    establecerCoordenadasManuales,
    tieneUbicacionValida
  }
}