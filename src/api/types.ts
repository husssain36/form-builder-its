import type { Answers, FormSchema, FormStatus, Role } from '../../shared/schema.ts'

export interface User {
  id: number
  name: string
  email: string
  its_id: string
  role: Role
}

export interface Form {
  id: number
  title: string
  status: FormStatus
  schema: FormSchema
  updated_at: string
}

export interface Submission {
  id: number
  form_id: number
  data: Answers
  created_at: string
  respondent: string | null
  respondent_its: string | null
}

export interface SubmissionPage {
  total: number
  page: number
  pageSize: number
  items: Submission[]
}