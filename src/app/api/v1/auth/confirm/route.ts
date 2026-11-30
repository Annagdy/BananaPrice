import { NextResponse } from "next/server";
import { type EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase.ts/server";
import { obterOriginPublico } from "@/lib/util.ts";

/**
 * Endpoint de confirmação de e-mail (GET /api/v1/auth/confirm). | Email confirmation endpoint (GET /api/v1/auth/confirm).
 *
 * Recebe o código temporário ou token_hash enviado pelo Supabase Auth e o troca pela sessão ativa do usuário.
 * | Receives the temporary code or token_hash sent by Supabase Auth and exchanges it for the user's active session.
 *
 * @param request Requisição HTTP contendo `code` ou `token_hash` + `type`.
 * @returns Redirecionamento para a página de perfil em caso de sucesso ou para `/confirmar-email` com o motivo do erro.
 */
export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const origin = obterOriginPublico(request);

  const errorCode = searchParams.get("error_code");
  const errorParam = searchParams.get("error");
  if (errorCode || errorParam) {
    const motivo = errorCode === "otp_expired" ? "expirado" : "invalido";
    return NextResponse.redirect(`${origin}/confirmar-email?erro=${motivo}`);
  }

  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();

  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return NextResponse.redirect(`${origin}/conta?email=confirmado`);

    const msg = error.message?.toLowerCase() ?? "";
    const motivo =
      msg.includes("code verifier") || msg.includes("pkce")
        ? "outro_dispositivo"
        : msg.includes("expired") || error.code === "otp_expired"
          ? "expirado"
          : "invalido";
    return NextResponse.redirect(`${origin}/confirmar-email?erro=${motivo}`);
  } else if (tokenHash && type) {
    const { error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    if (!error) return NextResponse.redirect(`${origin}/conta?email=confirmado`);

    const msg = error.message?.toLowerCase() ?? "";
    const motivo =
      msg.includes("expired") || error.code === "otp_expired" ? "expirado" : "invalido";
    return NextResponse.redirect(`${origin}/confirmar-email?erro=${motivo}`);
  }

  return NextResponse.redirect(`${origin}/confirmar-email?erro=invalido`);
}