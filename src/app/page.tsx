'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import Nav from '../components/Nav'
import Hero from '../components/Hero'
import GameCard from '../components/GameCard'
import Footer from '../components/Footer'
import Divisor from '../components/Divisor'
import Loading from '@/components/loading'
import { BoltIcon, TagIcon } from '../components/Icons'
import type { Game } from '../mocks/games'
import { useIdioma } from '../components/contexts/IdiomaContext'

const OFERTAS_NA_HOME = 10

type JogoApi = {
  id: number
  titulo: string
  melhorPreco: number | null
  precoOriginal: number | null
  desconto: number
  loja: string | null
  capa: string | null
}

const paraCard = (j: JogoApi): Game => {
  const isGratis = j.melhorPreco === 0
  const isIndisponivel = j.melhorPreco === null

  return {
    id: j.id,
    name: j.titulo,
    store: isIndisponivel
      ? 'Indisponível'
      : (j.loja ?? (isGratis ? 'Resgatar Grátis' : 'Oferta ativa')),
    discount: isIndisponivel ? 0 : (isGratis ? 100 : j.desconto),
    originalPrice: j.precoOriginal ?? 0,
    price: j.melhorPreco,
    cover: j.capa,
  }
}

export default function HomePage() {
  const { t } = useIdioma()
  const [start, setStart] = useState(0)
  const [ofertas, setOfertas] = useState<JogoApi[]>([])
  const [jogosTurbo, setJogosTurbo] = useState<JogoApi[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  const featured: Game[] = useMemo(() => {
    return jogosTurbo.map(paraCard)
  }, [jogosTurbo])

  const visible = useMemo(() => {
    if (featured.length === 0) return []
    if (featured.length === 1) return [featured[0]]
    return [0, 1].map((o) => featured[(start + o) % featured.length])
  }, [featured, start])

  const move = (d: number) => {
    if (featured.length === 0) return
    setStart((s) => (s + d + featured.length) % featured.length)
  }

  useEffect(() => {
    const controller = new AbortController()

    const timer = setTimeout(() => {
      setCarregando(true)
      setErro(null)

      const fetchOfertas = fetch(
        `/api/v1/games?${new URLSearchParams({
          limit: String(OFERTAS_NA_HOME),
          discount: '1',
        })}`,
        {
          signal: controller.signal,
          cache: 'no-store',
        }
      ).then((res) => res.json())

      const fetchTurbo = fetch(`/api/v1/games?turbo=1&limit=6`, {
        signal: controller.signal,
        cache: 'no-store',
      })
        .then((res) => (res.ok ? res.json() : { jogos: [] }))
        .catch(() => ({ jogos: [] }))

      Promise.all([fetchOfertas, fetchTurbo])
        .then(([dataOfertas, dataTurbo]) => {
          if (dataOfertas.error) {
            throw new Error(dataOfertas.error)
          }
          setOfertas(dataOfertas.jogos ?? [])
          setJogosTurbo(Array.isArray(dataTurbo.jogos) ? dataTurbo.jogos : [])
        })
        .catch((e: Error) => {
          if (e.name !== 'AbortError') {
            setErro(e.message ?? 'Erro ao carregar os dados.')
          }
        })
        .finally(() => {
          if (!controller.signal.aborted) {
            setCarregando(false)
          }
        })
    }, 300)

    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [])

  return (
    <div className="flex min-h-screen flex-col bg-bp-bg">
      {/* Topo Fixo com a linha marrom integrada no Nav */}
      <header className="sticky top-0 z-50 w-full shrink-0">
        <Nav />
      </header>

      {/* Conteúdo Principal */}
      <main className="flex-1">
        <Hero />

        {/* Divisor Marrom Padronizado (`#3d322e`) */}
        <Divisor cor="#3d322e" className="my-2.5" />

        {/* Vitrine Turbo */}
        <section className="px-5 py-2.5">
          <div className="flex items-center justify-between p-2.5">
            <h2 className="flex items-center gap-3 font-head text-[32px] font-extrabold text-bp-primary max-[640px]:text-2xl">
              <BoltIcon /> {t.home.vitrineTurbo}
            </h2>

            <Link
              href="/jogos"
              className="inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[9px] bg-bp-primary px-4 py-[9px] text-xs font-bold text-bp-neutral transition hover:brightness-110 active:scale-95"
            >
              <BoltIcon width={12} height={16} /> {t.home.darUmTurbo}
            </Link>
          </div>

          {carregando ? (
            <Loading mensagem={t.home.carregandoDestaques} />
          ) : featured.length === 0 ? (
            <p className="py-10 text-center text-bp-muted">
              {t.home.nenhumTurbo}
            </p>
          ) : (
            <div className="flex items-center justify-center gap-[29px] p-2.5">
              {featured.length > 2 && (
                <button
                  type="button"
                  onClick={() => move(-1)}
                  aria-label="Anterior"
                  className="h-[85px] w-[52px] shrink-0 cursor-pointer bg-bp-primary transition hover:brightness-110 active:scale-95 [clip-path:polygon(100%_0,100%_100%,0_50%)]"
                />
              )}

              <div className="flex max-w-[1240px] flex-1 justify-center gap-5 max-[1100px]:flex-col max-[1100px]:items-center">
                {visible.map((g, idx) => (
                  <Link
                    key={`${g.id}-${idx}`}
                    href={`/jogos/${g.id}`}
                    className="block flex-1 max-w-[586px] w-full transition hover:brightness-110 active:scale-95"
                  >
                    <GameCard game={g} variant="wide" />
                  </Link>
                ))}
              </div>

              {featured.length > 2 && (
                <button
                  type="button"
                  onClick={() => move(1)}
                  aria-label="Próximo"
                  className="h-[85px] w-[52px] shrink-0 cursor-pointer bg-bp-primary transition hover:brightness-110 active:scale-95 [clip-path:polygon(0_0,100%_50%,0_100%)]"
                />
              )}
            </div>
          )}
        </section>

        {/* Divisor Marrom Padronizado (`#3d322e`) */}
        <Divisor cor="#3d322e" className="my-2.5" />

        {/* Ofertas do Momento */}
        <section className="px-5 py-2.5">
          <div className="flex items-center justify-between p-2.5">
            <h2 className="flex items-center gap-3 font-head text-[32px] font-extrabold text-bp-primary max-[640px]:text-2xl">
              <TagIcon /> {t.home.ofertasDoMomento}
            </h2>
          </div>

          {carregando ? (
            <Loading mensagem={t.home.carregandoOfertas} />
          ) : erro ? (
            <p role="alert" className="py-10 text-center text-red-400">
              {erro}
            </p>
          ) : ofertas.length === 0 ? (
            <p className="py-10 text-center text-bp-muted">
              {t.home.nenhumaOferta}
            </p>
          ) : (
            <div className="grid auto-rows-fr grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 justify-center gap-2.5 p-1.5 sm:p-2.5">
              {ofertas.map((j) => (
                <Link
                  key={j.id}
                  href={`/jogos/${j.id}`}
                  className="block h-full transition hover:brightness-110 active:scale-95"
                >
                  <GameCard game={paraCard(j)} />
                </Link>
              ))}
            </div>
          )}

          <div className="flex justify-end p-2.5">
            <Link
              href="/jogos"
              className="rounded-[9px] bg-bp-primary px-3 py-[5px] text-base font-bold text-bp-neutral transition hover:brightness-110 active:scale-95"
            >
              {t.home.verMais}
            </Link>
          </div>
        </section>
      </main>

      {/* Footer no final do scroll */}
      <Footer />
    </div>
  )
}