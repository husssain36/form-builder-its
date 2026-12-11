import { Alert, Box, Button, CircularProgress, IconButton, Paper, Stack, TextField, Typography } from '@mui/material'
import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward'
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward'
import DeleteIcon from '@mui/icons-material/Delete'
import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import type { Field, FieldType } from '../../shared/schema.ts'
import { FIELD_TYPES, hasOptions } from '../../shared/schema.ts'
import { api } from '../api/client.ts'
import type { Form } from '../api/types.ts'
import { FieldEditor } from '../components/FieldEditor.tsx'
import { cleanFields, moveField, newField, removeField, updateField } from '../state/builder.ts'

const typeLabel = (type: FieldType) => FIELD_TYPES.find((t) => t.type === type)?.label ?? type

export function BuilderPage() {
  const { id } = useParams() // undefined on /forms/new
  const navigate = useNavigate()
  const [title, setTitle] = useState('')
  const [fields, setFields] = useState<Field[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [loading, setLoading] = useState(!!id)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!id) return
    api<Form>(`/forms/${id}`)
      .then((form) => {
        setTitle(form.title)
        setFields(form.schema.fields)
      })
      .catch((e: Error) => setError(e.message))
      .finally(() => setLoading(false))
  }, [id])

  function addField(type: FieldType) {
    const field = newField(type)
    setFields([...fields, field])
    setSelectedId(field.id)
  }

  async function save() {
    setSaving(true)
    setError('')
    const body = { title, schema: { fields: cleanFields(fields) } }
    try {
      if (id) await api(`/forms/${id}`, { method: 'PUT', body })
      else await api('/forms', { method: 'POST', body })
      navigate('/')
    } catch (e) {
      setError((e as Error).message)
    } finally {
      setSaving(false)
    }
  }

  if (loading) return <CircularProgress />

  const selected = fields.find((f) => f.id === selectedId)

  return (
    <Stack spacing={2}>
      <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
        <TextField
          label="Form title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          sx={{ flexGrow: 1, minWidth: 240 }}
        />
        <Button onClick={() => navigate('/')}>Cancel</Button>
        <Button variant="contained" onClick={save} disabled={saving}>
          {saving ? 'Saving...' : 'Save draft'}
        </Button>
      </Box>

      {error && <Alert severity="error">{error}</Alert>}

      <Box sx={{ display: 'grid', gap: 2, gridTemplateColumns: { xs: '1fr', md: '180px 1fr 1fr' } }}>
        <Paper sx={{ p: 2 }}>
          <Typography variant="subtitle2" gutterBottom>Add a field</Typography>
          <Stack spacing={0.5}>
            {FIELD_TYPES.map((t) => (
              <Button key={t.type} size="small" variant="outlined" onClick={() => addField(t.type)}>
                {t.label}
              </Button>
            ))}
          </Stack>
        </Paper>

        <Paper sx={{ p: 2 }}>
          <Typography variant="subtitle2" gutterBottom>Fields</Typography>
          {fields.length === 0 && <Typography color="text.secondary">Pick a field type on the left.</Typography>}
          <Stack spacing={1}>
            {fields.map((field, index) => (
              <Paper
                key={field.id}
                variant="outlined"
                onClick={() => setSelectedId(field.id)}
                sx={{
                  p: 1,
                  display: 'flex',
                  alignItems: 'center',
                  cursor: 'pointer',
                  borderColor: field.id === selectedId ? 'primary.main' : undefined,
                  borderWidth: field.id === selectedId ? 2 : 1,
                }}
              >
                <Box sx={{ flexGrow: 1 }}>
                  <Typography>
                    {field.label || <em>No label</em>}
                    {field.required && ' *'}
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    {typeLabel(field.type)}
                    {field.showWhen && ' · conditional'}
                  </Typography>
                </Box>
                <IconButton size="small" aria-label="Move up" disabled={index === 0}
                  onClick={(e) => { e.stopPropagation(); setFields(moveField(fields, field.id, -1)) }}>
                  <ArrowUpwardIcon fontSize="small" />
                </IconButton>
                <IconButton size="small" aria-label="Move down" disabled={index === fields.length - 1}
                  onClick={(e) => { e.stopPropagation(); setFields(moveField(fields, field.id, 1)) }}>
                  <ArrowDownwardIcon fontSize="small" />
                </IconButton>
                <IconButton size="small" aria-label="Delete field"
                  onClick={(e) => { e.stopPropagation(); setFields(removeField(fields, field.id)) }}>
                  <DeleteIcon fontSize="small" />
                </IconButton>
              </Paper>
            ))}
          </Stack>
        </Paper>

        <Paper sx={{ p: 2 }}>
          <Typography variant="subtitle2" gutterBottom>Field settings</Typography>
          {selected ? (
            <FieldEditor
              key={selected.id}
              field={selected}
              onChange={(changes) => setFields(updateField(fields, selected.id, changes))}
              conditionSources={fields.filter((f) => f.id !== selected.id && hasOptions(f.type))}
            />
          ) : (
            <Typography color="text.secondary">Click a field to edit it.</Typography>
          )}
        </Paper>
      </Box>
    </Stack>
  )
}