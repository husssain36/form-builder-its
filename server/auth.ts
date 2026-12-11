import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import type { Role } from '../shared/schema.ts'
import type { DB } from './db.ts'

export interface AuthUser {
  id: number
  name: string
  email: string
  its_id: string
  role: Role
}

declare global {
  namespace Express {
    interface Request {
      user: AuthUser
    }
  }
}


const SECRET = process.env.JWT_SECRET ?? 'dev-only-secret-change-me'

export function createToken(userId: number): string {
  return jwt.sign({ userId }, SECRET, { expiresIn: '8h' })
}

export function requireAuth(db: DB) {
  return (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization ?? ''
    const token = header.replace('Bearer ', '')
    try {
      const payload = jwt.verify(token, SECRET) as { userId: number }
      const user = db
        .prepare('SELECT id, name, email, its_id, role FROM users WHERE id = ?')
        .get(payload.userId) as AuthUser | undefined
      if (!user) {
        res.status(401).json({ error: 'Please log in' })
        return
      }
      req.user = user
      next()
    } catch {
      res.status(401).json({ error: 'Please log in' })
    }
  }
}


export function requireRole(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (roles.includes(req.user.role)) {
      next()
    } else {
      res.status(403).json({ error: 'You do not have access to this' })
    }
  }
}