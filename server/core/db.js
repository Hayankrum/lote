import pg from 'pg'
import { databaseUrl } from './config.js'

export const pool = new pg.Pool({
  connectionString: databaseUrl,
  max: 5,
  idleTimeoutMillis: 10_000,
  connectionTimeoutMillis: 5_000,
})

let usersMigration

export function garantirTabelaUsuarios() {
  usersMigration ??= pool.query(
    `create table if not exists usuarios (
       id text primary key,
       email text not null unique,
       senha_hash text not null,
       criado_em timestamptz not null default now()
     )`
  ).then(() => undefined).catch((error) => {
    usersMigration = undefined
    throw error
  })
  return usersMigration
}

let paginasMigration

// Cada linha guarda o registro completo da página (título, ícone, blocos...)
// em JSON, além das colunas usadas para sincronização e exclusão definitiva.
export function garantirTabelaPaginas() {
  paginasMigration ??= pool.query(
    `create table if not exists paginas (
       id text primary key,
       user_id text not null,
       dados jsonb not null,
       criada_em bigint not null,
       atualizada_em bigint not null,
       deletado_em bigint,
       servidor_em bigint not null
     );
     create index if not exists paginas_user_sync on paginas (user_id, servidor_em)`
  ).then(() => undefined).catch((error) => {
    paginasMigration = undefined
    throw error
  })
  return paginasMigration
}
