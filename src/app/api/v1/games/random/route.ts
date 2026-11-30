import { NextResponse } from 'next/server'
import { supabase } from '@/lib/supabase.ts'
import { adultoPermitido } from '@/lib/adulto'

export const dynamic = 'force-dynamic'

/**
 * Retorna o ID de um jogo aleatório com capa (itad_id) e preço disponível.
 * Evita `ORDER BY random()` na tabela inteira usando contagem + offset aleatório.
 */
export async function GET(request: Request) {
  const verAdulto = adultoPermitido(request)

  let contagemQuery = supabase
    .from('preco_jogo')
    .select('id_jogo, jogo!inner(id_jogo, itad_id, adulto)', { count: 'exact', head: true })
    .not('valor_atual', 'is', null)
    .not('jogo.itad_id', 'is', null)

  if (!verAdulto) {
    contagemQuery = contagemQuery.eq('jogo.adulto', false)
  }

  const { count, error: erroContagem } = await contagemQuery

  if (erroContagem || !count || count <= 0) {
    return NextResponse.json({ error: 'Nenhum jogo disponível para sortear.' }, { status: 404 })
  }

  const offset = Math.floor(Math.random() * count)

  let sorteioQuery = supabase
    .from('preco_jogo')
    .select('id_jogo, jogo!inner(id_jogo, itad_id, adulto)')
    .not('valor_atual', 'is', null)
    .not('jogo.itad_id', 'is', null)

  if (!verAdulto) {
    sorteioQuery = sorteioQuery.eq('jogo.adulto', false)
  }

  const { data, error: erroSorteio } = await sorteioQuery.range(offset, offset).limit(1)

  if (erroSorteio || !data || data.length === 0) {
    return NextResponse.json({ error: 'Não foi possível sortear um jogo.' }, { status: 500 })
  }

  return NextResponse.json({ id: data[0].id_jogo })
}
