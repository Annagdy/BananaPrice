'use client'

import { Suspense, useState } from 'react'
import Link from 'next/link'
import { useSearchParams } from 'next/navigation'
import AuthShell from '../../components/AuthShell'
import AuthField from '../../components/AuthField'
import { AtIcon, ArrowRight } from '../../components/Icons'

function ConteudoConfirmarEmail() {
  const searchParams = useSearchParams()
  const erro = searchParams.get('erro')
  const expirado = erro === 'expirado'
  const outroDispositivo = erro === 'outro_dispositivo'

  const [email, setEmail] = useState('')
  const [reenviando, setReenviando] = useState(false)
  const [aviso, setAviso] = useState<string | null>(null)
  const [erroEnvio, setErroEnvio] = useState<string | null>(null)

  const reenviar = async (e: React.FormEvent) => {
    e.preventDefault()
    if (reenviando) return
    setAviso(null)
    setErroEnvio(null)
    setReenviando(true)

    try {
      const res = await fetch('/api/v1/auth/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        setErroEnvio(json?.error ?? 'Não foi possível reenviar o e-mail.')
        return
      }
      setAviso('Novo link enviado! Verifique sua caixa de entrada e a pasta de spam.')
    } catch {
      setErroEnvio('Falha de conexão. Tente novamente.')
    } finally {
      setReenviando(false)
    }
  }

  return (
    <AuthShell>
      <div className="flex flex-col items-center gap-2 text-center">
        <span className="mb-1 grid size-12 place-items-center rounded-full bg-bp-input text-bp-primary">
          <AtIcon />
        </span>
        <h1 className="font-head text-2xl font-bold leading-8 tracking-[-.6px] text-bp-text">
          {outroDispositivo
            ? 'Link aberto em outro navegador ou dispositivo'
            : expirado
              ? 'Link expirado ou já utilizado'
              : 'Não foi possível confirmar o e-mail'}
        </h1>
        <p className="text-sm leading-6 text-bp-muted">
          {outroDispositivo
            ? 'Por segurança, o link automático só cria sessão no mesmo navegador onde você fez o cadastro. Se sua conta já foi confirmada, faça login abaixo — ou peça um novo link.'
            : expirado
              ? 'O link de confirmação expirou ou já foi aberto anteriormente. Se sua conta já foi confirmada, tente fazer login ou peça um novo link abaixo.'
              : 'O link de confirmação é inválido. Peça um novo e-mail de confirmação abaixo ou tente fazer login.'}
        </p>
      </div>

      <form onSubmit={reenviar} className="flex flex-col gap-3">
        <AuthField
          id="email-reenvio"
          label="Seu e-mail cadastrado"
          icon={<AtIcon />}
          type="email"
          placeholder="seuemail@exemplo.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          autoComplete="email"
          required
        />

        {aviso && (
          <p role="status" className="rounded-xl border border-bp-primary/30 bg-bp-primary/10 px-3 py-2 text-center text-xs text-bp-primary">
            {aviso}
          </p>
        )}
        {erroEnvio && (
          <p role="alert" className="rounded-xl border border-[#ff8a8e]/30 bg-[#ff8a8e]/10 px-3 py-2 text-center text-xs text-[#ff8a8e]">
            {erroEnvio}
          </p>
        )}

        <button
          type="submit"
          disabled={reenviando}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-bp-muted/40 bg-bp-input px-4 py-2.5 font-head text-sm font-bold text-bp-text transition hover:border-bp-primary hover:text-bp-primary disabled:cursor-not-allowed disabled:opacity-60"
        >
          {reenviando ? 'Reenviando...' : 'Reenviar e-mail de confirmação'}
        </button>
      </form>

      <Link
        href="/login"
        className="flex w-full items-center justify-center gap-1 rounded-full bg-bp-primary px-4 py-2.5 font-head text-base font-bold text-bp-on-primary shadow-md transition hover:brightness-105"
      >
        Ir para o login <ArrowRight />
      </Link>
    </AuthShell>
  )
}

export default function ConfirmarEmailPage() {
  return (
    <Suspense>
      <ConteudoConfirmarEmail />
    </Suspense>
  )
}
