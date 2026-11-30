import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase.ts/server";
import { supabase as supabaseAdmin } from "@/lib/supabase.ts";

const ERRO_CREDENCIAIS = { error: "E-mail/usuário ou senha inválidos." };

/**
 * Endpoint de autenticação e login de usuários (POST /api/v1/auth/login - RF03).
 * | User authentication and login endpoint (POST /api/v1/auth/login - RF03).
 *
 * Suporta autenticação tanto via e-mail quanto via nome de usuário (`nome_usuario`).
 * Define os cookies seguros de sessão no navegador via Supabase SSR.
 * | Supports authentication via both email and username (`nome_usuario`). Sets the secure session cookies in the browser via Supabase
 *   SSR.
 *
 * @param request Requisição HTTP com `{ login, senha }`. | HTTP request with `{ login, senha }`.
 * @returns Status 200 `{ user }` ou 401 com erro genérico de credenciais.
 *   | Status 200 `{ user }` or 401 with a generic credentials error.
 */
export async function POST(request: Request) {
  const body = await request.json().catch(() => null);

  const login = String(body?.login ?? "").trim().toLowerCase();
  const senha = String(body?.senha ?? "");

  if (!login || !senha) {
    return NextResponse.json({ error: "Informe e-mail (ou usuário) e senha." }, { status: 400 });
  }

  let email = login;

  if (!login.includes("@")) {
    const { data: usuario } = await supabaseAdmin
      .from("usuario")
      .select("email")
      .eq("nome_usuario", login)
      .maybeSingle();

    if (!usuario?.email) {
      return NextResponse.json(ERRO_CREDENCIAIS, { status: 401 });
    }
    email = usuario.email;
  }

  const supabase = await createClient(); // client com cookies
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: senha });

  if (error) {
    const msg = error.message?.toLowerCase() ?? "";
    if (error.code === "email_not_confirmed" || msg.includes("email not confirmed")) {
      return NextResponse.json(
        { error: "Seu e-mail ainda não foi confirmado. Verifique sua caixa de entrada ou reenvie o link." },
        { status: 403 }
      );
    }
    return NextResponse.json(ERRO_CREDENCIAIS, { status: 401 });
  }

  return NextResponse.json({ user: { id: data.user.id, email: data.user.email } });
}