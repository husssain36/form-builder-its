import type { Answers, Field, FormSchema } from './schema.ts'
import { FIELD_TYPES, hasOptions } from './schema.ts'

function isEmpty(value: unknown): boolean {
  if (value === undefined || value === null) return true
  if (typeof value === 'string') return value.trim() === ''
  if (Array.isArray(value)) return value.length === 0
  return false
}


export function isVisible(field: Field, answers: Answers): boolean {
  if (!field.showWhen) return true
  const actual = answers[field.showWhen.fieldId]
  if (Array.isArray(actual)) return actual.includes(field.showWhen.value) // checkbox
  return actual === field.showWhen.value
}


export function isValidItsId(value: string): boolean {
  return /^\d{8}$/.test(value)
}

//null check
function checkValue(field: Field, value: unknown): string | null {
  if (isEmpty(value)) {
    return field.required ? 'This field is required' : null
  }

  if (field.type === 'checkbox') {
    if (!Array.isArray(value)) return 'Invalid selection'
    for (const item of value) {
      if (!field.options?.includes(item)) return 'Invalid selection'
    }
    return null
  }

  if (typeof value !== 'string') return 'Invalid value'

  switch (field.type) {
    case 'number':
      return Number.isFinite(Number(value)) ? null : 'Enter a number'
    case 'email':
      return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) ? null : 'Enter a valid email'
    case 'mobile':
      return /^\+?\d{10,15}$/.test(value) ? null : 'Enter 10 to 15 digits'
        case 'itsId':
      return isValidItsId(value) ? null : 'ITS ID must be exactly 8 digits'
    case 'date':
      return /^\d{4}-\d{2}-\d{2}$/.test(value) ? null : 'Enter a valid date'
    case 'dropdown':
    case 'radio':
      return field.options?.includes(value) ? null : 'Invalid selection'
    default:
      return null // text, textarea
  }
}

export interface ValidationResult {
  valid: boolean
  errors: Record<string, string>
  data: Answers
}

export function validateAnswers(schema: FormSchema, answers: Answers): ValidationResult {
  const errors: Record<string, string> = {}
  const data: Answers = {}

  for (const field of schema.fields) {
    if (!isVisible(field, answers)) continue

    const value = answers[field.id]

    if (field.type === 'group') {
      const rows = Array.isArray(value) ? value : []
      if (field.required && rows.length === 0) {
        errors[field.id] = 'Add at least one entry'
      }
      const cleanRows: Answers[] = []
      rows.forEach((row: Answers, index: number) => {
        const cleanRow: Answers = {}
        for (const child of field.fields ?? []) {
          const error = checkValue(child, row?.[child.id])
          if (error) errors[`${field.id}.${index}.${child.id}`] = error
          else if (!isEmpty(row?.[child.id])) cleanRow[child.id] = row[child.id]
        }
        cleanRows.push(cleanRow)
      })
      data[field.id] = cleanRows
      continue
    }

    const error = checkValue(field, value)
    if (error) errors[field.id] = error
    else if (!isEmpty(value)) data[field.id] = value
  }

  return { valid: Object.keys(errors).length === 0, errors, data }
}

export function checkSchema(schema: FormSchema): string[] {
  const problems: string[] = []
  if (!schema || !Array.isArray(schema.fields)) return ['Form must have a fields list']

  const knownTypes = FIELD_TYPES.map((t) => t.type)
  const ids = new Set<string>()
  

  const checkFields = (fields: Field[], insideGroup: boolean) => {
    for (const field of fields) {
    const name = field.label?.trim() || 'A field without a label'
      if (!field.id || ids.has(field.id)) problems.push(`${name}: id must be unique`)
      ids.add(field.id)
      if (!field.label?.trim()) problems.push('Every field needs a label')
      if (!knownTypes.includes(field.type)) problems.push(`${name}: unknown type`)
      if (hasOptions(field.type) && !field.options?.length) problems.push(`${name}: add at least one option`)
      if (field.type === 'group') {
        if (insideGroup) problems.push(`${name}: groups cannot be nested`)
        else if (!field.fields?.length) problems.push(`${name}: group needs at least one field`)
        else checkFields(field.fields, true)
      }
    }
  }

  checkFields(schema.fields, false)
  return problems
}