import { cache } from 'react'
import crypto from 'node:crypto'
import { cookies } from 'next/headers'
import { prisma } from '@/lib/prisma'

const SESSION_COOKIE = 'session'
const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 días, en segundos

// En la base solo se guarda el hash: una copia de la tabla no permite usar las sesiones.
function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex')
}

/**
 * Crea una sesión en la base de datos y entrega el token en una cookie HTTP-only
 */
export async function crearSesion(userId, maxAge = SESSION_MAX_AGE) {
  const token = crypto.randomBytes(32).toString('hex')
  const ahora = new Date()

  await prisma.sesion.deleteMany({ where: { userId, expiresAt: { lte: ahora } } })
  await prisma.sesion.create({
    data: {
      tokenHash: hashToken(token),
      userId,
      expiresAt: new Date(ahora.getTime() + maxAge * 1000),
    },
  })

  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax',
    maxAge,
    path: '/',
  })
  // Cookie de versiones anteriores: contenía los roles y ya no se usa
  cookieStore.delete('user')
}

/**
 * Elimina la sesión actual de la base de datos y del navegador
 */
export async function cerrarSesion() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value

  cookieStore.delete(SESSION_COOKIE)
  cookieStore.delete('user')

  if (token) {
    await prisma.sesion.deleteMany({ where: { tokenHash: hashToken(token) } })
  }
}

/**
 * Obtiene el usuario de la sesión. Identidad y roles salen siempre de la base de
 * datos; nada de lo que envía el navegador se usa salvo el token.
 */
export const getCurrentUser = cache(async () => {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value

  if (!token) {
    return null
  }

  const sesion = await prisma.sesion.findUnique({
    where: { tokenHash: hashToken(token) },
    include: {
      user: { include: { roles: { include: { role: true } } } },
    },
  })

  if (!sesion || sesion.expiresAt <= new Date() || !sesion.user.activo) {
    return null
  }

  const { user } = sesion
  return {
    id: user.id,
    email: user.email,
    nombre: user.nombre,
    rut: user.rut,
    roles: user.roles.map(ur => ur.role.name),
  }
})

export async function getUserPermissions() {
  const user = await getCurrentUser()
  if (!user) {
    return []
  }

  const roles = await prisma.role.findMany({
    where: {
      name: {
        in: user.roles,
      },
    },
    include: {
      permissions: {
        include: {
          permission: true,
        },
      },
    },
  })

  const permissions = new Set()
  roles.forEach(role => {
    role.permissions.forEach(rp => {
      permissions.add(rp.permission.code)
    })
  })

  return Array.from(permissions)
}
