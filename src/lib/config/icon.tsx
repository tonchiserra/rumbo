import { ImageResponse } from 'next/og'
import { COLOR_TEMA, NOMBRE_APP } from './app'

/**
 * Ícono PROVISORIO hasta la etapa /design: la inicial de la app sobre el color del tema.
 * Sirve también como "maskable": el contenido queda dentro de la zona segura (el 80 % central).
 */
export function dibujarIcono(tamano: number): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: COLOR_TEMA,
          color: '#ffffff',
          fontSize: Math.round(tamano * 0.5),
          fontWeight: 700,
        }}
      >
        {NOMBRE_APP.charAt(0).toUpperCase()}
      </div>
    ),
    { width: tamano, height: tamano },
  )
}
