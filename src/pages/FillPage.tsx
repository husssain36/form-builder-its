import { Alert, Box, Button, CircularProgress, Paper, Stack, Typography } from '@mui/material'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { Answers } from '../../shared/schema.ts'
import { validateAnswers } from '../../shared/validate.ts'
import { ApiError, api } from '../api/client.ts'
import type { Form } from '../api/types.ts'
import { FormRenderer } from '../components/FormRenderer.tsx'
import { useAuth } from '../hooks/useAuth.ts'

export function FillPage() {
  const { id } = useParams()
  const { user } = useAuth()
  const [form, setForm] = useState<Form | null>(null)
  const [answers, setAnswers] = useState<Answers>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [message, setMessage] = useState('')
  const [submitted, setSubmitted] = useState(false)
  const [sending, setSending] = useState(false)

  useEffect(() => {
    api<Form>(`/forms/${id}`)
      .then((f) => {
        setForm(f)
        const start: Answers = {}
        for (const field of f.schema.fields) {
          if (field.type === 'itsId' && user?.its_id) start[field.id] = user.its_id
        }
        setAnswers(start)
      })
      .catch((e: Error) => setMessage(e.message))
  }, [id, user])

  async function submit(event: React.FormEvent) {
    event.preventDefault()
    if (!form) return
    const result = validateAnswers(form.schema, answers)
    setErrors(result.errors)
    if (!result.valid) {
      setMessage('Please fix the highlighted fields')
      return
    }

    setSending(true)
    setMessage('')
    try {
      await api(`/forms/${id}/submissions`, { method: 'POST', body: { answers } })
      setSubmitted(true)
    } catch (e) {
      setMessage((e as Error).message)
      if (e instanceof ApiError) setErrors(e.fieldErrors ?? {})
    } finally {
      setSending(false)
    }
  }

  if (!form && !message) return <CircularProgress />
  if (!form) return <Alert severity="error">{message}</Alert>

  if (submitted) {
    return (
      <Paper sx={{ p: 4, maxWidth: 640, mx: 'auto', textAlign: 'center' }}>
        <Typography variant="h5" component="h1" gutterBottom>Thank you!</Typography>
        <Typography gutterBottom>Your response to "{form.title}" has been submitted.</Typography>
        <Button component={Link} to="/" sx={{ mt: 2 }}>Back to forms</Button>
      </Paper>
    )
  }

  return (
    <Paper sx={{ p: { xs: 2, sm: 4 }, maxWidth: 640, mx: 'auto' }}>
      <Typography variant="h5" component="h1" gutterBottom>{form.title}</Typography>
      <form onSubmit={submit} noValidate>
        <Stack spacing={3}>
          <FormRenderer schema={form.schema} answers={answers} errors={errors} onChange={setAnswers} />
          {message && <Alert severity="error" role="alert">{message}</Alert>}
          <Box>
            <Button type="submit" variant="contained" disabled={sending}>
              {sending ? 'Submitting...' : 'Submit'}
            </Button>
          </Box>
        </Stack>
      </form>
    </Paper>
  )
}