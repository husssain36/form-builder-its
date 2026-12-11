import ExcelJS from 'exceljs'
import type { Answers, Field, FormSchema } from '../shared/schema.ts'

//excel exporter function

export interface ExportRow {
  id: number
  created_at: string
  respondent: string | null
  data: Answers
}

export function safeCell(value: string): string {
  const startsLikeFormula = /^[=+\-@\t\r]/.test(value)
  const isPlainNumber = /^[+-]?\d+(\.\d+)?$/.test(value) // keep "-5" as a number
  return startsLikeFormula && !isPlainNumber ? `'${value}` : value
}

function formatAnswer(field: Field, value: unknown): string {
  if (value === undefined || value === null) return ''
  if (field.type === 'group' && Array.isArray(value)) {
    // One line per row, e.g. "Name: Ali, Relation: Child | Name: Sara, Relation: Spouse"
    return value
      .map((row: Answers) =>
        (field.fields ?? []).map((child) => `${child.label}: ${formatAnswer(child, row[child.id])}`).join(', '),
      )
      .join(' | ')
  }
  if (Array.isArray(value)) return value.join(', ')
  return String(value)
}

export function buildTable(schema: FormSchema, rows: ExportRow[]): string[][] {
  const header = ['Submission ID', 'Submitted at', 'Respondent']
  for (const field of schema.fields) header.push(field.label)

  const table = [header]
  for (const row of rows) {
    const line = [String(row.id), row.created_at, row.respondent ?? '']
    for (const field of schema.fields) line.push(formatAnswer(field, row.data[field.id]))
    table.push(line)
  }
  return table.map((line) => line.map(safeCell))
}

export function toCsv(table: string[][]): string {
  const lines = table.map((line) => line.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(','))
  return '\uFEFF' + lines.join('\r\n')
}

export async function toExcel(table: string[][]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Submissions')
  sheet.addRows(table)
  sheet.getRow(1).font = { bold: true }
  sheet.columns.forEach((column) => {
    column.width = 22
  })
  return Buffer.from(await workbook.xlsx.writeBuffer())
}