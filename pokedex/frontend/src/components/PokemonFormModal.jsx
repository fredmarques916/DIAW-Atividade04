import { useState, useEffect } from 'react'
import { X, Save, Plus, AlertTriangle, Sparkles } from 'lucide-react'
import {
  STAT_CONFIG,
  calculateBST,
  formatPokemonId,
  getTypeStyle
} from '../utils/pokemonHelpers'
import { soundFx } from '../utils/soundEffects'
import './PokemonFormModal.css'

const DEFAULT_STATS = {
  hp: 60,
  attack: 60,
  defense: 60,
  specialAttack: 60,
  specialDefense: 60,
  speed: 60
}

export default function PokemonFormModal({
  mode = 'create', // 'create' | 'edit'
  initialPokemon = null,
  allTypes = [],
  onClose,
  onSubmit
}) {
  const isEdit = mode === 'edit' && Boolean(initialPokemon)

  const [idValue, setIdValue] = useState(() =>
    isEdit ? String(initialPokemon.id) : ''
  )
  const [name, setName] = useState(() =>
    isEdit ? initialPokemon.name || '' : ''
  )
  const [selectedTypes, setSelectedTypes] = useState(() =>
    isEdit ? (initialPokemon.types || []).map((t) => t.name) : []
  )
  const [stats, setStats] = useState(() =>
    isEdit
      ? {
          hp: initialPokemon.stats?.hp ?? 60,
          attack: initialPokemon.stats?.attack ?? 60,
          defense: initialPokemon.stats?.defense ?? 60,
          specialAttack: initialPokemon.stats?.specialAttack ?? 60,
          specialDefense: initialPokemon.stats?.specialDefense ?? 60,
          speed: initialPokemon.stats?.speed ?? 60
        }
      : { ...DEFAULT_STATS }
  )

  const [validationError, setValidationError] = useState('')
  const [apiError, setApiError] = useState('')
  const [isSaving, setIsSaving] = useState(false)

  // Close on Escape unless saving
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && !isSaving) {
        soundFx.playBack()
        onClose()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, isSaving])

  const selectableTypes = allTypes.filter(
    (t) => String(t.name || '').toLowerCase() !== 'typeless'
  )

  const bst = calculateBST(stats)

  const toggleType = (typeName) => {
    soundFx.playClick()
    setValidationError('')
    setSelectedTypes((prev) => {
      if (prev.includes(typeName)) {
        return prev.filter((item) => item !== typeName)
      }
      return [...prev, typeName]
    })
  }

  const handleStatChange = (key, rawValue) => {
    const parsed = rawValue === '' ? '' : Number(rawValue)
    setStats((prev) => ({
      ...prev,
      [key]: parsed === '' || Number.isNaN(parsed) ? '' : Math.max(1, Math.min(999, parsed))
    }))
    setValidationError('')
  }

  const validate = () => {
    if (!name.trim()) {
      return 'Informe o nome do Pokémon.'
    }
    if (!isEdit && idValue.trim() !== '') {
      const parsedId = Number(idValue)
      if (!Number.isInteger(parsedId) || parsedId < 1) {
        return 'O ID opcional deve ser um número inteiro positivo (ex: 152).'
      }
    }
    if (selectedTypes.length === 0) {
      return 'Selecione pelo menos um tipo para o Pokémon.'
    }
    for (const { key, label } of STAT_CONFIG) {
      const val = Number(stats[key])
      if (!Number.isFinite(val) || val < 1 || val > 999) {
        return `O atributo ${label} deve estar entre 1 e 999.`
      }
    }
    return ''
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setApiError('')

    const errorMsg = validate()
    if (errorMsg) {
      soundFx.playBack()
      setValidationError(errorMsg)
      return
    }

    setValidationError('')
    setIsSaving(true)

    try {
      const payload = {
        name: name.trim(),
        types: selectedTypes,
        stats: {
          hp: Number(stats.hp),
          attack: Number(stats.attack),
          defense: Number(stats.defense),
          specialAttack: Number(stats.specialAttack),
          specialDefense: Number(stats.specialDefense),
          speed: Number(stats.speed)
        }
      }

      if (!isEdit && idValue.trim() !== '') {
        payload.id = Number(idValue)
      } else if (isEdit) {
        payload.id = initialPokemon.id
      }

      await onSubmit(payload)
      soundFx.playFavorite()
    } catch (err) {
      soundFx.playBack()
      setApiError(err.message || 'Erro ao salvar Pokémon na API.')
      setIsSaving(false)
    }
  }

  return (
    <div
      className="modal-backdrop"
      onClick={() => {
        if (!isSaving) {
          soundFx.playBack()
          onClose()
        }
      }}
    >
      <div
        className="poke-form-modal pixel-box"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="pokemon-form-title"
      >
        {/* Modal Header */}
        <div className="poke-form-header">
          <div className="poke-form-title-wrap">
            {isEdit ? <Save size={18} /> : <Plus size={18} />}
            <h2 id="pokemon-form-title" className="poke-form-title">
              {isEdit ? `EDITAR POKÉMON ${formatPokemonId(initialPokemon.id)}` : 'CADASTRAR NOVO POKÉMON'}
            </h2>
          </div>

          <button
            type="button"
            className="modal-close-btn"
            onClick={() => {
              if (!isSaving) {
                soundFx.playBack()
                onClose()
              }
            }}
            disabled={isSaving}
            title="Fechar (ESC)"
            aria-label="Fechar formulário"
          >
            <X size={20} />
          </button>
        </div>

        {/* Form Body */}
        <form className="poke-form-body" onSubmit={handleSubmit} noValidate>
          {(validationError || apiError) && (
            <div className="poke-form-alert pixel-box-sm" role="alert">
              <AlertTriangle size={16} />
              <span>{validationError || apiError}</span>
            </div>
          )}

          {/* Identity Row: ID + Name */}
          <div className="poke-form-row identity-row">
            <div className="poke-field id-field">
              <label htmlFor="poke-id-input" className="poke-label">
                ID POKÉDEX {isEdit ? '(FIXO)' : '(OPCIONAL)'}
              </label>
              {isEdit ? (
                <div className="poke-readonly-id pixel-box-sm">
                  {formatPokemonId(initialPokemon.id)}
                </div>
              ) : (
                <input
                  id="poke-id-input"
                  type="number"
                  min={1}
                  max={99999}
                  value={idValue}
                  onChange={(e) => {
                    setIdValue(e.target.value)
                    setValidationError('')
                  }}
                  placeholder="Auto (ex: 152)"
                  className="poke-input"
                  disabled={isSaving}
                />
              )}
            </div>

            <div className="poke-field name-field">
              <label htmlFor="poke-name-input" className="poke-label">
                NOME DO POKÉMON *
              </label>
              <input
                id="poke-name-input"
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value)
                  setValidationError('')
                }}
                placeholder="Ex: Chikorita, Lugia, Mewtwo X..."
                className="poke-input"
                required
                disabled={isSaving}
                autoFocus
              />
            </div>
          </div>

          {/* Types Selector */}
          <div className="poke-field">
            <div className="poke-field-header">
              <span className="poke-label">
                TIPOS SELECIONADOS ({selectedTypes.length}) *
              </span>
              {selectedTypes.length > 0 && (
                <button
                  type="button"
                  className="poke-mini-clear"
                  onClick={() => {
                    soundFx.playClick()
                    setSelectedTypes([])
                  }}
                  disabled={isSaving}
                >
                  [LIMPAR]
                </button>
              )}
            </div>

            <div className="poke-types-grid pixel-box-sm">
              {selectableTypes.map((type) => {
                const style = getTypeStyle(type.name)
                const isSelected = selectedTypes.includes(type.name)

                return (
                  <button
                    key={type.id || type.name}
                    type="button"
                    className={`poke-type-toggle ${isSelected ? 'selected' : ''}`}
                    onClick={() => toggleType(type.name)}
                    disabled={isSaving}
                    style={{
                      backgroundColor: isSelected ? style.bg : 'var(--screen-surface)',
                      borderColor: isSelected ? '#000' : style.border,
                      color: isSelected ? style.text : 'var(--screen-text)'
                    }}
                  >
                    <span>{style.icon}</span>
                    <span>{type.name}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Base Stats with Sliders & Live BST */}
          <div className="poke-field">
            <div className="poke-field-header">
              <span className="poke-label">ATRIBUTOS BASE (1 – 999)</span>
              <span className="bst-chip">
                <Sparkles size={12} /> TOTAL (BST): <strong>{bst}</strong>
              </span>
            </div>

            <div className="poke-stats-editor pixel-box-sm">
              {STAT_CONFIG.map(({ key, label, fullLabel, color }) => {
                const val = stats[key]
                const sliderVal = Math.min(255, Math.max(1, Number(val) || 1))

                return (
                  <div key={key} className="poke-stat-edit-row">
                    <div className="poke-stat-labels">
                      <span className="poke-stat-code">{label}</span>
                      <span className="poke-stat-full">{fullLabel}</span>
                    </div>

                    <input
                      type="range"
                      min={1}
                      max={255}
                      value={sliderVal}
                      onChange={(e) => handleStatChange(key, e.target.value)}
                      className="poke-stat-slider"
                      style={{ accentColor: color }}
                      disabled={isSaving}
                      aria-label={`Slider de ${fullLabel}`}
                    />

                    <input
                      type="number"
                      min={1}
                      max={999}
                      value={val}
                      onChange={(e) => handleStatChange(key, e.target.value)}
                      className="poke-stat-number-input"
                      disabled={isSaving}
                      aria-label={`Valor numérico de ${fullLabel}`}
                    />
                  </div>
                )
              })}
            </div>
          </div>

          {/* Footer Actions */}
          <div className="poke-form-footer">
            <button
              type="button"
              className="pixel-btn"
              onClick={() => {
                soundFx.playBack()
                onClose()
              }}
              disabled={isSaving}
            >
              CANCELAR
            </button>

            <button
              type="submit"
              className="pixel-btn primary"
              disabled={isSaving}
            >
              <Save size={14} />
              <span>
                {isSaving
                  ? 'SALVANDO...'
                  : isEdit
                    ? 'SALVAR ALTERAÇÕES'
                    : 'CADASTRAR POKÉMON'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
