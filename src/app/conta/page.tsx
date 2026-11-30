'use client'

import { useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent, SVGProps } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import Nav from '../../components/Nav'
import Footer from '../../components/Footer'
import Divisor from '../../components/Divisor'
import { BellIcon, SteamIcon } from '../../components/Icons'
import { macacobanana } from '../../components/assets'
import { createClient } from '@/lib/supabase.ts/client'
import { useIdioma } from '@/components/contexts/IdiomaContext'

export default function ContaPage() {
  const router = useRouter()
  const { t } = useIdioma()
  const [salvo, setSalvo] = useState({ nome: '', email: '' })
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [carregando, setCarregando] = useState(true)
  const [aviso, setAviso] = useState<string | null>(null)
  const [notificarEmail, setNotificarEmail] = useState<boolean>(true)
  const [steamConectada, setSteamConectada] = useState<boolean>(false)

  useEffect(() => {
    const supabase = createClient()

    async function carregarDados() {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (!user) {
        router.replace('/login')
        return
      }

      setSalvo({
        nome: user.user_metadata?.nome_usuario ?? '',
        email: user.email ?? '',
      })
      setNome(user.user_metadata?.nome_usuario ?? '')
      setEmail(user.email ?? '')
      setCarregando(false)

      // Requisição para a API do Servidor (ignora RLS do cliente)
      try {
        const res = await fetch('/api/v1/conta', { cache: 'no-store' })
        if (res.ok) {
          const data = await res.json()

          if (typeof data.notificarEmail === 'boolean') {
            setNotificarEmail(data.notificarEmail)
          }

          // Ativa se a flag steamConectada ou idSteam existirem na resposta
          if (data.steamConectada || data.idSteam || data.usuario?.idSteam) {
            setSteamConectada(true)
          }
        }
      } catch {
        // silencioso
      }
    }

    carregarDados()

    const params = new URLSearchParams(window.location.search)
    if (params.get('erro') === 'steam_em_uso') {
      setAviso('Essa conta Steam já está vinculada a outro usuário.')
    } else if (params.get('steam') === 'conectado' || params.get('sucesso') === 'steam') {
      setSteamConectada(true)
      setAviso('Conta Steam conectada com sucesso!')
    } else if (params.get('email') === 'confirmado') {
      setAviso('E-mail confirmado com sucesso!')
    }
  }, [router])

  const alternarNotificarEmail = async (novoValor: boolean) => {
    setNotificarEmail(novoValor)
    try {
      await fetch('/api/v1/conta', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ notificarEmail: novoValor }),
      })
    } catch {
      // silencioso
    }
  }

  const confirmar = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setAviso(null)

    const res = await fetch('/api/v1/conta', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nomeUsuario: nome, email, notificarEmail }),
    })
    const json = await res.json().catch(() => null)

    if (!res.ok) {
      setAviso(json?.error ?? 'Não foi possível salvar.')
      return
    }
    setSalvo({ nome, email })
    setAviso(json?.aviso ?? 'Dados salvos!')
  }

  const cancelar = () => {
    setNome(salvo.nome)
    setEmail(salvo.email)
  }

  const sair = async () => {
    await createClient().auth.signOut()
    router.push('/login')
    router.refresh()
  }

  return (
    <div className="flex min-h-screen flex-col bg-bp-bg">
      <header className="sticky top-0 z-50 w-full shrink-0">
        <Nav logado />
      </header>

      <main className="flex flex-1 flex-col gap-6 px-6 py-6 max-[640px]:px-4">
        <section className="relative flex min-h-[199px] items-center overflow-hidden rounded-3xl bg-[linear-gradient(90deg,rgba(50,40,36,.9)_0%,rgba(39,29,26,.7)_50%,rgba(35,25,22,.8)_100%)] px-[70px] py-6 shadow-[0_25px_50px_-12px_rgba(0,0,0,.25)] max-[640px]:px-6">
          <div className="relative z-[1] flex max-w-[352px] flex-col gap-4">
            <h1 className="font-head text-4xl font-extrabold text-bp-primary max-[640px]:text-2xl">
              {t.conta.ola(salvo.nome)}
            </h1>
            <p className="text-2xl leading-7 text-bp-muted max-[640px]:text-base">
              {t.conta.subtitulo}
            </p>
          </div>
          <Image
            src={macacobanana}
            alt=""
            width={215}
            height={215}
            className="pointer-events-none absolute right-16 top-1/2 h-[215px] w-[215px] -translate-y-1/2 max-[900px]:hidden"
          />
        </section>

        {aviso && (
          <p role="alert" className="rounded-xl bg-bp-nav px-4 py-3 text-center text-bp-primary">
            {aviso}
          </p>
        )}

        <div className="grid grid-cols-2 items-start gap-6 max-[1000px]:grid-cols-1">
          <form
            onSubmit={confirmar}
            className="flex flex-col gap-4 rounded-3xl border-2 border-[#3d322e] bg-bp-nav p-4"
          >
            <h2 className="flex items-center gap-2.5 p-2.5 font-head text-4xl font-extrabold text-bp-primary max-[640px]:text-2xl">
              <UserIcon className="h-12 w-[42px] shrink-0 max-[640px]:h-8 max-[640px]:w-7" />
              {t.conta.dadosConta}
            </h2>

            <Divisor cor="#3d322e" className="my-2 mx-0" />

            <div className="flex flex-col gap-4 p-2.5">
              <Campo
                id="nome"
                label={t.conta.nomeUsuario}
                type="text"
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                autoComplete="username"
              />
              <Campo
                id="email"
                label={t.conta.email}
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="email"
              />
            </div>

            <Divisor cor="#3d322e" className="my-2 mx-0" />

            <div className="flex items-center gap-4 rounded-[13px] border border-[#3d322e] bg-bp-neutral p-2.5 max-[640px]:flex-wrap">
              <div className="grid shrink-0 place-items-center text-bp-primary [&>svg]:size-12">
                <SteamIcon />
              </div>
              <div className="flex flex-1 flex-col p-2.5">
                <span className="text-2xl font-bold leading-7 text-bp-muted max-[640px]:text-lg">{t.conta.steam}</span>
                <span className="text-2xl leading-7 text-bp-muted max-[640px]:text-base">
                  {t.conta.steamDesc}
                </span>
              </div>

              {steamConectada ? (
                <button
                  type="button"
                  disabled
                  className="inline-flex h-[38px] cursor-default items-center gap-1.5 rounded-[9px] bg-[#4a682d] px-4 text-xs font-bold text-bp-muted opacity-90"
                >
                  <CheckIcon className="size-4" /> {t.conta.conectado}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    window.location.href = '/api/v1/auth/steam'
                  }}
                  className="inline-flex h-[38px] cursor-pointer items-center rounded-[9px] bg-bp-primary px-4 text-xs font-bold text-bp-neutral transition hover:brightness-110 active:scale-95"
                >
                  {t.conta.conectar}
                </button>
              )}
            </div>

            <div className="flex justify-end gap-2.5 px-2.5 pb-2.5">
              <button
                type="button"
                onClick={cancelar}
                className="cursor-pointer rounded-[9px] bg-bp-primary px-4 py-[5px] text-[15px] text-bp-neutral transition hover:brightness-110 active:scale-95"
              >
                {t.conta.cancelar}
              </button>
              <button
                type="submit"
                className="cursor-pointer rounded-[9px] bg-[#4a682d] px-4 py-[5px] text-[15px] text-bp-muted transition hover:brightness-110 active:scale-95"
              >
                {t.conta.confirmar}
              </button>
            </div>
          </form>

          <div className="flex flex-col gap-6">
            <section className="flex flex-col gap-2.5 rounded-3xl border-2 border-[#3d322e] bg-bp-nav p-3">
              <h2 className="flex items-center gap-2.5 p-2.5 font-head text-4xl font-extrabold text-bp-primary max-[640px]:text-2xl">
                <BellIcon width={58} height={58} strokeWidth={1.6} />
                {t.conta.notificacoes}
              </h2>

              <Divisor cor="#3d322e" className="my-2 mx-0" />

              <label
                htmlFor="notificar-email"
                className="flex cursor-pointer items-center justify-between gap-6 rounded-[13px] border border-[#3d322e] bg-bp-neutral p-2.5"
              >
                <span className="p-2.5 text-2xl leading-7 text-bp-muted max-[640px]:text-base">
                  {t.conta.notificarEmail}
                </span>
                <input
                  id="notificar-email"
                  type="checkbox"
                  checked={notificarEmail}
                  onChange={(e: ChangeEvent<HTMLInputElement>) =>
                    alternarNotificarEmail(e.target.checked)
                  }
                  className="peer sr-only"
                />
                <span className="mr-2.5 grid size-9 shrink-0 place-items-center rounded-[9px] border-2 border-bp-primary text-bp-neutral transition peer-checked:bg-bp-primary peer-focus-visible:ring-2 peer-focus-visible:ring-bp-text [&>svg]:opacity-0 peer-checked:[&>svg]:opacity-100">
                  <CheckIcon className="size-[26px]" />
                </span>
              </label>
            </section>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={sair}
                className="inline-flex cursor-pointer items-center gap-2 rounded-[9px] bg-bp-primary px-4 py-4 text-[15px] text-bp-neutral transition hover:brightness-110 active:scale-95"
              >
                <LogoutIcon className="size-[29px]" />
                {t.conta.sair}
              </button>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  )
}

