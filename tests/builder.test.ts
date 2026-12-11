import { describe, expect, it } from 'vitest'
import type { Field } from '../shared/schema.ts'
import { cleanFields, moveField, newField, removeField, updateField } from '../src/state/builder.ts'

const fields: Field[] = [
  { id: 'a', type: 'radio', label: 'A', options: ['Yes', 'No'] },
  { id: 'b', type: 'text', label: 'B', showWhen: { fieldId: 'a', value: 'Yes' } },
  { id: 'c', type: 'text', label: 'C' },
]

describe('builder helpers', () => {
  it('creates fields with sensible defaults', () => {
    expect(newField('dropdown').options).toHaveLength(2)
    expect(newField('group').fields).toHaveLength(1)
    expect(newField('text').options).toBeUndefined()
  })

  it('updates one field without changing the original list', () => {
    const updated = updateField(fields, 'c', { label: 'New' })
    expect(updated[2].label).toBe('New')
    expect(fields[2].label).toBe('C')
  })

  it('moves fields up and down, and ignores moves past the ends', () => {
    expect(moveField(fields, 'c', -1).map((f) => f.id)).toEqual(['a', 'c', 'b'])
    expect(moveField(fields, 'a', 1).map((f) => f.id)).toEqual(['b', 'a', 'c'])
    expect(moveField(fields, 'a', -1)).toBe(fields)
  })

  it('removes conditions that pointed at a deleted field', () => {
    const result = removeField(fields, 'a')
    expect(result.map((f) => f.id)).toEqual(['b', 'c'])
    expect(result[0].showWhen).toBeUndefined()
  })

  it('cleans blank options before saving', () => {
    const result = cleanFields([{ id: 'd', type: 'dropdown', label: 'D', options: [' One ', '', 'Two', ''] }])
    expect(result[0].options).toEqual(['One', 'Two'])
  })
})