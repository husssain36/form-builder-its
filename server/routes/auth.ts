// POST /api/auth/login and GET /api/auth/me
import bcrypt from 'bcryptjs'
import { Router } from 'express'
import type { AuthUser } from '../auth.ts'
import { createToken, requireAuth } from '../auth.ts'
import type { DB } from '../db.ts'

export function authRoutes(db: DB) {
  const router = Router()

  router.post('/login', (req, res) => {
    const email = String(req.body?.email ?? '').trim().toLowerCase()
    const password = String(req.body?.password ?? '')

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email) as
      | (AuthUser & { password_hash: string })
      | undefined

    if (!user || !bcrypt.compareSync(password, user.password_hash)) {
      res.status(401).json({ error: 'Wrong email or password' })
      return
    }

    res.json({
      token: createToken(user.id),
            user: { id: user.id, name: user.name, email: user.email, its_id: user.its_id, role: user.role },
    })
  })

  router.get('/me', requireAuth(db), (req, res) => {
    res.json(req.user)
  })

  return router
}