import { Box, Stack, Table, TableBody, TableCell, TableHead, TableRow, Typography } from '@mui/material'
import type { Answers, Field, FormSchema } from '../../shared/schema.ts'

function showValue(value: unknown): string {
  if (value === undefined || value === null || value === '') return '—'
  if (Array.isArray(value)) return value.join(', ')
  return String(value)
}

export function SubmissionView({ schema, data }: { schema: FormSchema; data: Answers }) {
  return (
    <Stack spacing={2}>
      {schema.fields.map((field: Field) => (
        <Box key={field.id}>
          <Typography variant="caption" color="text.secondary">{field.label}</Typography>
          {field.type === 'group' ? (
            <Table size="small">
              <TableHead>
                <TableRow>
                  {field.fields?.map((c) => <TableCell key={c.id}>{c.label}</TableCell>)}
                </TableRow>
              </TableHead>
              <TableBody>
                {((data[field.id] as Answers[] | undefined) ?? []).map((row, i) => (
                  <TableRow key={i}>
                    {field.fields?.map((c) => <TableCell key={c.id}>{showValue(row[c.id])}</TableCell>)}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          ) : (
            <Typography sx={{ whiteSpace: 'pre-wrap' }}>{showValue(data[field.id])}</Typography>
          )}
        </Box>
      ))}
    </Stack>
  )
}