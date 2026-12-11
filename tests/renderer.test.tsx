// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { useState } from 'react'
import { afterEach, describe, expect, it } from 'vitest'
import type { Answers, FormSchema } from '../shared/schema.ts'
import { FormRenderer } from '../src/components/FormRenderer.tsx'

afterEach(cleanup)

const schema: FormSchema = {
  fields: [
    { id: 'its', type: 'itsId', label: 'ITS ID', required: true },
    { id: 'attending', type: 'radio', label: 'Attending?', options: ['Yes', 'No'] },
    { id: 'reason', type: 'text', label: 'Reason', showWhen: { fieldId: 'attending', value: 'No' } },
    { id: 'family', type: 'group', label: 'Family', fields: [{ id: 'name', type: 'text', label: 'Name' }] },
  ],
}

// FormRenderer is controlled, so the test keeps the answers in state like FillPage does
function Harness({ errors = {} }: { errors?: Record<string, string> }) {
  const [answers, setAnswers] = useState<Answers>({})
  return <FormRenderer schema={schema} answers={answers} errors={errors} onChange={setAnswers} />
}

describe('FormRenderer', () => {
  it('shows a conditional field only when its condition is met', () => {
    render(<Harness />)
    expect(screen.queryByLabelText('Reason')).toBeNull()

    fireEvent.click(screen.getByLabelText('No'))
    expect(screen.getByLabelText('Reason')).toBeTruthy()

    fireEvent.click(screen.getByLabelText('Yes'))
    expect(screen.queryByLabelText('Reason')).toBeNull()
  })

  it('adds and removes rows of a repeatable group', () => {
    render(<Harness />)
    fireEvent.click(screen.getByText('Add Family'))
    fireEvent.click(screen.getByText('Add Family'))
    expect(screen.getAllByLabelText('Name')).toHaveLength(2)

    fireEvent.click(screen.getByLabelText('Remove row 1'))
    expect(screen.getAllByLabelText('Name')).toHaveLength(1)
  })

  it('shows the error message next to the field', () => {
    render(<Harness errors={{ its: 'ITS ID must be exactly 8 digits' }} />)
    expect(screen.getByText('ITS ID must be exactly 8 digits')).toBeTruthy()
  })
})