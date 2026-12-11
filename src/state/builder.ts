import type { Field, FieldType } from '../../shared/schema.ts'
import { hasOptions } from '../../shared/schema.ts'

export function newField(type: FieldType): Field {
  const id = `${type}_${Math.random().toString(36).slice(2, 7)}`
  const field: Field = { id, type, label: '' }
  if (hasOptions(type)) field.options = ['Option 1', 'Option 2']
  if (type === 'group') field.fields = [{ id: `text_${Math.random().toString(36).slice(2, 7)}`, type: 'text', label: 'Name' }]
  return field
}

export function updateField(fields: Field[], id: string, changes: Partial<Field>): Field[] {
  return fields.map((f) => (f.id === id ? { ...f, ...changes } : f))
}

export function removeField(fields: Field[], id: string): Field[] {
  return fields
    .filter((f) => f.id !== id)
    .map((f) => (f.showWhen?.fieldId === id ? { ...f, showWhen: undefined } : f))
}

export function moveField(fields: Field[], id: string, direction: -1 | 1): Field[] {
  const index = fields.findIndex((f) => f.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= fields.length) return fields
  const copy = [...fields]
  const temp = copy[index]
  copy[index] = copy[target]
  copy[target] = temp
  return copy
}

export function cleanFields(fields: Field[]): Field[] {
  return fields.map((f) => ({
    ...f,
    options: f.options?.map((o) => o.trim()).filter(Boolean),
    fields: f.fields ? cleanFields(f.fields) : undefined,
  }))
}