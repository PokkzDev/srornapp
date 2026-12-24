import { prisma } from '@/lib/prisma'
import bcrypt from 'bcryptjs'
import { validarRUT, esEmail, formatearRUT } from '@/lib/rut'
import { getAuditData, crearAuditoria } from '@/lib/api-helpers'
import { crearSesion } from '@/lib/auth'
import { ES_DEMO } from '@/lib/demo'

export async function POST(request) {
  // Las contraseñas de prueba son públicas: en la demo solo se entra eligiendo un rol
  if (ES_DEMO) {
    return Response.json(
      { error: 'En la demo se entra eligiendo un rol' },
      { status: 403 }
    )
  }

  try {
    const { email, rut, password } = await request.json()
    const auditData = getAuditData(request)

    // Aceptar email o rut (puede venir como 'email' o 'rut' en el body)
    const identifier = email || rut

    if (!identifier || !password) {
      return Response.json(
        { error: 'Email/RUT y contraseña son requeridos' },
        { status: 400 }
      )
    }

    const identifierTrimmed = identifier.trim()

    // Detectar si es email o RUT
    let user = null

    if (esEmail(identifierTrimmed)) {
      // Buscar por email
      user = await prisma.user.findUnique({
        where: { email: identifierTrimmed.toLowerCase() },
        include: {
          roles: {
            include: {
              role: true,
            },
          },
        },
      })
    } else {
      // Intentar como RUT
      // Formatear RUT si es necesario (normalizar formato)
      let rutFormateado = identifierTrimmed
      if (!rutFormateado.includes('-')) {
        // Si no tiene guion, intentar formatearlo
        rutFormateado = formatearRUT(rutFormateado)
      }

      // Validar formato de RUT
      if (!validarRUT(rutFormateado)) {
        return Response.json(
          { error: 'RUT inválido. Formato esperado: 12345678-9' },
          { status: 400 }
        )
      }

      // Buscar por RUT
      user = await prisma.user.findUnique({
        where: { rut: rutFormateado },
        include: {
          roles: {
            include: {
              role: true,
            },
          },
        },
      })
    }

    // Si no se encontró usuario, retornar error genérico (por seguridad)
    if (!user) {
      // Registrar intento fallido (usuario no existe)
      await crearAuditoria(prisma, {
        usuarioId: null,
        rol: null,
        entidad: 'Session',
        accion: 'LOGIN',
        detalleAfter: { 
          success: false, 
          reason: 'Usuario no encontrado',
          identifier: identifierTrimmed.includes('@') ? identifierTrimmed : '[RUT oculto]'
        },
        ...auditData,
      })
      return Response.json(
        { error: 'Credenciales inválidas' },
        { status: 401 }
      )
    }

    if (!user.activo) {
      // Registrar intento de login con cuenta desactivada
      await crearAuditoria(prisma, {
        usuarioId: user.id,
        rol: user.roles.map(ur => ur.role.name).join(', '),
        entidad: 'Session',
        accion: 'LOGIN',
        detalleAfter: { success: false, reason: 'Cuenta desactivada' },
        ...auditData,
      })
      return Response.json(
        { error: 'Cuenta desactivada. Contacte al administrador.' },
        { status: 403 }
      )
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash)

    if (!isValidPassword) {
      // Registrar intento fallido (contraseña incorrecta)
      await crearAuditoria(prisma, {
        usuarioId: user.id,
        rol: user.roles.map(ur => ur.role.name).join(', '),
        entidad: 'Session',
        accion: 'LOGIN',
        detalleAfter: { success: false, reason: 'Contraseña incorrecta' },
        ...auditData,
      })
      return Response.json(
        { error: 'Credenciales inválidas' },
        { status: 401 }
      )
    }

    await crearSesion(user.id)

    // Registrar login exitoso
    await crearAuditoria(prisma, {
      usuarioId: user.id,
      rol: user.roles.map(ur => ur.role.name).join(', '),
      entidad: 'Session',
      accion: 'LOGIN',
      detalleAfter: { success: true },
      ...auditData,
    })

    return Response.json({
      success: true,
      user: {
        id: user.id,
        email: user.email,
        nombre: user.nombre,
        roles: user.roles.map(ur => ur.role.name),
      },
    })
  } catch (error) {
    console.error('Login error:', error)
    return Response.json(
      { error: 'Error interno del servidor' },
      { status: 500 }
    )
  }
}

