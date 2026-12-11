import { Box, Button, Checkbox, FormControlLabel, IconButton, MenuItem, Paper, Stack, TextField, Typography } from '@mui/material'
import DeleteIcon from '@mui/icons-material/Delete'
import type { Field, FieldType } from '../../shared/schema.ts'
import { FIELD_TYPES, hasOptions } from '../../shared/schema.ts'
import { newField, removeField, updateField } from '../state/builder.ts'

interface Props {
  field: Field
  onChange: (changes: Partial<Field>) => void
  conditionSources?: Field[]
  insideGroup?: boolean
}

export function FieldEditor({ field, onChange, conditionSources = [], insideGroup = false }: Props) {
  const source = conditionSources.find((f) => f.id === field.showWhen?.fieldId)

  return (
    <Stack spacing={2}>
      <TextField
        label="Label"
        value={field.label}
        onChange={(e) => onChange({ label: e.target.value })}
        size="small"
        required
      />

      {insideGroup && (
        <TextField
          select
          label="Type"
          size="small"
          value={field.type}
          onChange={(e) => {
            const type = e.target.value as FieldType
            onChange({ type, options: hasOptions(type) ? field.options ?? ['Option 1'] : undefined })
          }}
        >
          {FIELD_TYPES.filter((t) => t.type !== 'group').map((t) => (
            <MenuItem key={t.type} value={t.type}>{t.label}</MenuItem>
          ))}
        </TextField>
      )}

      {field.type !== 'group' && (
        <TextField
          label="Placeholder"
          value={field.placeholder ?? ''}
          onChange={(e) => onChange({ placeholder: e.target.value || undefined })}
          size="small"
        />
      )}

      {hasOptions(field.type) && (
        <TextField
          label="Options (one per line)"
          multiline
          minRows={3}
          size="small"
          value={(field.options ?? []).join('\n')}
          onChange={(e) => onChange({ options: e.target.value.split('\n') })}
        />
      )}

      <FormControlLabel
        control={<Checkbox checked={!!field.required} onChange={(e) => onChange({ required: e.target.checked })} />}
        label={field.type === 'group' ? 'At least one row required' : 'Required'}
      />

      {!insideGroup && (
        <Box sx={{ display: 'flex', gap: 1, flexWrap: 'wrap' }}>
          <TextField
            select
            label="Show this field"
            size="small"
            sx={{ minWidth: 200 }}
            value={field.showWhen?.fieldId ?? ''}
            onChange={(e) => {
              const picked = conditionSources.find((f) => f.id === e.target.value)
              onChange({ showWhen: picked ? { fieldId: picked.id, value: picked.options?.[0] ?? '' } : undefined })
            }}
          >
            <MenuItem value="">Always</MenuItem>
            {conditionSources.map((f) => (
              <MenuItem key={f.id} value={f.id}>When "{f.label || f.id}" is...</MenuItem>
            ))}
          </TextField>

          {source && field.showWhen && (
            <TextField
              select
              label="Value"
              size="small"
              sx={{ minWidth: 150 }}
              value={field.showWhen.value}
              onChange={(e) => onChange({ showWhen: { fieldId: source.id, value: e.target.value } })}
            >
              {(source.options ?? []).filter(Boolean).map((o) => (
                <MenuItem key={o} value={o}>{o}</MenuItem>
              ))}
            </TextField>
          )}
        </Box>
      )}

      {field.type === 'group' && <GroupFieldsEditor field={field} onChange={onChange} />}
    </Stack>
  )
}

function GroupFieldsEditor({ field, onChange }: Pick<Props, 'field' | 'onChange'>) {
  const children = field.fields ?? []

  return (
    <Stack spacing={1}>
      <Typography variant="subtitle2">Fields in each row</Typography>
      {children.map((child) => (
        <Paper key={child.id} variant="outlined" sx={{ p: 2 }}>
          <Box sx={{ display: 'flex', justifyContent: 'flex-end' }}>
            <IconButton
              size="small"
              aria-label="Remove field from group"
              onClick={() => onChange({ fields: removeField(children, child.id) })}
            >
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Box>
          <FieldEditor
            field={child}
            insideGroup
            onChange={(changes) => onChange({ fields: updateField(children, child.id, changes) })}
          />
        </Paper>
      ))}
      <Button size="small" onClick={() => onChange({ fields: [...children, newField('text')] })}>
        Add field to group
      </Button>
    </Stack>
  )
}