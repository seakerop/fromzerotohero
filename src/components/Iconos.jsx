// Iconos de línea propios (tema «Piedra y oro»): mismo trazo en todos,
// coloreados por currentColor. Los emojis quedan para el contenido (logros,
// suplementos), no para los botones ni los títulos.

function Icono({ children, tam = 22 }) {
  return (
    <svg viewBox="0 0 24 24" width={tam} height={tam} fill="none"
      stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"
      strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export function IconoInicio({ tam }) {
  return (
    <Icono tam={tam}>
      <path d="M4 20V10.5L7 8V5h2v2l3-2.5L21 10.5V20h-5v-5h-4v5H4Z" />
    </Icono>
  )
}

export function IconoEntreno({ tam }) {
  return (
    <Icono tam={tam}>
      <path d="M4 4l9 9M20 4l-9 9M4 4v3M4 4h3M20 4v3M20 4h-3M6.5 17.5l-2 2M8 19l-3-3M17.5 17.5l2 2M16 19l3-3" />
    </Icono>
  )
}

export function IconoRutinas({ tam }) {
  return (
    <Icono tam={tam}>
      <path d="M7 3h10a1 1 0 0 1 1 1v16l-3-2-3 2-3-2-3 2V4a1 1 0 0 1 1-1Z" />
      <path d="M9 8h6M9 12h6" />
    </Icono>
  )
}

export function IconoProgreso({ tam }) {
  return (
    <Icono tam={tam}>
      <path d="M4 20h16M5 16l4-5 3 3 6-8" />
      <circle cx="18" cy="6" r="1.4" fill="currentColor" stroke="none" />
    </Icono>
  )
}

export function IconoAjustes({ tam }) {
  return (
    <Icono tam={tam}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1" />
    </Icono>
  )
}

export function IconoRacha({ tam }) {
  return (
    <Icono tam={tam}>
      <path d="M12 3c1 3-1.5 4.5-1.5 7a4 4 0 0 0 3 3.9c2-.6 3-2.4 2.6-4.4C18.5 11 20 13 20 15.5A7 7 0 0 1 6 16c0-4 3-5.5 4-8.5.4-1.2.5-2.8 2-4.5Z" />
    </Icono>
  )
}

export function IconoInfo({ tam }) {
  return (
    <Icono tam={tam}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 11v5.2" />
      <circle cx="12" cy="7.9" r="0.7" fill="currentColor" stroke="none" />
    </Icono>
  )
}

export function IconoMas({ tam }) {
  return (
    <Icono tam={tam}>
      <g fill="currentColor" stroke="none">
        <circle cx="5.5" cy="12" r="1.7" />
        <circle cx="12" cy="12" r="1.7" />
        <circle cx="18.5" cy="12" r="1.7" />
      </g>
    </Icono>
  )
}

export function IconoFlecha({ tam }) {
  return <Icono tam={tam}><path d="M9 5l7 7-7 7" /></Icono>
}

export function IconoVolver({ tam }) {
  return <Icono tam={tam}><path d="M15 5l-7 7 7 7" /></Icono>
}

export function IconoHecho({ tam }) {
  return <Icono tam={tam}><path d="M5 12.5l4.5 4.5L19 7.5" strokeWidth="2.4" /></Icono>
}

export function IconoSubir({ tam }) {
  return <Icono tam={tam}><path d="M12 19V5M6 11l6-6 6 6" /></Icono>
}

export function IconoBajar({ tam }) {
  return <Icono tam={tam}><path d="M12 5v14M6 13l6 6 6-6" /></Icono>
}

export function IconoCambiar({ tam }) {
  return <Icono tam={tam}><path d="M4 9h14l-4-4M20 15H6l4 4" /></Icono>
}

export function IconoQuitar({ tam }) {
  return (
    <Icono tam={tam}>
      <path d="M5 7h14M10 7V4.5h4V7M7 7l1 12.5h8L17 7M10.5 10.5v6M13.5 10.5v6" />
    </Icono>
  )
}

export function IconoNota({ tam }) {
  return (
    <Icono tam={tam}>
      <path d="M5 19.5l1-4L16.5 5a1.8 1.8 0 0 1 2.6 0 1.8 1.8 0 0 1 0 2.6L8.8 18.3 5 19.5Z" />
      <path d="M14.5 7l2.6 2.6" />
    </Icono>
  )
}

export function IconoPasos({ tam }) {
  return (
    <Icono tam={tam}>
      <path d="M4 17.5V9.6c1.4 1.3 3.3 1.2 4.5-.1l5 4.6c1.6 1.4 6.5.5 6.5 3.4v.5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1.5Z" />
      <path d="M10 13.2l1.4-1.4M12.2 15l1.3-1.3" />
    </Icono>
  )
}

export function IconoPeso({ tam }) {
  return (
    <Icono tam={tam}>
      <rect x="4" y="4.5" width="16" height="15" rx="2.5" />
      <path d="M8.5 10.5a4.2 4.2 0 0 1 7 0ZM12 10.4l1.3-2" />
    </Icono>
  )
}

export function IconoCompartir({ tam }) {
  return <Icono tam={tam}><path d="M12 14V4M8.5 7L12 3.5 15.5 7M7 11H5.5v9h13v-9H17" /></Icono>
}

export function IconoCopia({ tam }) {
  return <Icono tam={tam}><path d="M12 4v10M8.5 10.5L12 14l3.5-3.5M5 16v3.5h14V16" /></Icono>
}

export function IconoRecuperar({ tam }) {
  return <Icono tam={tam}><path d="M12 14V4M8.5 7.5L12 4l3.5 3.5M5 16v3.5h14V16" /></Icono>
}

export function IconoMovil({ tam }) {
  return <Icono tam={tam}><rect x="7" y="3.5" width="10" height="17" rx="2" /><path d="M10.8 17.7h2.4" /></Icono>
}

export function IconoEstrella({ tam }) {
  return <Icono tam={tam}><path d="M12 4l2.3 5.2 5.7.5-4.3 3.8 1.3 5.6-5-3-5 3 1.3-5.6L4 9.7l5.7-.5Z" /></Icono>
}

export function IconoVersion({ tam }) {
  return <Icono tam={tam}><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3M19.5 3.8v4h-4" /></Icono>
}

export function IconoGuia({ tam }) {
  return (
    <Icono tam={tam}>
      <path d="M12 6.5C10 5 7 4.6 4 5v13c3-.4 6 0 8 1.5 2-1.5 5-1.9 8-1.5V5c-3-.4-6 0-8 1.5ZM12 6.5V19" />
    </Icono>
  )
}

export function IconoLupa({ tam }) {
  return <Icono tam={tam}><circle cx="10.5" cy="10.5" r="6" /><path d="M15 15l5 5" /></Icono>
}

export function IconoReloj({ tam }) {
  return <Icono tam={tam}><circle cx="12" cy="12" r="8.5" /><path d="M12 7v5l3.2 2" /></Icono>
}

export function IconoCalendario({ tam }) {
  return (
    <Icono tam={tam}>
      <rect x="4" y="5.5" width="16" height="14.5" rx="2" />
      <path d="M4 10h16M8.5 3.5v4M15.5 3.5v4" />
    </Icono>
  )
}

export function IconoIdioma({ tam }) {
  return (
    <Icono tam={tam}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M3.5 12h17M12 3.5c2.4 2.3 3.6 5.2 3.6 8.5s-1.2 6.2-3.6 8.5c-2.4-2.3-3.6-5.2-3.6-8.5S9.6 5.8 12 3.5Z" />
    </Icono>
  )
}

export function IconoPersona({ tam }) {
  return <Icono tam={tam}><circle cx="12" cy="8" r="3.6" /><path d="M4.8 20c.6-4 3.4-6.2 7.2-6.2s6.6 2.2 7.2 6.2" /></Icono>
}

export function IconoPacto({ tam }) {
  return (
    <Icono tam={tam}>
      <path d="M3 8l4-2 5 2 5-2 4 2v7l-3 1-5 4-5-3.5L3 15V8Z" />
      <path d="M12 8l-3 3.5 1.5 1.2L13 11l5 5" />
    </Icono>
  )
}

export function IconoFrasco({ tam }) {
  return <Icono tam={tam}><path d="M8 4h8v3.5H8ZM7 9.5c0-1.2.6-2 1-2h8c.4 0 1 .8 1 2V19a1.5 1.5 0 0 1-1.5 1.5h-7A1.5 1.5 0 0 1 7 19ZM7 12.5h10M7 16.5h10" /></Icono>
}

export function IconoCorazon({ tam }) {
  return <Icono tam={tam}><path d="M12 19.5C7 16 4 13 4 9.5A4.2 4.2 0 0 1 12 7.6a4.2 4.2 0 0 1 8 1.9c0 3.5-3 6.5-8 10Z" /></Icono>
}
