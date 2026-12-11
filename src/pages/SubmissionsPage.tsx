import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, Paper, Stack, Table,
  TableBody, TableCell, TableHead, TablePagination, TableRow, TextField, Typography,
} from '@mui/material'
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { api, downloadFile } from '../api/client.ts'
import type { Form, Submission, SubmissionPage } from '../api/types.ts'
import { SubmissionView } from '../components/SubmissionView.tsx'

const localTime = (utc: string) => new Date(utc.replace(' ', 'T') + 'Z').toLocaleString()

export function SubmissionsPage() {
  const { id } = useParams()
  const [form, setForm] = useState<Form | null>(null)
  const [result, setResult] = useState<SubmissionPage | null>(null)
  const [search, setSearch] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [page, setPage] = useState(1)
  const [error, setError] = useState('')
  const [viewing, setViewing] = useState<Submission | null>(null)

  useEffect(() => {
    api<Form>(`/forms/${id}`).then(setForm).catch((e: Error) => setError(e.message))
  }, [id])

  const filters = new URLSearchParams({ search, from, to }).toString()

  useEffect(() => {
    const timer = setTimeout(() => {
      api<SubmissionPage>(`/forms/${id}/submissions?${filters}&page=${page}`)
        .then(setResult)
        .catch((e: Error) => setError(e.message))
    }, 300)
    return () => clearTimeout(timer)
  }, [id, filters, page])

  async function openSubmission(submissionId: number) {
    try {
      setViewing(await api<Submission>(`/forms/${id}/submissions/${submissionId}`))
    } catch (e) {
      setError((e as Error).message)
    }
  }

  function download(format: 'csv' | 'xlsx') {
    downloadFile(`/forms/${id}/submissions/export?${filters}&format=${format}`, `submissions-${id}.${format}`)
      .catch((e: Error) => setError(e.message))
  }

  // any filter change starts again from page 1
  function changeFilter(setter: (v: string) => void) {
    return (e: React.ChangeEvent<HTMLInputElement>) => {
      setter(e.target.value)
      setPage(1)
    }
  }

  return (
    <Stack spacing={2}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
        <Typography variant="h4" component="h1" sx={{ flexGrow: 1 }}>
          {form?.title ?? 'Submissions'}
        </Typography>
        <Button variant="outlined" onClick={() => download('csv')}>Export CSV</Button>
        <Button variant="outlined" onClick={() => download('xlsx')}>Export Excel</Button>
      </Box>

      <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap' }}>
        <TextField size="small" label="Search" value={search} onChange={changeFilter(setSearch)}
          placeholder="Name, ITS ID or any answer" sx={{ minWidth: 260 }} />
        <TextField size="small" label="From" type="date" value={from} onChange={changeFilter(setFrom)}
          slotProps={{ inputLabel: { shrink: true } }} />
        <TextField size="small" label="To" type="date" value={to} onChange={changeFilter(setTo)}
          slotProps={{ inputLabel: { shrink: true } }} />
      </Box>

      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}

      <Paper sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>#</TableCell>
              <TableCell>Submitted at</TableCell>
              <TableCell>Respondent</TableCell>
              <TableCell>ITS ID</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {result?.items.map((s) => (
              <TableRow key={s.id} hover>
                <TableCell>{s.id}</TableCell>
                <TableCell>{localTime(s.created_at)}</TableCell>
                <TableCell>{s.respondent ?? '(deleted user)'}</TableCell>
                <TableCell>{s.respondent_its ?? ''}</TableCell>
                <TableCell align="right">
                  <Button size="small" onClick={() => openSubmission(s.id)}>View</Button>
                </TableCell>
              </TableRow>
            ))}
            {result?.items.length === 0 && (
              <TableRow>
                <TableCell colSpan={5}>No submissions match.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        {result && (
          <TablePagination
            component="div"
            count={result.total}
            page={page - 1} // MUI counts pages from 0, our API from 1
            rowsPerPage={result.pageSize}
            rowsPerPageOptions={[]}
            onPageChange={(_, newPage) => setPage(newPage + 1)}
          />
        )}
      </Paper>

      <Dialog open={!!viewing} onClose={() => setViewing(null)} fullWidth maxWidth="sm">
        <DialogTitle>
          Submission #{viewing?.id}
          <Typography variant="body2" color="text.secondary">
            {viewing?.respondent} · {viewing && localTime(viewing.created_at)}
          </Typography>
        </DialogTitle>
        <DialogContent dividers>
          {viewing && form && <SubmissionView schema={form.schema} data={viewing.data} />}
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setViewing(null)}>Close</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}