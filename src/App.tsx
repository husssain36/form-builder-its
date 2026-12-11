import { Navigate, Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout.tsx'
import { RequireAuth } from './components/RequireAuth.tsx'
import { FormsPage } from './pages/FormsPage.tsx'
import { LoginPage } from './pages/LoginPage.tsx'
import { UsersPage } from './pages/UsersPage.tsx'
import { BuilderPage } from './pages/BuilderPage.tsx'
import { FillPage } from './pages/FillPage.tsx'
import { SubmissionsPage } from './pages/SubmissionsPage.tsx'

function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route element={ <RequireAuth><Layout /></RequireAuth>}>
        <Route path="/" element={<FormsPage />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
        <Route path="/users" element={ <RequireAuth roles={['admin']}> <UsersPage /></RequireAuth>}/>
        <Route path="/forms/new" element={<RequireAuth roles={['admin', 'designer']}><BuilderPage /></RequireAuth>}/>
        <Route path="/forms/:id/edit" element={<RequireAuth roles={['admin', 'designer']}> <BuilderPage /></RequireAuth>} />
        <Route path="/forms/:id/fill" element={<FillPage />} />
        <Route path="/forms/:id/submissions" element={<RequireAuth roles={['admin', 'designer']}><SubmissionsPage /> </RequireAuth>}/>
    </Routes>
  )
}

export default App