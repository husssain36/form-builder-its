import { describe, expect, it } from 'vitest'
import type { FormSchema } from '../shared/schema.ts'
import { checkSchema, isValidItsId, validateAnswers } from '../shared/validate.ts'

const eventForm: FormSchema = {
  fields: [
    { id: 'its', type: 'itsId', label: 'ITS ID', required: true },
    { id: 'attending', type: 'radio', label: 'Attending?', required: true, options: ['Yes', 'No'] },
    { id: 'reason', type: 'text', label: 'Reason', required: true, showWhen: { fieldId: 'attending', value: 'No' } },
    { id: 'meals', type: 'checkbox', label: 'Meals', options: ['Lunch', 'Dinner'] },
    { id: 'email', type: 'email', label: 'Email' },
    { id: 'mobile', type: 'mobile', label: 'Mobile' },
    { id: 'guests', type: 'number', label: 'Guests' },
    { id: 'day', type: 'date', label: 'Day' },
  ],
}

describe('isValidItsId', () => {
  it('accepts exactly 8 digits only', () => {
    expect(isValidItsId('12345678')).toBe(true)
    expect(isValidItsId('1234567')).toBe(false)
    expect(isValidItsId('123456789')).toBe(false)
    expect(isValidItsId('1234567a')).toBe(false)
  })
})

describe('validateAnswers', () => {
  it('reports required fields and a short ITS ID', () => {
    const result = validateAnswers(eventForm, { its: '123' })
    expect(result.valid).toBe(false)
    expect(result.errors.its).toBe('ITS ID must be exactly 8 digits')
    expect(result.errors.attending).toBe('This field is required')
  })

  it('skips a hidden field and drops its value', () => {
    // "reason" is only shown when attending = No
    const result = validateAnswers(eventForm, { its: '12345678', attending: 'Yes', reason: 'should be dropped' })
    expect(result.valid).toBe(true)
    expect(result.data.reason).toBeUndefined()
  })

  it('requires a field once its condition is met', () => {
    const result = validateAnswers(eventForm, { its: '12345678', attending: 'No' })
    expect(result.errors.reason).toBe('This field is required')
  })

  it('drops keys that are not in the form', () => {
    const result = validateAnswers(eventForm, { its: '12345678', attending: 'Yes', hacker: 'x' })
    expect(result.data).toEqual({ its: '12345678', attending: 'Yes' })
  })

  it('checks email, mobile, number, date and options', () => {
    const result = validateAnswers(eventForm, {
      its: '12345678',
      attending: 'Maybe',
      meals: ['Breakfast'],
      email: 'not-an-email',
      mobile: '12',
      guests: 'abc',
      day: '09/12/2026',
    })
    expect(result.errors).toEqual({
      attending: 'Invalid selection',
      meals: 'Invalid selection',
      email: 'Enter a valid email',
      mobile: 'Enter 10 to 15 digits',
      guests: 'Enter a number',
      day: 'Enter a valid date',
    })
  })

  it('validates each row of a repeatable group', () => {
    const familyForm: FormSchema = {
      fields: [
        {
          id: 'family', type: 'group', label: 'Family', required: true,
          fields: [{ id: 'name', type: 'text', label: 'Name', required: true }],
        },
      ],
    }
    expect(validateAnswers(familyForm, {}).errors.family).toBe('Add at least one entry')

    const result = validateAnswers(familyForm, { family: [{ name: 'Ali' }, { name: '' }] })
    expect(result.errors).toEqual({ 'family.1.name': 'This field is required' })
  })
})

describe('checkSchema', () => {
  it('accepts a correct form', () => {
    expect(checkSchema(eventForm)).toEqual([])
  })

  it('finds missing labels, missing options and nested groups', () => {
    const problems = checkSchema({
      fields: [
        { id: 'a', type: 'text', label: '' },
        { id: 'b', type: 'radio', label: 'Pick one' },
        {
          id: 'g', type: 'group', label: 'Outer',
          fields: [{ id: 'inner', type: 'group', label: 'Inner', fields: [] }],
        },
      ],
    })
    expect(problems).toContain('Every field needs a label')
    expect(problems).toContain('Pick one: add at least one option')
    expect(problems).toContain('Inner: groups cannot be nested')
  })

  it('finds duplicate ids', () => {
    const problems = checkSchema({
      fields: [
        { id: 'x', type: 'text', label: 'One' },
        { id: 'x', type: 'text', label: 'Two' },
      ],
    })
    expect(problems).toContain('Two: id must be unique')
  })
})