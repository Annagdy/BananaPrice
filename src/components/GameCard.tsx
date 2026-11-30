'use client'

import { useEffect, useState } from 'react'
import Image from 'next/image'
import { capaExemplo } from './assets'
import type { Game } from '../mocks/games'
import { useIdioma } from './contexts/IdiomaContext'

/**
 * Propriedades para renderização do card de jogo.
 */
export type GameCardProps = {
  game: Game
  variant?: 'default' | 'wide'
}

/**
 * Componente de Card de Jogo (GameCard) da vitrine do BananaPrice.
 *
 * Exibe a imagem de capa com fallback automático, percentual de desconto, loja da melhor oferta,
 * preços promocional e original, além do botão de redirecionamento ou ativação do Destaque Turbo.
 *
 * @param props Propriedades contendo o jogo e a variante de exibição ('default' ou 'wide').
 * @returns Elemento JSX renderizado.
 */
export default function GameCard({ game, variant = 'default' }: GameCardProps) {
  const { t, formatarMoeda } = useIdioma()
  const wide = variant === 'wide'

  const [falhou, setFalhou] = useState(false)
  useEffect(() => setFalhou(false), [game.cover])

  const capaRemota = typeof game.cover === 'string' && game.cover !== '' && !falhou
  const src = capaRemota ? game.cover! : (!falhou && game.cover ? game.cover : capaExemplo)

  const isGratis = game.price === 0
  const isIndisponivel = game.price === null || game.price === undefined
  const isPromo100 = isGratis && game.discount === 100
  const temDesconto = typeof game.price === 'number' && game.price > 0 && game.discount > 0

  return (
    <article
      className={`relative flex h-full flex-col rounded-[12px] bg-bp-neutral transition-transform duration-150 ${
        wide
          ? 'max-w-[586px] flex-1 px-3 pb-3.5 pt-2 sm:px-[17px] sm:pb-5 sm:pt-[11px]'
          : 'p-2 sm:p-2.5'
      }`}
    >
      <div
        className={`relative shrink-0 overflow-hidden rounded-[8px] bg-[#111] ${
          wide ? 'aspect-[554/201]' : 'aspect-[16/10]'
        }`}
      >
        <Image
          src={src}
          alt={game.name}
          fill
          quality={85}
          sizes={
            wide
              ? '(max-width: 640px) 95vw, 580px'
              : '(max-width: 640px) 48vw, (max-width: 1024px) 25vw, 18vw'
          }
          className="object-cover"
          unoptimized={capaRemota}
          onError={() => setFalhou(true)}
        />

        {/* Badge de Promoção 100% OFF (Giveaway) */}
        {isPromo100 ? (
          <span className="absolute bottom-0 right-0 bg-red-600 py-0.5 pl-3 pr-1.5 font-head text-[11px] font-extrabold text-white [clip-path:polygon(20%_0,100%_0,100%_100%,0_100%)] sm:py-1 sm:pl-4 sm:pr-2 sm:text-xs">
            -100%
          </span>
        ) : isGratis ? (
          /* Badge de Grátis Permanente (Free to Play) */
          <span className="absolute bottom-0 right-0 bg-green-500 py-0.5 pl-3 pr-1.5 font-head text-[10px] font-black tracking-wider text-black [clip-path:polygon(20%_0,100%_0,100%_100%,0_100%)] sm:py-1 sm:pl-4 sm:pr-2 sm:text-[11px]">
            {t.card.gratis}
          </span>
        ) : temDesconto ? (
          /* Badge de Desconto Padrão (para jogos pagos) */
          <span className="absolute bottom-0 right-0 bg-bp-primary py-0.5 pl-3 pr-1.5 font-head text-[11px] font-extrabold text-bp-neutral [clip-path:polygon(20%_0,100%_0,100%_100%,0_100%)] sm:py-1 sm:pl-4 sm:pr-2 sm:text-xs">
            -{game.discount}%
          </span>
        ) : null}
      </div>

      <h3 className="mt-2 line-clamp-2 min-h-[2.25rem] font-head text-xs font-extrabold leading-snug text-bp-muted sm:text-[13px]">
        {game.name}
      </h3>

      <div className="mt-1 flex items-center gap-1.5 text-[11px] text-bp-muted">
        <i
          className={`size-2 shrink-0 rounded-full ${
            isIndisponivel
              ? 'bg-gray-500'
              : isGratis
                ? 'bg-green-400'
                : 'bg-bp-primary'
          }`}
        />
        <span className="min-w-0 truncate text-[11px]">
          {isIndisponivel ? t.card.semOferta : game.store || t.card.lojaParceira}
        </span>
      </div>

      {/* Renderização dos Valores e Preços */}
      <div className="mt-auto pt-1.5">
        {!isIndisponivel && game.price! > 0 ? (
          <>
            {game.originalPrice && game.originalPrice > game.price! && (
              <div className="text-[9px] text-bp-muted/[.58] line-through">
                {formatarMoeda(game.originalPrice)}
              </div>
            )}
            <div className="mt-0.5 font-head text-xs font-extrabold text-bp-primary sm:text-sm">
              {formatarMoeda(game.price)}
            </div>
          </>
        ) : isGratis ? (
          <>
            {game.originalPrice && game.originalPrice > 0 && (
              <div className="text-[9px] text-bp-muted/[.58] line-through">
                {formatarMoeda(game.originalPrice)}
              </div>
            )}
            <div className="mt-0.5 font-head text-xs font-extrabold tracking-wide text-green-400 sm:text-sm">
              {t.card.gratis}
            </div>
          </>
        ) : (
          <div className="mt-0.5 font-head text-[10px] font-semibold uppercase text-bp-muted/60">
            {t.card.indisponivel}
          </div>
        )}
      </div>
    </article>
  )
}