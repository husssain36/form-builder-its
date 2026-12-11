import { Router } from 'express'
import type { Request } from 'express'
import type { Answers, FormSchema } from '../../shared/schema.ts'
import { validateAnswers } from '../../shared/validate.ts'
import { requireRole } from '../auth.ts'
import type { DB } from '../db.ts'
import type { ExportRow } from '../export.ts'
import { buildTable, toCsv, toExcel } from '../export.ts'

interface SubmissionRow {
  id: number
  form_id: number
  data: string
  created_at: string
  respondent: string | null
  respondent_its: string | null
}

const PAGE_SIZE = 10

function getFormId(req: Request): string {
  return String(req.params.formId)
}

export function submissionRoutes(db: DB) {
  const router = Router({ mergeParams: true })
  const staffOnly = requireRole('admin', 'designer')

  function findForm(id: string) {
    const row = db.prepare('SELECT id, title, status, schema FROM forms WHERE id = ?').get(id) as
      | { id: number; title: string; status: string; schema: string }
      | undefined
    if (!row) return undefined
    return { ...row, schema: JSON.parse(row.schema) as FormSchema }
  }

  function buildFilter(formId: number, req: Request) {
    let where = 's.form_id = ?'
    const params: unknown[] = [formId]

    const search = String(req.query.search ?? '').trim()
    if (search) {
      where += ' AND (u.name LIKE ? OR u.its_id LIKE ? OR s.data LIKE ?)'
      params.push(`%${search}%`, `%${search}%`, `%${search}%`)
    }
    if (req.query.from) {
      where += ' AND date(s.created_at) >= date(?)'
      params.push(String(req.query.from))
    }
    if (req.query.to) {
      where += ' AND date(s.created_at) <= date(?)'
      params.push(String(req.query.to))
    }
    return { where, params }
  }

  const SELECT = `
    SELECT s.id, s.form_id, s.data, s.created_at, u.name AS respondent, u.its_id AS respondent_its
    FROM submissions s LEFT JOIN users u ON u.id = s.user_id`

  function parse(row: SubmissionRow) {
    return { ...row, data: JSON.parse(row.data) as Answers }
  }

  // POST /api/forms/:formId/submissions  body: { answers }
  router.post('/', (req, res) => {
    const form = findForm(getFormId(req))
    if (!form || form.status !== 'published') {
      res.status(409).json({ error: 'This form is not accepting responses' })
      return
    }
    const result = validateAnswers(form.schema, req.body?.answers ?? {})
    if (!result.valid) {
      res.status(400).json({ error: 'Please fix the highlighted fields', errors: result.errors })
      return
    }
    const insert = db
      .prepare('INSERT INTO submissions (form_id, user_id, data) VALUES (?, ?, ?)')
      .run(form.id, req.user.id, JSON.stringify(result.data))
    res.status(201).json({ id: insert.lastInsertRowid })
  })

  // GET /api/forms/:formId/submissions?search=&from=&to=&page=1
  router.get('/', staffOnly, (req, res) => {
    const form = findForm(getFormId(req))
    if (!form) {
      res.status(404).json({ error: 'Form not found' })
      return
    }
    const { where, params } = buildFilter(form.id, req)
    const page = Math.max(1, Number(req.query.page) || 1)

    const countRow = db
      .prepare(`SELECT COUNT(*) AS total FROM submissions s LEFT JOIN users u ON u.id = s.user_id WHERE ${where}`)
      .get(...params) as { total: number }
    const rows = db
      .prepare(`${SELECT} WHERE ${where} ORDER BY s.id DESC LIMIT ? OFFSET ?`)
      .all(...params, PAGE_SIZE, (page - 1) * PAGE_SIZE) as SubmissionRow[]

    res.json({ total: countRow.total, page, pageSize: PAGE_SIZE, items: rows.map(parse) })
  })

  // GET /api/forms/:formId/submissions/export?format=csv|xlsx 
  router.get('/export', staffOnly, async (req, res) => {
    const form = findForm(getFormId(req))
    if (!form) {
      res.status(404).json({ error: 'Form not found' })
      return
    }
    const { where, params } = buildFilter(form.id, req)
    const rows = db.prepare(`${SELECT} WHERE ${where} ORDER BY s.id`).all(...params) as SubmissionRow[]
    const exportRows: ExportRow[] = rows.map(parse)
    const table = buildTable(form.schema, exportRows)

    if (req.query.format === 'xlsx') {
      res.attachment(`form-${form.id}-submissions.xlsx`)
      res.send(await toExcel(table))
    } else {
      res.attachment(`form-${form.id}-submissions.csv`)
      res.send(toCsv(table))
    }
  })

  // GET /api/forms/:formId/submissions/:id
  router.get('/:id', staffOnly, (req, res) => {
    const row = db
      .prepare(`${SELECT} WHERE s.id = ? AND s.form_id = ?`)
      .get(req.params.id, req.params.formId) as SubmissionRow | undefined
    if (!row) {
      res.status(404).json({ error: 'Submission not found' })
      return
    }
    res.json(parse(row))
  })

  return router
}