export type FieldType =
  | 'text'
  | 'textarea'
  | 'number'
  | 'email'
  | 'mobile'
  | 'itsId'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'group'


export const FIELD_TYPES: { type: FieldType; label: string }[] = [
  { type: 'text', label: 'Text' },
  { type: 'textarea', label: 'Text Area' },
  { type: 'number', label: 'Number' },
  { type: 'email', label: 'Email' },
  { type: 'mobile', label: 'Mobile' },
  { type: 'itsId', label: 'ITS ID' },
  { type: 'dropdown', label: 'Dropdown' },
  { type: 'radio', label: 'Radio' },
  { type: 'checkbox', label: 'Checkbox' },
  { type: 'date', label: 'Date' },
  { type: 'group', label: 'Repeatable Group' },
]

export interface Condition {
  fieldId: string
  value: string
}

export interface Field {
  id: string
  type: FieldType
  label: string
  placeholder?: string
  required?: boolean
  options?: string[] 
  showWhen?: Condition // conditional logic
  fields?: Field[] 
}

export interface FormSchema {
  fields: Field[]
}


export type Answers = Record<string, unknown>

export type Role = 'admin' | 'designer' | 'respondent'
export type FormStatus = 'draft' | 'published' | 'closed'

export function hasOptions(type: FieldType): boolean {
  return type === 'dropdown' || type === 'radio' || type === 'checkbox'
}