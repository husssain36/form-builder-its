import {
  Alert, Box, Button, Dialog, DialogActions, DialogContent, DialogTitle, MenuItem, Paper,
  Stack, Table, TableBody, TableCell, TableHead, TableRow, TextField, Typography,
} from '@mui/material'
import { useEffect, useState } from 'react'
import { api } from '../api/client.ts'
import type { User } from '../api/types.ts'

const emptyUser = { name: '', email: '', its_id: '', role: 'respondent', password: '' }

export function UsersPage() {
  const [users, setUsers] = useState<User[]>([])
  const [search, setSearch] = useState('')
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<User | null>(null) // null = adding a new user
  const [dialogOpen, setDialogOpen] = useState(false)
  const [values, setValues] = useState(emptyUser)
  const [dialogError, setDialogError] = useState('')

  function loadUsers() {
    api<User[]>(`/users?search=${encodeURIComponent(search)}`)
      .then(setUsers)
      .catch((e: Error) => setError(e.message))
  }

  // search again shortly after the user stops typing, not on every key
  useEffect(() => {
    const timer = setTimeout(loadUsers, 300)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search])

  function openDialog(user: User | null) {
    setEditing(user)
    setValues(user ? { ...user, password: '' } : emptyUser)
    setDialogError('')
    setDialogOpen(true)
  }

  async function saveUser() {
    try {
      if (editing) await api(`/users/${editing.id}`, { method: 'PUT', body: values })
      else await api('/users', { method: 'POST', body: values })
      setDialogOpen(false)
      loadUsers()
    } catch (e) {
      setDialogError((e as Error).message)
    }
  }

  async function deleteUser(user: User) {
    if (!confirm(`Delete ${user.name}?`)) return
    try {
      await api(`/users/${user.id}`, { method: 'DELETE' })
      loadUsers()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues({ ...values, [key]: e.target.value })

  return (
    <Stack spacing={2}>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
        <Typography variant="h4" component="h1" sx={{ flexGrow: 1 }}>Users</Typography>
        <TextField
          size="small"
          label="Search name, email or ITS ID"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <Button variant="contained" onClick={() => openDialog(null)}>Add user</Button>
      </Box>

      {error && <Alert severity="error" onClose={() => setError('')}>{error}</Alert>}

      <Paper sx={{ overflowX: 'auto' }}>
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>ITS ID</TableCell>
              <TableCell>Role</TableCell>
              <TableCell />
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map((user) => (
              <TableRow key={user.id}>
                <TableCell>{user.name}</TableCell>
                <TableCell>{user.email}</TableCell>
                <TableCell>{user.its_id}</TableCell>
                <TableCell>{user.role}</TableCell>
                <TableCell align="right" sx={{ whiteSpace: 'nowrap' }}>
                  <Button size="small" onClick={() => openDialog(user)}>Edit</Button>
                  <Button size="small" color="error" onClick={() => deleteUser(user)}>Delete</Button>
                </TableCell>
              </TableRow>
            ))}
            {users.length === 0 && (
              <TableRow>
                <TableCell colSpan={5}>No users found.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </Paper>

      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} fullWidth maxWidth="xs">
        <DialogTitle>{editing ? 'Edit user' : 'Add user'}</DialogTitle>
        <DialogContent>
          <Stack spacing={2} sx={{ mt: 1 }}>
            {dialogError && <Alert severity="error">{dialogError}</Alert>}
            <TextField label="Name" value={values.name} onChange={set('name')} />
            <TextField label="Email" value={values.email} onChange={set('email')} />
            <TextField label="ITS ID" value={values.its_id} onChange={set('its_id')} />
            <TextField select label="Role" value={values.role} onChange={set('role')}>
              <MenuItem value="admin">Admin</MenuItem>
              <MenuItem value="designer">Form Designer</MenuItem>
              <MenuItem value="respondent">Respondent</MenuItem>
            </TextField>
            <TextField
              label={editing ? 'New password (leave empty to keep)' : 'Password'}
              type="password"
              value={values.password}
              onChange={set('password')}
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)}>Cancel</Button>
          <Button variant="contained" onClick={saveUser}>Save</Button>
        </DialogActions>
      </Dialog>
    </Stack>
  )
}