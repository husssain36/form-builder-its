import request from 'supertest'
import { beforeEach, describe, expect, it } from 'vitest'
import { createApp } from '../server/app.ts'
import { openDb } from '../server/db.ts'
import { seed } from '../server/seed.ts'

let app: ReturnType<typeof createApp>

beforeEach(() => {
  const db = openDb(':memory:')
  seed(db)
  app = createApp(db)
})

async function tokenFor(role: 'admin' | 'designer' | 'respondent') {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: `${role}@example.com`, password: 'Password@123' })
  return `Bearer ${res.body.token}`
}

describe('auth', () => {
  it('logs in with the right password and rejects a wrong one', async () => {
    const ok = await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'Password@123' })
    expect(ok.status).toBe(200)
    expect(ok.body.user.role).toBe('admin')

    const bad = await request(app).post('/api/auth/login').send({ email: 'admin@example.com', password: 'nope' })
    expect(bad.status).toBe(401)
  })

  it('needs a token for protected routes', async () => {
    expect((await request(app).get('/api/forms')).status).toBe(401)
    expect((await request(app).get('/api/forms').set('Authorization', 'Bearer junk')).status).toBe(401)
  })
})

describe('roles', () => {
  it('only lets admins manage users', async () => {
    expect((await request(app).get('/api/users').set('Authorization', await tokenFor('designer'))).status).toBe(403)
    expect((await request(app).get('/api/users').set('Authorization', await tokenFor('admin'))).status).toBe(200)
  })

  it('stops respondents from creating forms', async () => {
    const res = await request(app)
      .post('/api/forms')
      .set('Authorization', await tokenFor('respondent'))
      .send({ title: 'x', schema: { fields: [] } })
    expect(res.status).toBe(403)
  })
})

describe('users', () => {
  it('creates, searches, rejects duplicates and deletes', async () => {
    const admin = await tokenFor('admin')
    const user = { name: 'Ali', email: 'ali@example.com', its_id: '30000001', role: 'respondent', password: 'Password@123' }

    const created = await request(app).post('/api/users').set('Authorization', admin).send(user)
    expect(created.status).toBe(201)

    const search = await request(app).get('/api/users?search=30000001').set('Authorization', admin)
    expect(search.body).toHaveLength(1)

    const duplicate = await request(app).post('/api/users').set('Authorization', admin).send({ ...user, email: 'other@example.com' })
    expect(duplicate.status).toBe(409)
    expect(duplicate.body.error).toBe('This ITS ID is already used')

    const badIts = await request(app).post('/api/users').set('Authorization', admin).send({ ...user, its_id: '12' })
    expect(badIts.status).toBe(400)

    const removed = await request(app).delete(`/api/users/${created.body.id}`).set('Authorization', admin)
    expect(removed.status).toBe(204)
  })
})

describe('form lifecycle', () => {
  it('goes draft -> published -> closed, and only drafts can be edited', async () => {
    const designer = await tokenFor('designer')
    const schema = { fields: [{ id: 'its', type: 'itsId', label: 'ITS ID', required: true }] }

    const created = await request(app).post('/api/forms').set('Authorization', designer).send({ title: 'Test', schema })
    expect(created.status).toBe(201)
    expect(created.body.status).toBe('draft')
    const id = created.body.id

    // respondents cannot see drafts
    expect((await request(app).get(`/api/forms/${id}`).set('Authorization', await tokenFor('respondent'))).status).toBe(404)

    const published = await request(app).post(`/api/forms/${id}/status`).set('Authorization', designer).send({ status: 'published' })
    expect(published.body.status).toBe('published')

    const edit = await request(app).put(`/api/forms/${id}`).set('Authorization', designer).send({ title: 'Changed', schema })
    expect(edit.status).toBe(409)

    const closed = await request(app).post(`/api/forms/${id}/status`).set('Authorization', designer).send({ status: 'closed' })
    expect(closed.body.status).toBe('closed')

    const backToDraft = await request(app).post(`/api/forms/${id}/status`).set('Authorization', designer).send({ status: 'draft' })
    expect(backToDraft.status).toBe(409)
  })

  it('rejects a broken form definition', async () => {
    const res = await request(app)
      .post('/api/forms')
      .set('Authorization', await tokenFor('designer'))
      .send({ title: '', schema: { fields: [{ id: 'r', type: 'radio', label: 'R' }] } })
    expect(res.status).toBe(400)
    expect(res.body.error).toContain('Title is required')
  })
})

describe('submissions', () => {
  it('validates on the server and stores only visible, known fields', async () => {
    const respondent = await tokenFor('respondent')

    // form 2 is the seeded Event Registration form with conditional fields
    const bad = await request(app).post('/api/forms/2/submissions').set('Authorization', respondent)
      .send({ answers: { its: '12', attending: 'No' } })
    expect(bad.status).toBe(400)
    expect(bad.body.errors.its).toBe('ITS ID must be exactly 8 digits')

    const good = await request(app).post('/api/forms/2/submissions').set('Authorization', respondent)
      .send({ answers: { its: '12345678', attending: 'No', reason: 'Away', guests: '3', extra: 'x' } })
    expect(good.status).toBe(201)

    const list = await request(app).get('/api/forms/2/submissions').set('Authorization', await tokenFor('admin'))
    expect(list.body.items[0].data).toEqual({ its: '12345678', attending: 'No', reason: 'Away' })
  })

  it('pages, searches and returns one submission', async () => {
    const admin = await tokenFor('admin')

    const page4 = await request(app).get('/api/forms/1/submissions?page=4').set('Authorization', admin)
    expect(page4.body.total).toBe(35)
    expect(page4.body.items).toHaveLength(5)

    const search = await request(app).get('/api/forms/1/submissions?search=Person%2012').set('Authorization', admin)
    expect(search.body.total).toBe(1)

    const one = await request(app).get(`/api/forms/1/submissions/${search.body.items[0].id}`).set('Authorization', admin)
    expect(one.body.data.name).toBe('Demo Person 12')
  })

  it('does not accept answers for a closed form', async () => {
    const admin = await tokenFor('admin')
    await request(app).post('/api/forms/1/status').set('Authorization', admin).send({ status: 'closed' })
    const res = await request(app).post('/api/forms/1/submissions').set('Authorization', admin).send({ answers: {} })
    expect(res.status).toBe(409)
  })
})

describe('export', () => {
  it('exports CSV with formula injection neutralised, and Excel', async () => {
    const respondent = await tokenFor('respondent')
    await request(app).post('/api/forms/2/submissions').set('Authorization', respondent)
      .send({ answers: { its: '12345678', attending: 'No', reason: '=HYPERLINK("http://evil")' } })

    const admin = await tokenFor('admin')
    const csv = await request(app).get('/api/forms/2/submissions/export?format=csv').set('Authorization', admin)
    expect(csv.status).toBe(200)
    expect(csv.text).toContain(`"'=HYPERLINK(""http://evil"")"`)

    const xlsx = await request(app).get('/api/forms/2/submissions/export?format=xlsx').set('Authorization', admin)
    expect(xlsx.status).toBe(200)
    expect(xlsx.headers['content-disposition']).toContain('.xlsx')
  })
})