import { prisma } from '@/lib/prisma'
import { cerrarSesion, getCurrentUser } from '@/lib/auth'
import { getAuditData, crearAuditoria } from '@/lib/api-helpers'

export async function POST(request) {
  try {
    // Obtener información del usuario antes de cerrar sesión
    const user = await getCurrentUser()

    // Registrar auditoría de logout si tenemos el usuario
    if (user) {
      try {
        const auditData = getAuditData(request)
        await crearAuditoria(prisma, {
          usuarioId: user.id,
          rol: user.roles,
          entidad: 'Session',
          accion: 'LOGOUT',
          ...auditData,
        })
      } catch (auditError) {
        console.error('Error al registrar auditoría de logout:', auditError)
        // Continuar con el logout aunque falle la auditoría
      }
    }
    
    await cerrarSesion()

    return Response.json({ success: true })
  } catch (error) {
    console.error('Logout error:', error)
    return Response.json(
      { error: 'Error al cerrar sesión' },
      { status: 500 }
    )
  }
}

