import { useState } from 'react'
import { Star, Swords, Pencil, Trash2 } from 'lucide-react'
import {
  formatPokemonId,
  getPokemonSprite,
  getTypeStyle,
  STAT_CONFIG
} from '../utils/pokemonHelpers'
import { soundFx } from '../utils/soundEffects'
import './PokemonCard.css'

export default function PokemonCard({
  pokemon,
  isFavorite,
  onToggleFavorite,
  isSelectedForCompare,
  onToggleCompare,
  onOpenDetails,
  onEditPokemon,
  onRequestDelete,
  spriteStyle = 'artwork'
}) {
  // stage: 0 = spriteStyle escolhido, 1 = pixel fallback, 2 = fallback retrô SVG
  const spriteKey = `${pokemon.id}-${spriteStyle}`
  const [spriteState, setSpriteState] = useState({ key: spriteKey, stage: 0, loaded: false })

  const spriteStage = spriteState.key === spriteKey ? spriteState.stage : 0
  const imgLoaded = spriteState.key === spriteKey ? spriteState.loaded : false

  const primaryType = pokemon.types[0]?.name || 'normal'
  const primaryStyle = getTypeStyle(primaryType)

  const handleCardClick = (e) => {
    // Prevent triggering if clicked on action buttons
    if (e.target.closest('button') || e.target.closest('input')) return
    soundFx.playSelect()
    onOpenDetails(pokemon)
  }

  const handleFavClick = (e) => {
    e.stopPropagation()
    soundFx.playFavorite()
    onToggleFavorite(pokemon.id)
  }

  const handleCompareClick = (e) => {
    e.stopPropagation()
    soundFx.playClick()
    onToggleCompare(pokemon)
  }

  const handleEditClick = (e) => {
    e.stopPropagation()
    soundFx.playSelect()
    if (onEditPokemon) onEditPokemon(pokemon)
  }

  const handleDeleteClick = (e) => {
    e.stopPropagation()
    soundFx.playBack()
    if (onRequestDelete) onRequestDelete(pokemon)
  }

  const handleImgLoad = () => {
    setSpriteState({ key: spriteKey, stage: spriteStage, loaded: true })
  }

  const handleImgError = () => {
    if (spriteStage === 0 && spriteStyle !== 'pixel') {
      setSpriteState({ key: spriteKey, stage: 1, loaded: false })
    } else {
      setSpriteState({ key: spriteKey, stage: 2, loaded: false })
    }
  }

  const spriteSrc = spriteStage === 1
    ? getPokemonSprite(pokemon.id, 'pixel')
    : getPokemonSprite(pokemon.id, spriteStyle)

  return (
    <div
      className={`pokemon-card pixel-box ${isSelectedForCompare ? 'comparing' : ''}`}
      onClick={handleCardClick}
      style={{
        '--card-accent': primaryStyle.bg,
        '--card-border': primaryStyle.border
      }}
    >
      {/* Top Bar: ID and Action Buttons */}
      <div className="card-top-bar">
        <span className="card-id">{formatPokemonId(pokemon.id)}</span>

        <div className="card-actions">
          {onEditPokemon && (
            <button
              type="button"
              className="card-btn-action edit-btn"
              onClick={handleEditClick}
              title={`Editar ${pokemon.name}`}
              aria-label={`Editar ${pokemon.name}`}
            >
              <Pencil size={12} />
            </button>
          )}

          {onRequestDelete && (
            <button
              type="button"
              className="card-btn-action delete-btn"
              onClick={handleDeleteClick}
              title={`Excluir ${pokemon.name}`}
              aria-label={`Excluir ${pokemon.name}`}
            >
              <Trash2 size={12} />
            </button>
          )}

          <button
            type="button"
            className={`card-btn-action compare-btn ${isSelectedForCompare ? 'active' : ''}`}
            onClick={handleCompareClick}
            title={isSelectedForCompare ? 'Remover da comparação' : 'Adicionar para comparar'}
            aria-label="Comparar Pokémon"
          >
            <Swords size={12} />
          </button>

          <button
            type="button"
            className={`card-btn-action fav-btn ${isFavorite ? 'active' : ''}`}
            onClick={handleFavClick}
            title={isFavorite ? 'Remover dos favoritos' : 'Adicionar aos favoritos'}
            aria-label="Favoritar Pokémon"
          >
            <Star
              size={13}
              fill={isFavorite ? '#f59e0b' : 'none'}
              color={isFavorite ? '#f59e0b' : 'currentColor'}
            />
          </button>
        </div>
      </div>

      {/* Sprite Frame with retro LCD background */}
      <div className="card-sprite-frame">
        <div className="sprite-screen-scanline"></div>
        {spriteStage === 2 ? (
          <div className="sprite-fallback-box" aria-label={`Sprite indisponível para ${pokemon.name}`}>
            <svg
              className="sprite-fallback-svg"
              viewBox="0 0 64 64"
              width="52"
              height="52"
              aria-hidden="true"
            >
              <circle cx="32" cy="32" r="28" fill="#ef4444" stroke="currentColor" strokeWidth="4" />
              <path d="M4 32 A28 28 0 0 0 60 32 Z" fill="#f8fafc" stroke="currentColor" strokeWidth="4" />
              <line x1="4" y1="32" x2="60" y2="32" stroke="currentColor" strokeWidth="5" />
              <circle cx="32" cy="32" r="9" fill="#f8fafc" stroke="currentColor" strokeWidth="4" />
              <circle cx="32" cy="32" r="3" fill="currentColor" />
            </svg>
            <span className="sprite-fallback-tag">
              {primaryStyle.icon} {formatPokemonId(pokemon.id)}
            </span>
          </div>
        ) : (
          <>
            {!imgLoaded && (
              <div className="sprite-loading-pixel">CARREGANDO...</div>
            )}
            <img
              src={spriteSrc}
              alt={pokemon.name}
              className={`pokemon-sprite ${imgLoaded ? 'loaded' : ''}`}
              loading="lazy"
              onLoad={handleImgLoad}
              onError={handleImgError}
            />
          </>
        )}
      </div>

      {/* Pokemon Name */}
      <h3 className="card-pokemon-name">{pokemon.name}</h3>

      {/* Type Badges */}
      <div className="card-types-list">
        {pokemon.types.map((type) => {
          const tStyle = getTypeStyle(type.name)
          return (
            <span
              key={type.id || type.name}
              className="card-type-chip"
              style={{
                backgroundColor: tStyle.bg,
                borderColor: tStyle.border,
                color: tStyle.text
              }}
            >
              {tStyle.icon} {type.name}
            </span>
          )
        })}
      </div>

      {/* Mandatory Stats Section (HP, Attack, Defense, Sp. Atk, Sp. Def, Speed) */}
      <div className="card-stats-grid">
        {STAT_CONFIG.map(({ key, label, max, color }) => {
          const val = pokemon.stats[key] ?? 0
          const pct = Math.min(100, Math.round((val / max) * 100))

          return (
            <div key={key} className="mini-stat-row">
              <span className="stat-label-col">{label}</span>
              <div className="stat-meter-track">
                <div
                  className="stat-meter-fill"
                  style={{
                    width: `${pct}%`,
                    backgroundColor: color
                  }}
                />
              </div>
              <span className="stat-value-col">{val}</span>
            </div>
          )
        })}
      </div>

      {/* Bottom Hint */}
      <div className="card-bottom-hint">
        <span>PRESS A / CLIQUE P/ DETALHES</span>
      </div>
    </div>
  )
}
