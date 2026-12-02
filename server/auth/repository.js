import { garantirTabelaUsuarios, pool } from '../core/db.js'

export function garantirUsuarios() {
  return garantirTabelaUsuarios()
}

export async function criarUsuario(usuario, senhaHash) {
  await pool.query(
    'insert into usuarios (id, email, senha_hash) values ($1, $2, $3)',
    [usuario.id, usuario.email, senhaHash]
  )
}

export async function buscarUsuarioPorEmail(email) {
  const { rows: [usuario] } = await pool.query(
    'select id, email, senha_hash from usuarios where email = $1',
    [email]
  )
  return usuario ?? null
}
