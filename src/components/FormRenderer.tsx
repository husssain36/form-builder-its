import {
  Box, Button, Checkbox, FormControl, FormControlLabel, FormGroup, FormHelperText, FormLabel,
  IconButton, MenuItem, Paper, Radio, RadioGroup, Stack, TextField, Typography,
} from '@mui/material'
import DeleteIcon from '@mui/icons-material/Delete'
import type { Answers, Field, FormSchema } from '../../shared/schema.ts'
import { isVisible } from '../../shared/validate.ts'

const INPUT_TYPE: Record<string, string> = {
  number: 'number',
  email: 'email',
  mobile: 'tel',
  date: 'date',
}

interface FieldInputProps {
  field: Field
  value: unknown
  error?: string
  onChange: (value: unknown) => void
}

function FieldInput({ field, value, error, onChange }: FieldInputProps) {
  const label = field.label + (field.required ? ' *' : '')

  if (field.type === 'radio') {
    return (
      <FormControl error={!!error}>
        <FormLabel>{label}</FormLabel>
        <RadioGroup value={value ?? ''} onChange={(e) => onChange(e.target.value)}>
          {field.options?.map((o) => <FormControlLabel key={o} value={o} control={<Radio />} label={o} />)}
        </RadioGroup>
        {error && <FormHelperText>{error}</FormHelperText>}
      </FormControl>
    )
  }

  if (field.type === 'checkbox') {
    const selected = Array.isArray(value) ? (value as string[]) : []
    const toggle = (option: string) =>
      onChange(selected.includes(option) ? selected.filter((s) => s !== option) : [...selected, option])
    return (
      <FormControl error={!!error} component="fieldset">
        <FormLabel component="legend">{label}</FormLabel>
        <FormGroup>
          {field.options?.map((o) => (
            <FormControlLabel
              key={o}
              control={<Checkbox checked={selected.includes(o)} onChange={() => toggle(o)} />}
              label={o}
            />
          ))}
        </FormGroup>
        {error && <FormHelperText>{error}</FormHelperText>}
      </FormControl>
    )
  }

  if (field.type === 'dropdown') {
    return (
      <TextField select label={label} value={value ?? ''} onChange={(e) => onChange(e.target.value)}
        error={!!error} helperText={error}>
        <MenuItem value="">-- Select --</MenuItem>
        {field.options?.map((o) => <MenuItem key={o} value={o}>{o}</MenuItem>)}
      </TextField>
    )
  }

  return (
    <TextField
      label={label}
      type={INPUT_TYPE[field.type] ?? 'text'}
      placeholder={field.placeholder}
      value={value ?? ''}
      onChange={(e) => onChange(e.target.value)}
      error={!!error}
      helperText={error}
      multiline={field.type === 'textarea'}
      minRows={field.type === 'textarea' ? 3 : undefined}
      slotProps={{
        inputLabel: field.type === 'date' ? { shrink: true } : undefined,
        htmlInput: field.type === 'itsId' ? { inputMode: 'numeric', maxLength: 8 } : undefined,
      }}
    />
  )
}

interface GroupInputProps {
  field: Field
  rows: Answers[]
  errors: Record<string, string>
  onChange: (rows: Answers[]) => void
}

function GroupInput({ field, rows, errors, onChange }: GroupInputProps) {
  function setCell(index: number, childId: string, value: unknown) {
    onChange(rows.map((row, i) => (i === index ? { ...row, [childId]: value } : row)))
  }

  return (
    <FormControl error={!!errors[field.id]} component="fieldset">
      <FormLabel component="legend">{field.label + (field.required ? ' *' : '')}</FormLabel>
      <Stack spacing={1} sx={{ mt: 1 }}>
        {rows.map((row, index) => (
          <Paper key={index} variant="outlined" sx={{ p: 2 }}>
            <Box sx={{ display: 'flex', alignItems: 'center', mb: 1 }}>
              <Typography variant="subtitle2" sx={{ flexGrow: 1 }}>#{index + 1}</Typography>
              <IconButton size="small" aria-label={`Remove row ${index + 1}`}
                onClick={() => onChange(rows.filter((_, i) => i !== index))}>
                <DeleteIcon fontSize="small" />
              </IconButton>
            </Box>
            <Stack spacing={2}>
              {field.fields?.map((child) => (
                <FieldInput
                  key={child.id}
                  field={child}
                  value={row[child.id]}
                  error={errors[`${field.id}.${index}.${child.id}`]}
                  onChange={(value) => setCell(index, child.id, value)}
                />
              ))}
            </Stack>
          </Paper>
        ))}
        <Box>
          <Button size="small" onClick={() => onChange([...rows, {}])}>Add {field.label}</Button>
        </Box>
      </Stack>
      {errors[field.id] && <FormHelperText>{errors[field.id]}</FormHelperText>}
    </FormControl>
  )
}

interface Props {
  schema: FormSchema
  answers: Answers
  errors: Record<string, string>
  onChange: (answers: Answers) => void
}

// Draws any form from its JSON schema. Hidden fields (showWhen not met) are not rendered.
export function FormRenderer({ schema, answers, errors, onChange }: Props) {
  return (
    <Stack spacing={3}>
      {schema.fields.filter((f) => isVisible(f, answers)).map((field) =>
        field.type === 'group' ? (
          <GroupInput
            key={field.id}
            field={field}
            rows={Array.isArray(answers[field.id]) ? (answers[field.id] as Answers[]) : []}
            errors={errors}
            onChange={(rows) => onChange({ ...answers, [field.id]: rows })}
          />
        ) : (
          <FieldInput
            key={field.id}
            field={field}
            value={answers[field.id]}
            error={errors[field.id]}
            onChange={(value) => onChange({ ...answers, [field.id]: value })}
          />
        ),
      )}
    </Stack>
  )
}