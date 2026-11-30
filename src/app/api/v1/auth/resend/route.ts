import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase.ts/server";
import { obterOriginPublico } from "@/lib/util.ts";

/**
 * Endpoint para reenvio do e-mail de confirmação de cadastro (POST /api/v1/auth/resend).
 *
 * @param request Requisição HTTP contendo `{ email }`.
 * @returns Status 200 em caso de sucesso, ou erro 400.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);
  const email = String(body?.email ?? "").trim().toLowerCase();

  if (!/^\S+@\S+\.\S+$/.test(email)) {
    return NextResponse.json({ error: "Informe um e-mail válido." }, { status: 400 });
  }

  const origin = obterOriginPublico(request);
  const supabase = await createClient("implicit");

  const { error } = await supabase.auth.resend({
    type: "signup",
    email,
    options: {
      emailRedirectTo: `${origin}/api/v1/auth/confirm`,
    },
  });

  if (error) {
    return NextResponse.json(
      { error: "Não foi possível reenviar o e-mail agora. Aguarde alguns instantes e tente novamente." },
      { status: 400 }
    );
  }

  return NextResponse.json({ ok: true });
}
