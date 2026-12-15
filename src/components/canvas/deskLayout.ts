// Medidas compartidas de la cubierta del escritorio (metros). Viven aparte para no importar
// DesktopModel.tsx, cuyo preload descargaría el modelo viejo del escritorio aunque no se use.

// Altura de la cubierta: todo lo que va sobre ella usa y=0 como su superficie.
export const DESKTOP_TOP_Y = 0.715
// La cubierta va de z=-0.41 (pared) a z=0.41 (borde frontal).
export const DESK_HALF_DEPTH = 0.41
// Z de la fila trasera del escritorio (hacia la pared).
export const BACK_Z = -0.15
// Z de la fila delantera (periféricos y objetos sueltos).
export const FRONT_Z = 0.2
// Grosor de la alfombrilla del escritorio (los periféricos se apoyan encima).
export const DESK_MAT_HEIGHT = 0.004
