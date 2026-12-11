// Forms: list, view, create, edit (drafts only), change status, delete (drafts only)
import { Router } from 'express'
import type { FormSchema, FormStatus } from '../../shared/schema.ts'
import { checkSchema } from '../../shared/validate.ts'
import { requireRole } from '../auth.ts'
import type { DB } from '../db.ts'

interface FormRow {
  id: number
  title: string
  status: FormStatus
  schema: string
  updated_at: string
}


function toForm(row: FormRow) {
  return { ...row, schema: JSON.parse(row.schema) as FormSchema }
}

export function formRoutes(db: DB) {
  const router = Router()
  const staffOnly = requireRole('admin', 'designer')

  function findForm(id: string): FormRow | undefined {
    return db.prepare('SELECT * FROM forms WHERE id = ?').get(id) as FormRow | undefined
  }

  
  router.get('/', (req, res) => {
    const sql =
      req.user.role === 'respondent'
        ? "SELECT * FROM forms WHERE status = 'published' ORDER BY id DESC"
        : 'SELECT * FROM forms ORDER BY id DESC'
    const rows = db.prepare(sql).all() as FormRow[]
    res.json(rows.map(toForm))
  })

  router.get('/:id', (req, res) => {
    const row = findForm(String(req.params.id))
    if (!row || (req.user.role === 'respondent' && row.status !== 'published')) {
      res.status(404).json({ error: 'Form not found' })
      return
    }
    res.json(toForm(row))
  })

  router.post('/', staffOnly, (req, res) => {
    const title = String(req.body?.title ?? '').trim()
    const problems = checkSchema(req.body?.schema)
    if (!title) problems.unshift('Title is required')
    if (problems.length > 0) {
      res.status(400).json({ error: problems.join('; ') })
      return
    }
    const result = db
      .prepare('INSERT INTO forms (title, schema) VALUES (?, ?)')
      .run(title, JSON.stringify(req.body.schema))
    res.status(201).json(toForm(findForm(String(result.lastInsertRowid))!))
  })

  router.put('/:id', staffOnly, (req, res) => {
    const row = findForm(String(req.params.id))
    if (!row) {
      res.status(404).json({ error: 'Form not found' })
      return
    }
    if (row.status !== 'draft') {
      res.status(409).json({ error: 'Only draft forms can be edited' })
      return
    }
    const title = String(req.body?.title ?? '').trim()
    const problems = checkSchema(req.body?.schema)
    if (!title) problems.unshift('Title is required')
    if (problems.length > 0) {
      res.status(400).json({ error: problems.join('; ') })
      return
    }
    db.prepare('UPDATE forms SET title = ?, schema = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
      .run(title, JSON.stringify(req.body.schema), row.id)
    res.json(toForm(findForm(String(req.params.id))!))
  })

 
  router.post('/:id/status', staffOnly, (req, res) => {
    const row = findForm(String(req.params.id))
    if (!row) {
      res.status(404).json({ error: 'Form not found' })
      return
    }
    const next = req.body?.status
    const allowed =
      (row.status === 'draft' && next === 'published') ||
      (row.status === 'published' && next === 'closed') ||
      (row.status === 'closed' && next === 'published')
    if (!allowed) {
      res.status(409).json({ error: `Cannot change a ${row.status} form to ${next}` })
      return
    }
    if (next === 'published' && toForm(row).schema.fields.length === 0) {
      res.status(400).json({ error: 'Add at least one field before publishing' })
      return
    }
    db.prepare('UPDATE forms SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?').run(next, row.id)
    res.json(toForm(findForm(String(req.params.id))!))
  })

  router.delete('/:id', staffOnly, (req, res) => {
    const result = db.prepare("DELETE FROM forms WHERE id = ? AND status = 'draft'").run(req.params.id)
    if (result.changes === 0) {
      res.status(409).json({ error: 'Only draft forms can be deleted' })
      return
    }
    res.status(204).end()
  })

  return router
}