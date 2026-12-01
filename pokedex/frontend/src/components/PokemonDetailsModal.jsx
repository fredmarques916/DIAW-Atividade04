import { useEffect, useState } from 'react'
import {
  X,
  Volume2,
  Star,
  Swords,
  ChevronLeft,
  ChevronRight,
  Shield,
  Zap,
  Pencil,
  Trash2,
  AlertTriangle
} from 'lucide-react'
import {
  formatPokemonId,
  getPokemonSprite,
  getTypeStyle,
  STAT_CONFIG,
  calculateBST
} from '../utils/pokemonHelpers'
import { soundFx } from '../utils/soundEffects'
import './PokemonDetailsModal.css'

export default function PokemonDetailsModal({
  pokemon,
  onClose,
  isFavorite,
  onToggleFavorite,
  isSelectedForCompare,
  onToggleCompare,
  onNavigatePrev,
  onNavigateNext,
  onEdit,
  onDelete,
  initialConfirmDelete = false,
  trainers = []
}) {
  const [spriteMode, setSpriteMode] = useState('artwork') // artwork | retro | pixel
  const spriteKey = `${pokemon?.id}-${spriteMode}`
  const [spriteState, setSpriteState] = useState({ key: spriteKey, stage: 0, loaded: false })
  const [deleteState, setDeleteState] = useState({
    pokemonId: pokemon?.id,
    confirming: Boolean(initialConfirmDelete),
    deleting: false,
    error: ''
  })

  const spriteStage = spriteState.key === spriteKey ? spriteState.stage : 0
  const imgLoaded = spriteState.key === spriteKey ? spriteState.loaded : false
  const isConfirmingDelete = deleteState.pokemonId === pokemon?.id
    ? deleteState.confirming
    : Boolean(initialConfirmDelete)
  const isDeleting = deleteState.pokemonId === pokemon?.id ? deleteState.deleting : false
  const deleteError = deleteState.pokemonId === pokemon?.id ? deleteState.error : ''

  // Keyboard navigation: Escape closes, Left/Right navigates
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        soundFx.playBack()
        onClose()
      } else if (e.key === 'ArrowLeft' && onNavigatePrev) {
        soundFx.playClick()
        onNavigatePrev()
      } else if (e.key === 'ArrowRight' && onNavigateNext) {
        soundFx.playClick()
        onNavigateNext()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, onNavigatePrev, onNavigateNext])

  if (!pokemon) return null

  const primaryType = pokemon.types[0]?.name || 'normal'
  const primaryStyle = getTypeStyle(primaryType)
  const bst = calculateBST(pokemon.stats)

  // Find trainers that own this pokemon
  const associatedTrainers = trainers.filter((t) =>
    (t.pokemonIds || []).includes(pokemon.id)
  )

  const handlePlayCry = () => {
    soundFx.playCry(pokemon.id)
  }

  const handleFav = () => {
    soundFx.playFavorite()
    onToggleFavorite(pokemon.id)
  }

  const handleCompare = () => {
    soundFx.playClick()
    onToggleCompare(pokemon)
  }

  const handleEditClick = () => {
    soundFx.playSelect()
    if (onEdit) onEdit(pokemon)
  }

  const handleRequestDelete = () => {
    soundFx.playBack()
    setDeleteState({
      pokemonId: pokemon.id,
      confirming: true,
      deleting: false,
      error: ''
    })
  }

  const handleCancelDelete = () => {
    soundFx.playClick()
    setDeleteState({
      pokemonId: pokemon.id,
      confirming: false,
      deleting: false,
      error: ''
    })
  }

  const handleConfirmDelete = async () => {
    if (!onDelete) return
    setDeleteState({
      pokemonId: pokemon.id,
      confirming: true,
      deleting: true,
      error: ''
    })
    try {
      await onDelete(pokemon.id)
    } catch (err) {
      soundFx.playBack()
      setDeleteState({
        pokemonId: pokemon.id,
        confirming: true,
        deleting: false,
        error: err.message || 'Não foi possível excluir este Pokémon.'
      })
    }
  }

  const handleSpriteLoad = () => {
    setSpriteState({ key: spriteKey, stage: spriteStage, loaded: true })
  }

  const handleSpriteError = () => {
    if (spriteStage === 0 && spriteMode !== 'pixel') {
      setSpriteState({ key: spriteKey, stage: 1, loaded: false })
    } else {
      setSpriteState({ key: spriteKey, stage: 2, loaded: false })
    }
  }

  const spriteUrl = spriteStage === 1
    ? getPokemonSprite(pokemon.id, 'pixel')
    : getPokemonSprite(pokemon.id, spriteMode)

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal-container pixel-box"
        onClick={(e) => e.stopPropagation()}
        style={{
          '--modal-accent': primaryStyle.bg,
          '--modal-border': primaryStyle.border
        }}
      >
        {/* Header Bar */}
        <div className="modal-header-bar">
          <div className="modal-title-group">
            <span className="modal-id-badge">{formatPokemonId(pokemon.id)}</span>
            <h2 className="modal-pokemon-name">{pokemon.name}</h2>
          </div>

          <div className="modal-top-actions">
            {onEdit && (
              <button
                type="button"
                className="modal-icon-btn edit-action"
                onClick={handleEditClick}
                title="Editar Pokémon"
                aria-label="Editar Pokémon"
                disabled={isDeleting}
              >
                <Pencil size={17} />
              </button>
            )}

            {onDelete && (
              <button
                type="button"
                className={`modal-icon-btn delete-action ${isConfirmingDelete ? 'active' : ''}`}
                onClick={handleRequestDelete}
                title="Excluir Pokémon"
                aria-label="Excluir Pokémon"
                disabled={isDeleting}
              >
                <Trash2 size={17} />
              </button>
            )}

            <button
              type="button"
              className={`modal-icon-btn ${isFavorite ? 'fav-active' : ''}`}
              onClick={handleFav}
              title={isFavorite ? 'Remover dos favoritos' : 'Favoritar'}
              aria-label="Favoritar"
            >
              <Star
                size={18}
                fill={isFavorite ? '#f59e0b' : 'none'}
                color={isFavorite ? '#f59e0b' : 'currentColor'}
              />
            </button>

            <button
              type="button"
              className={`modal-icon-btn ${isSelectedForCompare ? 'compare-active' : ''}`}
              onClick={handleCompare}
              title="Comparar atributos"
              aria-label="Comparar"
            >
              <Swords size={18} />
            </button>

            <button
              type="button"
              className="modal-close-btn"
              onClick={() => {
                soundFx.playBack()
                onClose()
              }}
              title="Fechar (ESC)"
              aria-label="Fechar"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Inline Retro Delete Confirmation Bar */}
        {isConfirmingDelete && onDelete && (
          <div className="modal-delete-confirm-bar" role="alert">
            <div className="delete-confirm-text">
              <AlertTriangle size={16} />
              <span>
                EXCLUIR <strong>{pokemon.name.toUpperCase()}</strong> ({formatPokemonId(pokemon.id)}) DO MONGODB?
                {deleteError && <em className="delete-error-inline"> — {deleteError}</em>}
              </span>
            </div>
            <div className="delete-confirm-actions">
              <button
                type="button"
                className="pixel-btn"
                onClick={handleCancelDelete}
                disabled={isDeleting}
              >
                CANCELAR
              </button>
              <button
                type="button"
                className="pixel-btn danger"
                onClick={handleConfirmDelete}
                disabled={isDeleting}
              >
                <Trash2 size={13} />
                <span>{isDeleting ? 'EXCLUINDO...' : 'CONFIRMAR EXCLUSÃO'}</span>
              </button>
            </div>
          </div>
        )}

        {/* Modal Main Body Grid */}
        <div className="modal-body-grid">
          {/* Left Column: Visual Showcase & Cry */}
          <div className="modal-left-col">
            <div className="modal-screen-display pixel-box-sm">
              <div className="crt-scanlines"></div>

              {/* Navigation arrows overlay */}
              {onNavigatePrev && (
                <button
                  type="button"
                  className="nav-arrow-btn left"
                  onClick={onNavigatePrev}
                  title="Pokémon Anterior (Seta Esquerda)"
                >
                  <ChevronLeft size={22} />
                </button>
              )}

              {spriteStage === 2 ? (
                <div className="modal-sprite-fallback" aria-label={`Sprite indisponível para ${pokemon.name}`}>
                  <svg
                    viewBox="0 0 64 64"
                    width="84"
                    height="84"
                    aria-hidden="true"
                  >
                    <circle cx="32" cy="32" r="28" fill="#ef4444" stroke="currentColor" strokeWidth="4" />
                    <path d="M4 32 A28 28 0 0 0 60 32 Z" fill="#f8fafc" stroke="currentColor" strokeWidth="4" />
                    <line x1="4" y1="32" x2="60" y2="32" stroke="currentColor" strokeWidth="5" />
                    <circle cx="32" cy="32" r="9" fill="#f8fafc" stroke="currentColor" strokeWidth="4" />
                    <circle cx="32" cy="32" r="3" fill="currentColor" />
                  </svg>
                  <span className="modal-sprite-fallback-label">
                    {primaryStyle.icon} CUSTOM POKÉMON
                  </span>
                </div>
              ) : (
                <img
                  key={`${pokemon.id}-${spriteMode}-${spriteStage}`}
                  src={spriteUrl}
                  alt={pokemon.name}
                  className={`modal-big-sprite ${imgLoaded ? 'loaded' : ''}`}
                  onLoad={handleSpriteLoad}
                  onError={handleSpriteError}
                />
              )}

              {onNavigateNext && (
                <button
                  type="button"
                  className="nav-arrow-btn right"
                  onClick={onNavigateNext}
                  title="Próximo Pokémon (Seta Direita)"
                >
                  <ChevronRight size={22} />
                </button>
              )}
            </div>

            {/* Sprite Switcher Tabs */}
            <div className="sprite-mode-selector">
              <button
                type="button"
                className={`mode-btn ${spriteMode === 'artwork' ? 'active' : ''}`}
                onClick={() => setSpriteMode('artwork')}
              >
                HD ART
              </button>
              <button
                type="button"
                className={`mode-btn ${spriteMode === 'retro' ? 'active' : ''}`}
                onClick={() => setSpriteMode('retro')}
              >
                GAMEBOY
              </button>
              <button
                type="button"
                className={`mode-btn ${spriteMode === 'pixel' ? 'active' : ''}`}
                onClick={() => setSpriteMode('pixel')}
              >
                SPRITE
              </button>
            </div>

            {/* 8-bit Cry Audio Button */}
            <button
              type="button"
              className="cry-sound-button pixel-btn primary"
              onClick={handlePlayCry}
            >
              <Volume2 size={16} />
              <span>OUVIR GRITO 8-BIT</span>
            </button>

            {/* Types Display */}
            <div className="modal-types-row">
              <span className="info-label">TIPOS:</span>
              <div className="modal-types-tags">
                {pokemon.types.map((type) => {
                  const s = getTypeStyle(type.name)
                  return (
                    <span
                      key={type.id || type.name}
                      className="pixel-badge"
                      style={{
                        backgroundColor: s.bg,
                        borderColor: '#000',
                        color: s.text
                      }}
                    >
                      {s.icon} {type.name}
                    </span>
                  )
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Detailed Stats & Trainers */}
          <div className="modal-right-col">
            {/* Base Stats Header with BST */}
            <div className="stats-header-line">
              <span className="stats-box-title">
                <Zap size={14} /> ATRIBUTOS BASE
              </span>
              <span className="bst-chip">
                TOTAL (BST): <strong>{bst}</strong>
              </span>
            </div>

            {/* Stats Breakdown with Progress Bars */}
            <div className="detailed-stats-table pixel-box-sm">
              {STAT_CONFIG.map(({ key, label, fullLabel, max, color }) => {
                const val = pokemon.stats[key] ?? 0
                const pct = Math.min(100, Math.round((val / max) * 100))

                return (
                  <div key={key} className="stat-detail-row">
                    <div className="stat-info-head">
                      <span className="stat-code">{label}</span>
                      <span className="stat-full-name">{fullLabel}</span>
                    </div>

                    <div className="stat-bar-container">
                      <div
                        className="stat-bar-fill"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: color
                        }}
                      />
                    </div>

                    <span className="stat-number">{val}</span>
                  </div>
                )
              })}
            </div>

            {/* Trainers Association Section */}
            <div className="modal-trainers-section">
              <div className="trainers-box-header">
                <Shield size={14} /> TREINADORES RELACIONADOS
              </div>

              {associatedTrainers.length > 0 ? (
                <div className="associated-trainers-list">
                  {associatedTrainers.map((tr) => (
                    <div key={tr.id} className="trainer-pill-badge pixel-box-sm">
                      <span className="trainer-emoji">🧑‍🚀</span>
                      <span className="trainer-pill-name">{tr.name}</span>
                      <span className="trainer-pill-badges">🏅 {tr.badges}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="no-trainers-text">
                  Nenhum dos 12 líderes/treinadores principais de Kanto possui este Pokémon em sua equipe padrão.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Modal Footer Controls */}
        <div className="modal-footer-nav">
          <div className="nav-keys-hint">
            <span>[←] ANTERIOR</span>
            <span>[→] PRÓXIMO</span>
            <span>[ESC] FECHAR</span>
          </div>

          <button
            type="button"
            className="pixel-btn"
            onClick={() => {
              soundFx.playBack()
              onClose()
            }}
          >
            VOLTAR AO MENU
          </button>
        </div>
      </div>
    </div>
  )
}
