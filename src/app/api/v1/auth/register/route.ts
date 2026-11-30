import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase.ts/server";
import { supabase as supabaseAdmin } from "@/lib/supabase.ts";
import { obterOriginPublico } from "@/lib/util.ts";

/**
 * Endpoint para cadastro de nova conta por e-mail e senha (POST /api/v1/auth/register - RF02).
 * | Endpoint for registering a new account with email and password (POST /api/v1/auth/register - RF02).
 *
 * Valida o formato do nome de usuário, força unicidade e dispara fluxo de confirmação por e-mail do Supabase Auth.
 * | Validates the username format, enforces uniqueness and triggers the Supabase Auth email confirmation flow.
 *
 * @param request Requisição HTTP contendo `{ nomeUsuario, email, senha }`. | HTTP request containing `{ nomeUsuario, email, senha }`.
 * @returns Status 201 com dados do usuário e flag de confirmação, ou erro 400/409.
 *   | Status 201 with user data and confirmation flag, or a 400/409 error.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  // minúsculo para a unicidade e o login por usuário serem previsíveis
  const nomeUsuario = String(body?.nomeUsuario ?? "").trim().toLowerCase();
  const email = String(body?.email ?? "").trim().toLowerCase();
  const senha = String(body?.senha ?? "");

  if (!/^[a-z0-9_.]{3,20}$/.test(nomeUsuario)) {
    return NextResponse.json(
      { error: "Usuário deve ter de 3 a 20 caracteres: letras, números, _ ou ." },
      { status: 400 }
    );
  }
  if (!/^\S+@\S+\.\S+$/.test(email) || senha.length < 6) {
    return NextResponse.json(
      { error: "Informe um e-mail válido e senha com no mínimo 6 caracteres." },
      { status: 400 }
    );
  }

  
  const origin = obterOriginPublico(request);
  const supabase = await createClient("implicit");
  const { data, error } = await supabase.auth.signUp({
    email,
    password: senha,
    options: {
      data: { nome_usuario: nomeUsuario },
      emailRedirectTo: `${origin}/api/v1/auth/confirm`,
    },
  });
  
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }
  
  const { data: existente } = await supabaseAdmin
    .from("usuario")
    .select("id_usuario")
    .eq("nome_usuario", nomeUsuario)
    .maybeSingle();

  if (existente) {
    return NextResponse.json({ error: "Esse nome de usuário já está em uso." }, { status: 409 });
  }
  
  return NextResponse.json(
    {
      user: { id: data.user?.id, email: data.user?.email, nomeUsuario },
      needsEmailConfirmation: !data.session,
    },
    { status: 201 }
  );
}