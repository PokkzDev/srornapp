// Modo de acceso sin contraseña.
// - Desarrollo: todas las cuentas de prueba, solo en el equipo local.
// - Demo pública (DEMO_MODE=true): solo roles clínicos y de gestión, con datos ficticios.
export const ES_DEMO = process.env.DEMO_MODE === 'true'
export const ES_DESARROLLO =
  process.env.NODE_ENV === 'development' || process.env.ENVIRONMENT === 'development'

export const ACCESO_RAPIDO = ES_DEMO || ES_DESARROLLO

// En la demo nadie administra cuentas: un visitante podría dejar fuera a los demás.
const ROLES_DEMO = ['matrona', 'medico', 'enfermera', 'administrativo', 'jefatura']

export function rolesPermitidosEnAccesoRapido(roles) {
  return !ES_DEMO || (roles.length > 0 && roles.every(rol => ROLES_DEMO.includes(rol)))
}
