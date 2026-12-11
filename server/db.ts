// Opens the SQLite database file and creates the tables if they do not exist yet.
import Database from 'better-sqlite3'

export type DB = Database.Database

export function openDb(file: string): DB {
  const db = new Database(file)
  db.pragma('foreign_keys = ON')

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            INTEGER PRIMARY KEY,
      its_id        TEXT NOT NULL UNIQUE,
      name          TEXT NOT NULL,
      email         TEXT NOT NULL UNIQUE,
      role          TEXT NOT NULL CHECK (role IN ('admin', 'designer', 'respondent')),
      password_hash TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS forms (
      id         INTEGER PRIMARY KEY,
      title      TEXT NOT NULL,
      status     TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'published', 'closed')),
      schema     TEXT NOT NULL,  -- the form definition as JSON (see shared/schema.ts)
      updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id         INTEGER PRIMARY KEY,
      form_id    INTEGER NOT NULL REFERENCES forms(id) ON DELETE CASCADE,
      user_id    INTEGER REFERENCES users(id) ON DELETE SET NULL,
      data       TEXT NOT NULL,  -- the answers as JSON
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
  `)

  return db
}