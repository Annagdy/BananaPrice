'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import AuthShell from '../../components/AuthShell'
import AuthField from '../../components/AuthField'
import {
  AtIcon,
  LockIcon,
  EyeIcon,
  EyeOffIcon,
  ArrowRight,
  GamepadIcon,
  RestoreIcon,
  UserPlusSmall,
  SteamIcon,
} from '../../components/Icons'
import { useIdioma } from '@/components/contexts/IdiomaContext'

type Form = { nome: string; email: string; senha: string; confirma: string }
type Erros = Partial<Record<'nome' | 'email' | 'senha' | 'confirma' | 'termos', string>>

/* Calcula a força da senha.

@param s Senha digitada.
@returns 0 (vazia), 1 (fraca), 2 (média) ou 3 (forte). */
function forca(s: string): number {
  let n = 0
  if (s.length >= 8) n++
  if (/[A-Z]/.test(s) && /[a-z]/.test(s)) n++
  if (/\d/.test(s) && /[^A-Za-z0-9]/.test(s)) n++
  return s ? Math.max(n, 1) : 0
}
const rotulos = ['', 'Fraca', 'Média', 'Forte']

const checkInput =
  'mt-[3px] size-[13px] shrink-0 cursor-pointer appearance-none rounded-[2.5px] border border-[#767676] bg-white checked:border-bp-primary checked:bg-bp-primary'

