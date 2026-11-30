'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useIdioma } from '@/components/contexts/IdiomaContext'
import { tema } from '../../../mocks/tema'
import BotoesJogo, { DlcJogo } from './BotoesJogo'
import HistoricoPrecos from '../../../components/HistoricoPrecos'

type Oferta = {
  idLoja: number
  loja: string | null
  preco: number
  precoOriginal: number
  desconto: number
  url: string | null
}

type Props = {
  jogo: { id: number; itad_id?: string | number; itadId?: string | number; titulo: string; genero: string | null }
  capaFinal: any
  melhorOferta: Oferta | null
  ofertas: Oferta[]
  menorPrecoHistorico: { valor: number; data: string } | null
  dlcs: DlcJogo[]
  historicoPrecos: Array<{ loja: string; data: string; valor: number }>
}

const LINK_EXTERNO = {
  target: '_blank',
  rel: 'noopener noreferrer sponsored',
} as const

export default function DetalhesJogoClient({
  jogo,
  capaFinal,
  melhorOferta,
  ofertas,
  menorPrecoHistorico,
  dlcs,
  historicoPrecos,
}: Props) {
  const { t, formatarMoeda, idioma } = useIdioma()
  const tj = t.jogoDetalhe

  const listaDoJogo = [
    { label: tj.categoria, value: jogo.genero ?? tj.naoInformada },
    { label: tj.melhorPreco, value: melhorOferta ? formatarMoeda(melhorOferta.preco) : t.card.semOferta },
    {
      label: tj.lojaAtual,
      value: melhorOferta?.loja ?? t.card.indisponivel,
    },
    {
      label: tj.historicoMinimo,
      value: menorPrecoHistorico ? formatarMoeda(menorPrecoHistorico.valor) : tj.semRegistro,
    },
  ].filter((item) => item.value && item.value !== t.card.semOferta)

  return (
    <main className="flex flex-1 flex-col items-center gap-6 overflow-x-hidden px-3 py-6 sm:px-5 sm:py-10">
      <div className="relative flex w-full max-w-[1200px] min-w-0 flex-col gap-4">
        <BotoesJogo idJogo={jogo.id} dlcs={dlcs} />
        <section
          className="w-full max-w-[1200px] min-w-0 rounded-2xl p-3.5 shadow-[0_25px_50px_-12px_rgba(0,0,0,.25)] sm:rounded-3xl sm:p-6"
          style={{ background: tema.painel }}
        >
          <div className="grid min-w-0 gap-6 lg:grid-cols-[1.35fr_0.95fr]">
            <div className="min-w-0 space-y-6">
              <div className="min-w-0 rounded-[20px] bg-bp-neutral/70 p-3 sm:p-4">
                <div className="relative aspect-[16/9] w-full max-w-full overflow-hidden rounded-[15px] bg-[#111]">
                  <Image
                    src={capaFinal}
                    alt={jogo.titulo}
                    fill
                    sizes="(max-width: 900px) 100vw, 600px"
                    className="object-cover"
                    unoptimized={Boolean(capaFinal)}
                  />
                </div>

                <div className="mt-5 flex min-w-0 flex-col gap-3">
                  <div className="flex min-w-0 flex-wrap items-center justify-between gap-2">
                    <h1 className="min-w-0 max-w-full [overflow-wrap:anywhere] font-head text-2xl font-extrabold text-bp-primary sm:text-3xl">
                      {jogo.titulo}
                    </h1>
                    {jogo.genero && (
                      <span className="max-w-full [overflow-wrap:anywhere] rounded-full border border-bp-muted/40 px-2.5 py-1 text-[11px] uppercase tracking-[.12em] text-bp-muted">
                        {jogo.genero}
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-3">
                    {melhorOferta?.url && (
                      <a
                        href={melhorOferta.url}
                        {...LINK_EXTERNO}
                        className="max-w-full [overflow-wrap:anywhere] rounded-[9px] bg-bp-primary px-4 py-2.5 text-center text-sm font-bold text-bp-neutral transition hover:brightness-110 active:scale-95 sm:px-5 sm:text-[15px]"
                      >
                        {tj.irParaLoja(melhorOferta.loja ?? tj.loja)}
                      </a>
                    )}
                    <Link
                      href="/jogos"
                      className="rounded-[9px] border border-bp-muted px-4 py-2.5 text-center text-sm text-bp-muted transition hover:brightness-125 active:scale-95 sm:px-5 sm:text-[15px]"
                    >
                      {tj.voltarOfertas}
                    </Link>
                  </div>
                </div>
              </div>

              <div className="min-w-0 rounded-[20px] bg-bp-neutral/70 p-3.5 sm:p-5">
                <h2 className="pb-4 font-head text-xl font-extrabold text-bp-primary sm:text-2xl">{tj.ondeComprar}</h2>

                {ofertas.length > 0 ? (
                  <ul className="flex list-none flex-col gap-2">
                    {ofertas.map((o, i) => {
                      const conteudo = (
                        <>
                          <span className="flex min-w-0 flex-wrap items-center gap-2">
                            <span className="min-w-0 [overflow-wrap:anywhere] font-body text-base sm:text-lg">
                              {o.loja ?? `Loja ${o.idLoja}`}
                            </span>
                            {i === 0 && (
                              <span className="shrink-0 rounded-full bg-bp-primary px-2.5 py-0.5 text-[10px] uppercase tracking-[.12em] text-bp-neutral">
                                {tj.melhorPreco}
                              </span>
                            )}
                          </span>

                          <span className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1.5 sm:w-auto sm:justify-end sm:gap-4">
                            <span className="flex flex-wrap items-center gap-2">
                              {o.desconto > 0 && (
                                <span className="flex items-center gap-1.5 text-xs sm:text-sm">
                                  <span className="text-bp-muted/60 line-through">{formatarMoeda(o.precoOriginal)}</span>
                                  <span>-{o.desconto}%</span>
                                </span>
                              )}
                              <strong className="font-head text-lg text-bp-primary sm:text-xl">{formatarMoeda(o.preco)}</strong>
                            </span>
                            <span className="whitespace-nowrap text-xs font-semibold text-bp-primary sm:text-sm">
                              {o.url ? `${tj.irParaLoja(o.loja ?? tj.loja)} →` : tj.semLink}
                            </span>
                          </span>
                        </>
                      )

                      const base =
                        'flex min-w-0 flex-col gap-2 rounded-[13px] bg-bp-neutral px-3.5 py-3 text-bp-muted sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4 sm:px-4'

                      return (
                        <li key={o.idLoja}>
                          {o.url ? (
                            <a
                              href={o.url}
                              {...LINK_EXTERNO}
                              className={`${base} transition hover:brightness-125 active:scale-95`}
                            >
                              {conteudo}
                            </a>
                          ) : (
                            <div className={`${base} opacity-70`}>{conteudo}</div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                ) : (
                  <div className="rounded-[18px] border border-dashed border-bp-muted/30 bg-bp-bg/40 p-6 text-center">
                    <p className="text-sm text-bp-muted/80">
                      {tj.naoEncontramosOfertas}
                    </p>
                  </div>
                )}
              </div>
            </div>

            <div className="min-w-0 space-y-6">
              <div className="min-w-0 rounded-[20px] bg-bp-neutral/70 p-3.5 sm:p-5">
                <h2 className="pb-4 font-head text-xl font-extrabold text-bp-primary sm:text-2xl">{tj.listaDoJogo}</h2>

                {listaDoJogo.length > 0 ? (
                  <ul className="space-y-3">
                    {listaDoJogo.map((item) => (
                      <li
                        key={item.label}
                        className="flex min-w-0 flex-wrap items-center justify-between gap-2 rounded-[12px] border border-bp-muted/20 bg-bp-bg/40 px-3 py-2.5"
                      >
                        <span className="text-sm text-bp-muted">{item.label}</span>
                        <strong className="min-w-0 [overflow-wrap:anywhere] text-right font-head text-sm text-bp-primary sm:text-base">{item.value}</strong>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="flex flex-col items-center justify-center gap-3 rounded-[18px] border border-dashed border-bp-muted/25 bg-bp-bg/30 p-6 text-center">
                    <Image src="/assets/macacao.png" alt="" width={180} height={180} className="object-contain" />
                    <p className="max-w-xs text-sm leading-6 text-bp-muted">
                      {tj.semOfertasMomento}
                    </p>
                  </div>
                )}
              </div>

              <div className="min-w-0 rounded-[20px] bg-bp-neutral/70 p-3.5 sm:p-5">
                <h2 className="pb-4 font-head text-xl font-extrabold text-bp-primary sm:text-2xl">{tj.resumo}</h2>

                {melhorOferta ? (
                  <div className="min-w-0 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-sm text-bp-muted">{tj.melhorOferta}</span>
                      <span className="font-head text-xl text-bp-primary">{formatarMoeda(melhorOferta.preco)}</span>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <span className="text-sm text-bp-muted">{tj.loja}</span>
                      <span className="min-w-0 [overflow-wrap:anywhere] font-body text-sm text-bp-muted">{melhorOferta.loja ?? tj.loja}</span>
                    </div>
                    <div className="w-full min-w-0 overflow-hidden rounded-2xl p-3 sm:rounded-3xl sm:p-6" style={{ background: tema.painel }}>
                      <HistoricoPrecos idJogo={jogo.id} />
                    </div>
                  </div>
                ) : (
                  <p className="text-sm text-bp-muted">{tj.semOfertasMomento}</p>
                )}
              </div>
            </div>
          </div>

          <div className="mt-6 min-w-0 rounded-[20px] bg-bp-neutral/70 p-3.5 sm:p-5">
            <h2 className="pb-4 font-head text-xl font-extrabold text-bp-primary sm:text-2xl">{tj.historicoPrecos}</h2>

            {historicoPrecos.length > 0 ? (
              <div className="overflow-hidden rounded-[14px] border border-bp-muted/20">
                <div className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] gap-2 bg-bp-bg/50 px-3 py-2.5 text-[11px] uppercase tracking-[.1em] text-bp-muted sm:gap-3 sm:px-4 sm:py-3 sm:text-xs">
                  <span>{tj.data}</span>
                  <span>{tj.loja}</span>
                  <span className="text-right">{tj.preco}</span>
                </div>
                <div className="divide-y divide-bp-muted/10">
                  {historicoPrecos.slice(-12).map((item, index) => (
                    <div key={`${item.data}-${item.loja}-${index}`} className="grid grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_auto] items-center gap-2 px-3 py-2.5 text-xs text-bp-muted sm:gap-3 sm:px-4 sm:py-3 sm:text-sm">
                      <span className="truncate">{idioma === 'en-US' ? item.data : item.data.split('-').reverse().join('/')}</span>
                      <span className="min-w-0 truncate">{item.loja}</span>
                      <span className="whitespace-nowrap text-right font-head text-sm text-bp-primary sm:text-base">{formatarMoeda(item.valor)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center gap-3 rounded-[18px] border border-dashed border-bp-muted/25 bg-bp-bg/30 p-6 text-center">
                <Image src="/assets/macacao.png" alt="" width={180} height={180} className="object-contain" />
                <p className="max-w-sm text-sm leading-6 text-bp-muted">
                  {tj.semRegistro}
                </p>
              </div>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
