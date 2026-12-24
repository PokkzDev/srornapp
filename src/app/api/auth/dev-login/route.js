import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { crearSesion } from '@/lib/auth'
import { ACCESO_RAPIDO, rolesPermitidosEnAccesoRapido } from '@/lib/demo'

/**
 * POST /api/auth/dev-login
 * Acceso sin contraseña, SOLO en desarrollo o en la demo pública (ver lib/demo.js)
 */
export async function POST(request) {
  // Solo permitir en desarrollo o demo - CRÍTICO para seguridad
  if (!ACCESO_RAPIDO) {
    return NextResponse.json(
      { error: 'No autorizado - Solo disponible en modo desarrollo' },
      { status: 403 }
    )
  }

  try {
    const { email } = await request.json()

    if (!email) {
      return NextResponse.json(
        { error: 'Email requerido' },
        { status: 400 }
      )
    }

    // Buscar usuario por email
    const user = await prisma.user.findUnique({
      where: { email },
      include: {
        roles: {
          include: {
            role: true,
          },
        },
      },
    })

    if (!user) {
      return NextResponse.json(
        { error: 'Usuario no encontrado' },
        { status: 404 }
      )
    }

    if (!user.activo) {
      return NextResponse.json(
        { error: 'Usuario desactivado' },
        { status: 403 }
      )
    }

    const roles = user.roles.map(ur => ur.role.name)

    if (!rolesPermitidosEnAccesoRapido(roles)) {
      return NextResponse.json(
        { error: 'Rol no disponible en la demo' },
        { status: 403 }
      )
    }

    await crearSesion(user.id, 60 * 60 * 24) // 24 horas

    // Registrar en auditoría
    await prisma.auditoria.create({
      data: {
        usuarioId: user.id,
        rol: roles[0] || null,
        entidad: 'User',
        entidadId: user.id,
        accion: 'LOGIN',
        detalleAfter: { method: 'dev-login', email: user.email },
      },
    })

    return NextResponse.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        roles,
      },
    })
  } catch (error) {
    console.error('Error en dev-login:', error)
    return NextResponse.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}
