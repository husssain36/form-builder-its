import { NavLink, Outlet, useNavigate } from 'react-router-dom'
import { useAuth } from '../hooks/useAuth.ts'
import { AppBar, Box, Button, Container, IconButton, Toolbar, Tooltip, Typography, useColorScheme } from '@mui/material'
import DarkModeIcon from '@mui/icons-material/DarkMode'
import LightModeIcon from '@mui/icons-material/LightMode'

export function Layout() {
  const { user, logout } = useAuth()
  const navigate = useNavigate()

  const { mode, systemMode, setMode } = useColorScheme()
  const isDark = (mode === 'system' ? systemMode : mode) === 'dark'


  function handleLogout() {
    logout()
    navigate('/login')
  }

  return (
    <>
      <AppBar position="static">
        <Toolbar sx={{ gap: 1, flexWrap: 'wrap' }}>
          <Typography variant="h6" component="span" sx={{ mr: 2 }}>
            Form Builder
          </Typography>

          <Button color="inherit" component={NavLink} to="/">
            Forms
          </Button>
          {user?.role === 'admin' && (
            <Button color="inherit" component={NavLink} to="/users">
              Users
            </Button>
          )}

                    <Tooltip title={isDark ? 'Light mode' : 'Dark mode'}>
            <IconButton
              color="inherit"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              onClick={() => setMode(isDark ? 'light' : 'dark')}
            >
              {isDark ? <LightModeIcon /> : <DarkModeIcon />}
            </IconButton>
          </Tooltip>

          <Box sx={{ flexGrow: 1 }} />
          <Typography variant="body2">
            {user?.name} ({user?.role})
          </Typography>
          <Button color="inherit" onClick={handleLogout}>
            Logout
          </Button>
        </Toolbar>
      </AppBar>

      <Container component="main" maxWidth="lg" sx={{ py: 3 }}>
        <Outlet />
      </Container>
    </>
  )
}