export default function CadastroPage() {
  const router = useRouter()
  const { t } = useIdioma()
  const ta = t.auth
  const [f, setF] = useState<Form>({ nome: '', email: '', senha: '', confirma: '' })
  const [ver, setVer] = useState(false)
  const [termos, setTermos] = useState(false)
  const [alertas, setAlertas] = useState(true)
  const [erro, setErro] = useState<Erros>({})
  const [msg, setMsg] = useState<string | null>(null)
  const [erroGeral, setErroGeral] = useState<string | null>(null)
  const [carregando, setCarregando] = useState(false)
  const [emailCadastrado, setEmailCadastrado] = useState<string | null>(null)
  const [reenviando, setReenviando] = useState(false)
  const [avisoReenvio, setAvisoReenvio] = useState<string | null>(null)
  const [erroReenvio, setErroReenvio] = useState<string | null>(null)

  const set = (k: keyof Form) => (e: React.ChangeEvent<HTMLInputElement>) => {
    const valor = e.target.value
    setF((atual) => ({ ...atual, [k]: valor }))
  }
  const nivel = forca(f.senha)

  const enviar = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setErroGeral(null)
    setMsg(null)

    const er: Erros = {}
    if (!/^[a-zA-Z0-9_.]{3,20}$/.test(f.nome.trim()))
      er.nome = 'Use de 3 a 20 caracteres: letras, números, _ ou .'
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) er.email = 'Informe um e-mail válido'
    if (f.senha.length < 8) er.senha = 'A senha precisa ter no mínimo 8 caracteres'
    if (f.confirma !== f.senha) er.confirma = 'As senhas não coincidem'
    if (!termos) er.termos = 'Aceite os Termos de Uso e a Política de Privacidade'
    setErro(er)
    if (Object.keys(er).length) return

    setCarregando(true)
    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ nomeUsuario: f.nome, email: f.email, senha: f.senha }),
      })
      const json = await res.json().catch(() => null)

      if (!res.ok) {
        setErroGeral(json?.error ?? 'Não foi possível criar a conta.')
        return
      }

      if (json?.needsEmailConfirmation) {
        setEmailCadastrado(f.email.trim().toLowerCase())
        setMsg('Conta criada! Verifique seu e-mail para confirmar.')
      } else {
        router.push('/conta')
        router.refresh()
      }
    } catch {
      setErroGeral('Falha de conexão. Tente novamente.')
    } finally {
      setCarregando(false)
    }
  }

  const reenviarEmail = async () => {
    if (!emailCadastrado || reenviando) return
    setReenviando(true)
    setAvisoReenvio(null)
    setErroReenvio(null)

    try {
      const res = await fetch('/api/v1/auth/resend', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: emailCadastrado }),
      })
      const json = await res.json().catch(() => null)
      if (!res.ok) {
        setErroReenvio(json?.error ?? 'Não foi possível reenviar o e-mail.')
        return
      }
      setAvisoReenvio('E-mail de confirmação reenviado! Verifique sua caixa de entrada.')
    } catch {
      setErroReenvio('Falha de conexão ao reenviar o e-mail.')
    } finally {
      setReenviando(false)
    }
  }

  if (emailCadastrado) {
    return (
      <AuthShell>
        <div className="flex flex-col items-center gap-2 text-center">
          <span className="mb-1 grid size-12 place-items-center rounded-full bg-bp-input text-bp-primary">
            <AtIcon />
          </span>
          <h1 className="font-head text-2xl font-bold leading-8 tracking-[-.6px] text-bp-text">
            Confirme seu e-mail
          </h1>
          <p className="text-sm leading-6 text-bp-muted">
            Enviamos um link de confirmação para{' '}
            <strong className="break-all text-bp-text">{emailCadastrado}</strong>.
          </p>
          <p className="text-xs leading-5 text-bp-muted/80">
            Abra o link no seu e-mail para ativar sua conta. Se não encontrar, confira a caixa de spam ou lixo eletrônico.
          </p>
        </div>

        {avisoReenvio && (
          <p role="status" className="rounded-xl border border-bp-primary/30 bg-bp-primary/10 px-3 py-2 text-center text-xs text-bp-primary">
            {avisoReenvio}
          </p>
        )}
        {erroReenvio && (
          <p role="alert" className="rounded-xl border border-[#ff8a8e]/30 bg-[#ff8a8e]/10 px-3 py-2 text-center text-xs text-[#ff8a8e]">
            {erroReenvio}
          </p>
        )}

        <div className="flex flex-col gap-3 pt-2">
          <button
            type="button"
            onClick={reenviarEmail}
            disabled={reenviando}
            className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-bp-muted/40 bg-bp-input px-4 py-2.5 font-head text-sm font-bold text-bp-text transition hover:border-bp-primary hover:text-bp-primary disabled:cursor-not-allowed disabled:opacity-60"
          >
            {reenviando ? 'Reenviando...' : 'Reenviar e-mail'}
          </button>

          <Link
            href="/login"
            className="flex w-full items-center justify-center gap-1 rounded-full bg-bp-primary px-4 py-2.5 font-head text-base font-bold text-bp-on-primary shadow-md transition hover:brightness-105"
          >
            Ir para o login <ArrowRight />
          </Link>
        </div>
      </AuthShell>
    )
  }

  return (
    <AuthShell>
      <div className="flex flex-col items-center gap-1 text-center">
        <span className="mb-1 grid size-10 place-items-center rounded-full bg-bp-input text-bp-primary">
          <UserPlusSmall />
        </span>
        <h1 className="font-head text-2xl font-bold leading-8 tracking-[-.6px] text-bp-text">{ta.criarConta}</h1>
        <p className="text-sm leading-5 text-bp-muted">{ta.monitorePromocoes}</p>
      </div>

      <a
        href="/api/v1/auth/steam"
        className="flex items-center justify-center gap-2 rounded-full bg-bp-steam px-4 py-2 text-sm tracking-[.28px] text-bp-text hover:brightness-110"
      >
        <SteamIcon /> {ta.cadastrarComSteam}
      </a>

      <div className="flex items-center gap-2 text-[11px] uppercase tracking-[.55px] text-bp-muted/70 before:h-px before:flex-1 before:bg-bp-nav before:content-[''] after:h-px after:flex-1 after:bg-bp-nav after:content-['']">
        {ta.ouCadastreEmail}
      </div>

      <form className="flex flex-col gap-4" onSubmit={enviar} noValidate>
        <AuthField
          id="nome"
          label={ta.nomeCompletoOuNick}
          icon={<GamepadIcon />}
          placeholder="Ex: BananinhaGamer"
          value={f.nome}
          onChange={set('nome')}
          autoComplete="username"
          error={erro.nome}
          required
        />

        <AuthField
          id="email"
          label={ta.emailParaAlertas}
          icon={<AtIcon />}
          type="email"
          placeholder="seuemail@exemplo.com"
          value={f.email}
          onChange={set('email')}
          autoComplete="email"
          error={erro.email}
          required
        />

        <AuthField
          id="senha"
          label={ta.senhaSegura}
          icon={<LockIcon />}
          type={ver ? 'text' : 'password'}
          placeholder={ta.minimo8Char}
          value={f.senha}
          onChange={set('senha')}
          autoComplete="new-password"
          error={erro.senha}
          inputRight={
            <button
              type="button"
              onClick={() => setVer(!ver)}
              aria-label="Alternar visibilidade da senha"
              className="absolute right-4 top-1/2 grid -translate-y-1/2 cursor-pointer text-bp-muted/60"
            >
              {ver ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          }
          below={
            <div className="flex items-center gap-1 px-2 pt-1">
              <div className="flex h-1 flex-1 gap-1 overflow-hidden rounded-full bg-bp-nav">
                {[1, 2, 3].map((i) => (
                  <span
                    key={i}
                    className={`flex-1 rounded-full ${i <= nivel ? 'bg-bp-primary' : 'bg-[#3d322e]'}`}
                  />
                ))}
              </div>
              <small className="min-w-9 text-right text-[11px] tracking-[.44px] text-bp-muted/70">
                {ta.forcaRotulos[nivel] ?? rotulos[nivel]}
              </small>
            </div>
          }
        />

        <AuthField
          id="confirma"
          label={ta.confirmarSenha}
          icon={<RestoreIcon />}
          type={ver ? 'text' : 'password'}
          placeholder={ta.repitaSenha}
          value={f.confirma}
          onChange={set('confirma')}
          autoComplete="new-password"
          error={erro.confirma}
        />

        <div className="flex flex-col gap-2 pt-1">
          <label className="flex cursor-pointer items-start gap-2 text-sm leading-[17.5px] text-bp-muted">
            <input
              type="checkbox"
              checked={termos}
              onChange={(e) => setTermos(e.target.checked)}
              className={checkInput}
            />
            <span>
              {ta.concordoCom} <Link href="/termos-de-uso" className="text-bp-text underline">{ta.termosUso}</Link> e{' '}
              <Link href="/politica-de-privacidade" className="text-bp-text underline">{ta.politicaPrivacidade}</Link>
            </span>
          </label>
          {erro.termos && <span className="pl-3 text-[11px] text-[#ff8a8e]">{erro.termos}</span>}
          <label className="flex cursor-pointer items-start gap-2 text-sm leading-[17.5px] text-bp-muted">
            <input
              type="checkbox"
              checked={alertas}
              onChange={(e) => setAlertas(e.target.checked)}
              className={checkInput}
            />
            <span>{ta.alertasOfertas}</span>
          </label>
        </div>

        {erroGeral && (
          <p role="alert" className="rounded-xl border border-[#ff8a8e]/30 bg-[#ff8a8e]/10 px-3 py-2 text-center text-xs text-[#ff8a8e]">
            {erroGeral}
          </p>
        )}
        {msg && (
          <p role="status" className="rounded-xl border border-bp-primary/30 bg-bp-primary/10 px-3 py-2 text-center text-xs text-bp-primary">
            {msg}
          </p>
        )}

        <button
          type="submit"
          disabled={carregando}
          className="mt-1 flex w-full cursor-pointer items-center justify-center gap-1 rounded-full bg-bp-primary px-4 py-2 font-head text-base leading-6 text-bp-on-primary shadow-md hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {carregando ? ta.criando : <>{ta.criarConta} <ArrowRight /></>}
        </button>
      </form>

      <p className="pt-1 text-center text-sm text-bp-muted">
        {ta.jaTemConta}
        <Link href="/login" className="ml-1 text-xs tracking-[.36px] text-bp-text hover:underline">
          {ta.fazerLogin}
        </Link>
      </p>
    </AuthShell>
  )
}
