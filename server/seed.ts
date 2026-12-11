// Fills an empty database with demo users and three sample forms.
// Runs automatically when the server starts, or by hand with: npm run seed
import bcrypt from 'bcryptjs'
import type { FormSchema } from '../shared/schema.ts'
import type { DB } from './db.ts'
import { openDb } from './db.ts'

const PASSWORD = 'Password@123'

const contactForm: FormSchema = {
  fields: [
    { id: 'name', type: 'text', label: 'Full name', required: true },
    { id: 'its', type: 'itsId', label: 'ITS ID', required: true, placeholder: '8 digits' },
    { id: 'email', type: 'email', label: 'Email', required: true },
    { id: 'mobile', type: 'mobile', label: 'Mobile' },
    { id: 'message', type: 'textarea', label: 'Message' },
  ],
}

// Conditional logic: some fields appear only for "Yes", one only for "No"
const eventForm: FormSchema = {
  fields: [
    { id: 'its', type: 'itsId', label: 'ITS ID', required: true },
    { id: 'attending', type: 'radio', label: 'Will you attend?', required: true, options: ['Yes', 'No'] },
    { id: 'guests', type: 'number', label: 'Number of guests', showWhen: { fieldId: 'attending', value: 'Yes' } },
    { id: 'meals', type: 'checkbox', label: 'Meals', options: ['Lunch', 'Dinner'], showWhen: { fieldId: 'attending', value: 'Yes' } },
    { id: 'reason', type: 'textarea', label: 'Reason for not attending', required: true, showWhen: { fieldId: 'attending', value: 'No' } },
  ],
}

// Repeatable group: the respondent adds one row per family member
const familyForm: FormSchema = {
  fields: [
    { id: 'its', type: 'itsId', label: 'Your ITS ID', required: true },
    {
      id: 'family', type: 'group', label: 'Family members', required: true,
      fields: [
        { id: 'memberName', type: 'text', label: 'Name', required: true },
        { id: 'relation', type: 'dropdown', label: 'Relation', required: true, options: ['Spouse', 'Child', 'Parent', 'Sibling'] },
        { id: 'dob', type: 'date', label: 'Date of birth' },
      ],
    },
  ],
}

export function seed(db: DB) {
  // Only seed an empty database, so restarting the server never duplicates data
  const row = db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number }
  if (row.count > 0) return

  const hash = bcrypt.hashSync(PASSWORD, 10)
  const addUser = db.prepare('INSERT INTO users (name, email, its_id, role, password_hash) VALUES (?, ?, ?, ?, ?)')
  addUser.run('Admin User', 'admin@example.com', '10000001', 'admin', hash)
  addUser.run('Form Designer', 'designer@example.com', '10000002', 'designer', hash)
  addUser.run('Respondent User', 'respondent@example.com', '10000003', 'respondent', hash)

  const addForm = db.prepare("INSERT INTO forms (title, status, schema) VALUES (?, 'published', ?)")
  addForm.run('Contact Details', JSON.stringify(contactForm))
  addForm.run('Event Registration', JSON.stringify(eventForm))
  addForm.run('Family Members', JSON.stringify(familyForm))

    const addSubmission = db.prepare(
    "INSERT INTO submissions (form_id, user_id, data, created_at) VALUES (1, 3, ?, datetime('now', ?))",
  )
  for (let i = 1; i <= 35; i++) {
    const answers = {
      name: `Demo Person ${i}`,
      its: String(20000000 + i),
      email: `person${i}@example.com`,
    }
    addSubmission.run(JSON.stringify(answers), `-${i} days`)
  }

  console.log('Database seeded with demo users and forms')
}

if (process.argv[1]?.endsWith('seed.ts')) {
  seed(openDb('data.db'))
}

