import { Alert, Box, Button, Chip, CircularProgress, Paper, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../api/client.ts'
import type { Form } from '../api/types.ts'
import { useAuth } from '../hooks/useAuth.ts'

const STATUS_COLOR = { draft: 'default', published: 'success', closed: 'warning' } as const

export function FormsPage() {
  const { user } = useAuth()
  const isStaff = user?.role === 'admin' || user?.role === 'designer'
  const [forms, setForms] = useState<Form[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  function loadForms() {
    api<Form[]>('/forms')
      .then(setForms)
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }

  useEffect(loadForms, [])

  async function changeStatus(form: Form, status: 'published' | 'closed') {
    try {
      await api(`/forms/${form.id}/status`, { method: 'POST', body: { status } })
      loadForms()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  async function deleteForm(form: Form) {
    if (!confirm(`Delete "${form.title}"?`)) return
    try {
      await api(`/forms/${form.id}`, { method: 'DELETE' })
      loadForms()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  if (loading) return <CircularProgress />

  return (
    <Stack spacing={2}>
      <Box sx={{ display: 'flex', alignItems: 'center' }}>
        <Typography variant="h4" component="h1" sx={{ flexGrow: 1 }}>
          Forms
        </Typography>
        {isStaff && (
          <Button variant="contained" component={Link} to="/forms/new">
            New form
          </Button>
        )}
      </Box>

      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}
      {forms.length === 0 && <Typography>No forms yet.</Typography>}

      {forms.map((form) => (
        <Paper key={form.id} sx={{ p: 2, display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
          <Typography sx={{ flexGrow: 1 }}>{form.title}</Typography>
          {isStaff && <Chip label={form.status} color={STATUS_COLOR[form.status]} size="small" />}

          {!isStaff && (
            <Button variant="contained" size="small" component={Link} to={`/forms/${form.id}/fill`}>
              Fill
            </Button>
          )}

          {isStaff && form.status === 'draft' && (
            <>
              <Button size="small" component={Link} to={`/forms/${form.id}/edit`}>Edit</Button>
              <Button size="small" onClick={() => changeStatus(form, 'published')}>Publish</Button>
              <Button size="small" color="error" onClick={() => deleteForm(form)}>Delete</Button>
            </>
          )}
          {isStaff && form.status === 'published' && (
            <Button size="small" onClick={() => changeStatus(form, 'closed')}>Close</Button>
          )}
          {isStaff && form.status === 'closed' && (
            <Button size="small" onClick={() => changeStatus(form, 'published')}>Reopen</Button>
          )}
          {isStaff && form.status !== 'draft' && (
            <Button size="small" component={Link} to={`/forms/${form.id}/submissions`}>Submissions</Button>
          )}
        </Paper>
      ))}
    </Stack>
  )
}