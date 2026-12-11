// User management (admin only): list with search, create, update, delete
import bcrypt from 'bcryptjs'
import type { Request, Response } from 'express'
import { Router } from 'express'
import { isValidItsId } from '../../shared/validate.ts'
import type { DB } from '../db.ts'

const ROLES = ['admin', 'designer', 'respondent']


function checkUserInput(body: Record<string, unknown>, isNew: boolean): string | null {
  const name = String(body.name ?? '').trim()
  const email = String(body.email ?? '').trim()
  const itsId = String(body.its_id ?? '').trim()
  const password = String(body.password ?? '')
  if (!name) return 'Name is required'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'Enter a valid email'
  if (!isValidItsId(itsId)) return 'ITS ID must be exactly 8 digits'
  if (!ROLES.includes(String(body.role))) return 'Choose a valid role'
  if ((isNew || password) && password.length < 8) return 'Password needs at least 8 characters'
  return null
}

export function userRoutes(db: DB) {
  const router = Router()

  router.get('/', (req, res) => {
    const search = `%${String(req.query.search ?? '')}%`
    const users = db
      .prepare(
        `SELECT id, name, email, its_id, role FROM users
         WHERE name LIKE ? OR email LIKE ? OR its_id LIKE ?
         ORDER BY name`,
      )
      .all(search, search, search)
    res.json(users)
  })

  router.post('/', (req, res) => {
    const error = checkUserInput(req.body ?? {}, true)
    if (error) {
      res.status(400).json({ error })
      return
    }
    const { name, email, its_id, role, password } = req.body
    try {
      const result = db
        .prepare('INSERT INTO users (name, email, its_id, role, password_hash) VALUES (?, ?, ?, ?, ?)')
        .run(name.trim(), email.trim().toLowerCase(), its_id.trim(), role, bcrypt.hashSync(password, 10))
      res.status(201).json({ id: result.lastInsertRowid })
    } catch (e) {
      sendDuplicateError(e, res)
    }
  })

  router.put('/:id', (req, res) => {
    const id = Number(req.params.id)
    const error = checkUserInput(req.body ?? {}, false)
    if (error) {
      res.status(400).json({ error })
      return
    }
    if (id === req.user.id && req.body.role !== 'admin') {
      res.status(400).json({ error: 'You cannot remove your own admin role' })
      return
    }
    const { name, email, its_id, role, password } = req.body
    try {
      if (password) {
        db.prepare('UPDATE users SET name = ?, email = ?, its_id = ?, role = ?, password_hash = ? WHERE id = ?')
          .run(name.trim(), email.trim().toLowerCase(), its_id.trim(), role, bcrypt.hashSync(password, 10), id)
      } else {
        db.prepare('UPDATE users SET name = ?, email = ?, its_id = ?, role = ? WHERE id = ?')
          .run(name.trim(), email.trim().toLowerCase(), its_id.trim(), role, id)
      }
      res.json({ id })
    } catch (e) {
      sendDuplicateError(e, res)
    }
  })

  router.delete('/:id', (req: Request, res: Response) => {
    const id = Number(req.params.id)
    if (id === req.user.id) {
      res.status(400).json({ error: 'You cannot delete yourself' })
      return
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(id)
    res.status(204).end()
  })

  return router
}

function sendDuplicateError(e: unknown, res: Response) {
  if ((e as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE') {
    const message = String((e as Error).message).includes('its_id')
      ? 'This ITS ID is already used'
      : 'This email is already used'
    res.status(409).json({ error: message })
    return
  }
  throw e
}