type CampoProps = {
  id: string
  label: string
  type: 'text' | 'email'
  value: string
  onChange: (e: ChangeEvent<HTMLInputElement>) => void
  autoComplete?: string
}

function Campo({ id, label, type, value, onChange, autoComplete }: CampoProps) {
  return (
    <div className="flex flex-col gap-2.5">
      <label htmlFor={id} className="text-2xl font-bold leading-7 text-bp-muted max-[640px]:text-lg">
        {label}
      </label>
      <input
        id={id}
        name={id}
        type={type}
        value={value}
        onChange={onChange}
        autoComplete={autoComplete}
        className="h-[47px] w-full rounded-[13px] border border-[#3d322e] bg-bp-neutral px-5 text-base text-white outline-none transition focus:border-bp-primary"
      />
    </div>
  )
}

type IconProps = SVGProps<SVGSVGElement>

function UserIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 42 48" fill="currentColor" className="text-bp-primary" aria-hidden="true" {...props}>
      <circle cx="21" cy="12" r="11" />
      <path d="M0 48v-5c0-9 9-14 21-14s21 5 21 14v5z" />
    </svg>
  )
}

function CheckIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={3}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M4 12.5l5 5L20 6.5" />
    </svg>
  )
}

function LogoutIcon(props: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      <path d="M9 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h4" />
      <path d="M10 12h10" />
      <path d="M16 8l4 4-4 4" />
    </svg>
  )
}