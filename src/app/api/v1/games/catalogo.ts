import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase.ts";
import { urlCapaItad } from "@/lib/itad.ts";
import { adultoPermitido } from "@/lib/adulto";
import { ehConsoleOuGiftCard } from "@/lib/hardwareGiftCard";

const LIMITE_PADRAO = 20;
const LIMITE_MAXIMO = 50;

/**
 * Converte um parâmetro da URL em número ou null se vazio/inválido.
 * | Converts a URL parameter into a number, or null if empty/invalid.
 * @param valor String vinda da searchParams. | String coming from searchParams.
 * @returns Número validado ou null. | Validated number or null.
 */
function numeroOuNull(valor: string | null): number | null {
  if (valor === null || valor.trim() === "") return null;
  const n = Number(valor);
  return Number.isFinite(n) ? n : null;
}

/**
 * Normaliza a relação com loja do Supabase (que pode vir como objeto ou array).
 * | Normalizes the store relation from Supabase (which can come as an object or an array).
 * @param rel Objeto ou array de relacionamentos. | Object or array of relations.
 * @returns Nome da loja ou null. | Store name or null.
 */
function nomeDaLoja(rel: any): string | null {
  return Array.isArray(rel) ? (rel[0]?.nome ?? null) : (rel?.nome ?? null);
}

/**
 * Realiza paginação e filtros avançados no catálogo de jogos (preço máximo, desconto mínimo, loja e busca).
 * | Performs pagination and advanced filters on the game catalog (maximum price, minimum discount, store and search).
 *
 * @param request Requisição HTTP com os parâmetros de consulta. | HTTP request with the query parameters.
 * @returns Resposta JSON com a página de jogos formatados e o totalizador.
 *   | JSON response with the page of formatted games and the total count.
 */
export async function listarCatalogo(request: Request) {
  const { searchParams } = new URL(request.url);

  const busca = (searchParams.get("search") ?? "").trim().slice(0, 100);
  const precoMax = numeroOuNull(searchParams.get("price"));
  const descontoMin = numeroOuNull(searchParams.get("discount"));
  const pagina = Math.max(1, Math.floor(numeroOuNull(searchParams.get("page")) ?? 1));
  const limite = Math.min(
    LIMITE_MAXIMO,
    Math.max(1, Math.floor(numeroOuNull(searchParams.get("limit")) ?? LIMITE_PADRAO))
  );

  // `store` aceita uma ou várias lojas separadas por vírgula, por nome ou por id
  // (ex.: ?store=Steam,GOG ou ?store=1,3). O jogo entra se tiver oferta em QUALQUER uma delas.
  let idsLojas: number[] | null = null;
  const lojasParam = (searchParams.get("store") ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);

  if (lojasParam.length > 0) {
    const resolvidos = await Promise.all(
      lojasParam.map(async (nomeOuId) => {
        if (/^\d+$/.test(nomeOuId)) return Number(nomeOuId);
        const { data: loja } = await supabase
          .from("loja")
          .select("id_loja")
          .ilike("nome", nomeOuId)
          .maybeSingle();
        return loja?.id_loja ?? null;
      })
    );

    idsLojas = Array.from(new Set(resolvidos.filter((id): id is number => id !== null)));
    // Nenhuma das lojas pedidas existe: não há o que listar
    if (idsLojas.length === 0) return NextResponse.json({ jogos: [], total: 0, pagina, limite });
  }

  const filtrando = precoMax !== null || descontoMin !== null || idsLojas !== null;
  const embed = filtrando ? "preco_jogo!inner" : "preco_jogo";

  let consulta = supabase
    .from("jogo")
    .select(
      `id_jogo, itad_id, titulo, slug, genero, ${embed} ( valor_atual, percentual_desconto, id_loja, loja ( nome ) )`,
      { count: "exact" }
    );

  if (busca) consulta = consulta.ilike("titulo", `%${busca.replace(/[\\%_]/g, "\\$&")}%`);
  if (precoMax !== null) consulta = consulta.lte("preco_jogo.valor_atual", precoMax);
  if (descontoMin !== null) consulta = consulta.gte("preco_jogo.percentual_desconto", descontoMin);
  if (idsLojas !== null) consulta = consulta.in("preco_jogo.id_loja", idsLojas);

  const verAdulto = adultoPermitido(request);
  if (!verAdulto) consulta = consulta.eq("adulto", false);

  const incluirHardware = searchParams.get("hardware") === "1";

  const de = (pagina - 1) * limite;
  // Quando hardware está oculto, busca uma folga para compensar itens removidos após a consulta e evitar buracos no grid
  const margem = incluirHardware ? 0 : 8;
  const { data, error, count } = await consulta.order("titulo").range(de, de + limite - 1 + margem);

  if (error) {
    console.error("[games catalogo]:", error);
    return NextResponse.json({ error: "Não foi possível buscar os jogos." }, { status: 500 });
  }

  const linhasValidas = ((data ?? []) as unknown as any[])
    .filter((j) => {
      if (incluirHardware) return true;
      return !ehConsoleOuGiftCard(j.titulo);
    })
    .slice(0, limite);

  const jogos = linhasValidas.map((j) => {
    const melhor = (j.preco_jogo ?? [])
      .filter((p: any) => p.valor_atual != null)
      .sort((a: any, b: any) => a.valor_atual - b.valor_atual)[0];

    const nomeLoja = nomeDaLoja(melhor?.loja);
    const temLojaValida = Boolean(nomeLoja);

    let atual = melhor ? Number(melhor.valor_atual) : null;
    const descontoBruto = Number(melhor?.percentual_desconto ?? 0);

    // REGRA DE JOGOS DESCONTINUADOS / INVÁLIDOS:
    // Se não tiver loja vinculada OU se o preço for 0 sem desconto de 100% OFF real, força como INDISPONÍVEL (null)
    if (!temLojaValida || (atual === 0 && descontoBruto < 100)) {
      atual = null;
    }

    const isGratis = atual === 0;
    const isIndisponivel = atual === null;

    const desconto = isIndisponivel ? 0 : (isGratis ? 100 : descontoBruto);

    return {
      id: j.id_jogo,
      capa: j.itad_id ? urlCapaItad(j.itad_id) : null,
      titulo: j.titulo,
      slug: j.slug,
      genero: j.genero,
      melhorPreco: atual,
      precoOriginal:
        isIndisponivel
          ? null
          : isGratis
            ? 0
            : atual !== null && descontoBruto > 0 && descontoBruto < 100
              ? Math.round((atual / (1 - descontoBruto / 100)) * 100) / 100
              : atual,
      desconto,
      loja: isIndisponivel ? null : nomeLoja,
    };
  });

  return NextResponse.json(
    { jogos, total: count ?? 0, pagina, limite },
    {
      headers: verAdulto
        ? { "Cache-Control": "private, no-store" }
        : { "Cache-Control": "public, s-maxage=300, stale-while-revalidate=600", Vary: "Cookie" },
    }
  );
}