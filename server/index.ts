import { createApp } from './app.ts'
import { openDb } from './db.ts'
import { seed } from './seed.ts'

const PORT = 4000

const db = openDb('data.db')
seed(db)

createApp(db).listen(PORT, () => {
  console.log(`API on http://localhost:${PORT}`)
})