import express from 'express'
import type { NextFunction, Request, Response } from 'express'
import { requireAuth, requireRole } from './auth.ts'
import type { DB } from './db.ts'
import { authRoutes } from './routes/auth.ts'
import { formRoutes } from './routes/forms.ts'
import { submissionRoutes } from './routes/submissions.ts'
import { userRoutes } from './routes/users.ts'
export function createApp(db: DB) {
  const app = express()
  app.use(express.json())

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true })
  })

  app.use('/api/auth', authRoutes(db))
  app.use('/api/users', requireAuth(db), requireRole('admin'), userRoutes(db))
  app.use('/api/forms/:formId/submissions', requireAuth(db), submissionRoutes(db))
  app.use('/api/forms', requireAuth(db), formRoutes(db))
  app.use((err: Error, _req: Request, res: Response, _next: NextFunction) => {
    console.error(err)
    res.status(500).json({ error: 'Something went wrong' })
  })

  return app
}