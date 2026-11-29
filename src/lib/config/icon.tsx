import { ImageResponse } from 'next/og'
import { APP_NAME, THEME_COLOR } from './app'

/**
 * PROVISIONAL icon until the /design stage: the app's initial on the theme color.
 * It also works as "maskable": the content stays inside the safe zone (the central 80 %).
 */
export function drawIcon(size: number): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: THEME_COLOR,
          color: '#ffffff',
          fontSize: Math.round(size * 0.5),
          fontWeight: 700,
        }}
      >
        {APP_NAME.charAt(0).toUpperCase()}
      </div>
    ),
    { width: size, height: size },
  )
}
