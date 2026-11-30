/**
 * Pausa a execução pelo tempo informado. | Pauses execution for the given amount of time.
 *
 * Usado para esperar entre tentativas, tanto em limites de requisição (rate limits) quanto em falhas transitórias de rede.
 * | Used to wait between attempts, both for rate limits and for transient network failures.
 *
 * @param ms Tempo de espera, em milissegundos. | Wait time, in milliseconds.
 * @returns Promessa resolvida após o intervalo estipulado. | Promise resolved after the stipulated interval.
 */
export function esperar(ms: number): Promise<void> {

    return new Promise(resolve =>
        setTimeout(resolve, ms)
    );
}

/**
 * Resolve a URL pública da aplicação a partir da variável de ambiente ou dos headers de proxy (nginx).
 * Evita redirecionar para `localhost:3000` quando o Next.js roda atrás de proxy reverso.
 *
 * @param request Requisição HTTP recebida pelo Route Handler.
 * @returns Origem pública sem barra final (ex.: `https://bananaprice.com` ou `http://158.220.72.131:8080`).
 */
export function obterOriginPublico(request: Request): string {
    const envUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
    if (envUrl) return envUrl;

    const forwardedHost = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = forwardedHost || request.headers.get("host")?.split(",")[0]?.trim();

    if (host) {
        const forwardedProto = request.headers.get("x-forwarded-proto")?.split(",")[0]?.trim();
        const urlProto = new URL(request.url).protocol.replace(":", "");
        const proto = forwardedProto || urlProto || "http";
        return `${proto}://${host}`;
    }

    return new URL(request.url).origin;
}