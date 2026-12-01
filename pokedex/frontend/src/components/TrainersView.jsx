import { useState } from 'react'
import {
  Award,
  Search,
  Plus,
  Settings,
  Save,
  Trash2,
  X,
  AlertTriangle,
  UserPlus
} from 'lucide-react'
import {
  formatPokemonId,
  getPokemonSprite,
  getTypeStyle
} from '../utils/pokemonHelpers'
import { soundFx } from '../utils/soundEffects'
import './TrainersView.css'

// Trainer lore / title mapping for extra retro RPG flavor
const TRAINER_LORE = {
  Ash: { title: 'Treinador de Pallet Town', gym: 'Protagonista', badgeName: 'Insígnias de Kanto' },
  Brock: { title: 'Líder de Ginásio de Pewter', gym: 'Tipo Pedra', badgeName: 'Insígnia da Rocha' },
  Misty: { title: 'Líder de Ginásio de Cerulean', gym: 'Tipo Água', badgeName: 'Insígnia da Cascata' },
  'Lt. Surge': { title: 'Líder de Ginásio de Vermilion', gym: 'Tipo Elétrico', badgeName: 'Insígnia do Trovão' },
  Erika: { title: 'Líder de Ginásio de Celadon', gym: 'Tipo Planta', badgeName: 'Insígnia do Arco-Íris' },
  Koga: { title: 'Líder de Ginásio de Fuchsia', gym: 'Tipo Veneno', badgeName: 'Insígnia da Alma' },
  Sabrina: { title: 'Líder de Ginásio de Saffron', gym: 'Tipo Psíquico', badgeName: 'Insígnia do Pântano' },
  Blaine: { title: 'Líder de Ginásio de Cinnabar', gym: 'Tipo Fogo', badgeName: 'Insígnia do Vulcão' },
  Giovanni: { title: 'Líder de Ginásio de Viridian & Líder Rocket', gym: 'Tipo Terrestre', badgeName: 'Insígnia da Terra' },
  Gary: { title: 'Rival de Pallet Town', gym: 'Campeão / Pesquisador', badgeName: 'Insígnias Oficiais' },
  'Team Rocket': { title: 'Jessie & James / Organização Vilã', gym: 'Membros da Equipe Rocket', badgeName: 'Sem Insígnias' },
  Lance: { title: 'Mestre da Elite dos Quatro', gym: 'Mestre dos Dragões', badgeName: 'Insígnias de Campeão' }
}

function TeamMiniSprite({ pokemon }) {
  const [failed, setFailed] = useState(false)

  if (failed) {
    return <span className="team-sprite-fallback" aria-hidden="true">🔴</span>
  }

  return (
    <img
      src={getPokemonSprite(pokemon.id, 'artwork')}
      alt={pokemon.name}
      className="team-poke-sprite"
      loading="lazy"
      onError={() => setFailed(true)}
    />
  )
}

export default function TrainersView({
  trainers = [],
  allPokemon = [],
  onSelectPokemon,
  onCreateTrainer,
  onUpdateTrainer,
  onDeleteTrainer,
  onAddPokemonToTrainer,
  onRemovePokemonFromTrainer
}) {
  const [trainerSearch, setTrainerSearch] = useState('')

  // Create Trainer Form state
  const [showCreateForm, setShowCreateForm] = useState(false)
  const [newName, setNewName] = useState('')
  const [newBadges, setNewBadges] = useState(0)
  const [newPokemonIds, setNewPokemonIds] = useState([])
  const [newSelectedPokeId, setNewSelectedPokeId] = useState('')
  const [createError, setCreateError] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  // Per-trainer Management Panel state
  const [managingTrainerId, setManagingTrainerId] = useState(null)
  const [editName, setEditName] = useState('')
  const [editBadges, setEditBadges] = useState(0)
  const [addPokemonSelection, setAddPokemonSelection] = useState('')
  const [confirmDeleteId, setConfirmDeleteId] = useState(null)
  const [manageBusy, setManageBusy] = useState(false)
  const [manageError, setManageError] = useState('')

  // Map pokemon id to full pokemon object
  const pokemonMap = new Map(allPokemon.map((p) => [p.id, p]))
  const sortedPokemonOptions = [...allPokemon].sort((a, b) => a.id - b.id)

  const filteredTrainers = trainers.filter((t) =>
    t.name.toLowerCase().includes(trainerSearch.toLowerCase())
  )

  const handlePokemonClick = (pokemon) => {
    soundFx.playSelect()
    onSelectPokemon(pokemon)
  }

  // Create Trainer handlers
  const handleToggleCreateForm = () => {
    soundFx.playSelect()
    setShowCreateForm((prev) => !prev)
    setCreateError('')
  }

  const handleAddInitialPokemon = () => {
    const id = Number(newSelectedPokeId)
    if (!id) return
    soundFx.playClick()
    setNewPokemonIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
    setNewSelectedPokeId('')
  }

  const handleRemoveInitialPokemon = (pokeId) => {
    soundFx.playBack()
    setNewPokemonIds((prev) => prev.filter((id) => id !== pokeId))
  }

  const handleCreateSubmit = async (e) => {
    e.preventDefault()
    if (!onCreateTrainer) return

    if (!newName.trim()) {
      soundFx.playBack()
      setCreateError('Informe o nome do treinador.')
      return
    }

    const parsedBadges = Number(newBadges)
    if (!Number.isInteger(parsedBadges) || parsedBadges < 0 || parsedBadges > 9) {
      soundFx.playBack()
      setCreateError('A quantidade de insígnias deve estar entre 0 e 9.')
      return
    }

    setCreateError('')
    setIsCreating(true)
    try {
      await onCreateTrainer({
        name: newName.trim(),
        badges: parsedBadges,
        pokemonIds: newPokemonIds
      })
      soundFx.playFavorite()
      setNewName('')
      setNewBadges(0)
      setNewPokemonIds([])
      setNewSelectedPokeId('')
      setShowCreateForm(false)
    } catch (err) {
      soundFx.playBack()
      setCreateError(err.message || 'Erro ao cadastrar treinador.')
    } finally {
      setIsCreating(false)
    }
  }

  // Manage Existing Trainer handlers
  const handleToggleManage = (trainer) => {
    soundFx.playClick()
    if (managingTrainerId === trainer.id) {
      setManagingTrainerId(null)
      setConfirmDeleteId(null)
      setManageError('')
      return
    }
    setManagingTrainerId(trainer.id)
    setEditName(trainer.name)
    setEditBadges(trainer.badges ?? 0)
    setAddPokemonSelection('')
    setConfirmDeleteId(null)
    setManageError('')
  }

  const handleUpdateSubmit = async (e, trainer) => {
    e.preventDefault()
    if (!onUpdateTrainer) return

    if (!editName.trim()) {
      soundFx.playBack()
      setManageError('O nome do treinador é obrigatório.')
      return
    }

    const parsedBadges = Number(editBadges)
    if (!Number.isInteger(parsedBadges) || parsedBadges < 0 || parsedBadges > 9) {
      soundFx.playBack()
      setManageError('Insígnias devem estar entre 0 e 9.')
      return
    }

    setManageBusy(true)
    setManageError('')
    try {
      await onUpdateTrainer(trainer.id, {
        name: editName.trim(),
        badges: parsedBadges,
        pokemonIds: trainer.pokemonIds || []
      })
      soundFx.playFavorite()
    } catch (err) {
      soundFx.playBack()
      setManageError(err.message || 'Erro ao atualizar treinador.')
    } finally {
      setManageBusy(false)
    }
  }

  const handleAddPokemonToTeam = async (trainer) => {
    const pokeId = Number(addPokemonSelection)
    if (!pokeId || !onAddPokemonToTrainer) return

    setManageBusy(true)
    setManageError('')
    try {
      await onAddPokemonToTrainer(trainer.id, pokeId)
      soundFx.playFavorite()
      setAddPokemonSelection('')
    } catch (err) {
      soundFx.playBack()
      setManageError(err.message || 'Erro ao adicionar Pokémon à equipe.')
    } finally {
      setManageBusy(false)
    }
  }

  const handleRemovePokemonFromTeam = async (e, trainerId, pokemonId) => {
    e.stopPropagation()
    if (!onRemovePokemonFromTrainer || manageBusy) return

    setManageBusy(true)
    setManageError('')
    try {
      await onRemovePokemonFromTrainer(trainerId, pokemonId)
      soundFx.playBack()
    } catch (err) {
      soundFx.playBack()
      setManageError(err.message || 'Erro ao remover Pokémon da equipe.')
    } finally {
      setManageBusy(false)
    }
  }

  const handleConfirmDeleteTrainer = async (trainerId) => {
    if (!onDeleteTrainer) return
    setManageBusy(true)
    setManageError('')
    try {
      await onDeleteTrainer(trainerId)
      soundFx.playBack()
      setManagingTrainerId(null)
      setConfirmDeleteId(null)
    } catch (err) {
      soundFx.playBack()
      setManageError(err.message || 'Erro ao excluir treinador.')
    } finally {
      setManageBusy(false)
    }
  }

  return (
    <div className="trainers-view-wrapper">
      {/* Trainers View Header */}
      <div className="trainers-header-box pixel-box">
        <div className="trainers-header-info">
          <h2 className="trainers-title">
            <Award className="title-icon" size={20} />
            REGISTRO DE TREINADORES DE KANTO
          </h2>
          <p className="trainers-subtitle">
            Consulte, cadastre e gerencie treinadores, insígnias e suas equipes persistidas no MongoDB Atlas.
          </p>
        </div>

        <div className="trainers-header-controls">
          {/* Search input for trainers */}
          <div className="trainers-search-box">
            <Search size={16} className="search-icon" />
            <input
              type="text"
              value={trainerSearch}
              onChange={(e) => setTrainerSearch(e.target.value)}
              placeholder="Pesquisar treinador..."
              className="trainers-search-input"
            />
          </div>

          {onCreateTrainer && (
            <button
              type="button"
              className={`pixel-btn ${showCreateForm ? '' : 'primary'}`}
              onClick={handleToggleCreateForm}
            >
              {showCreateForm ? <X size={14} /> : <UserPlus size={14} />}
              <span>{showCreateForm ? 'FECHAR FORM' : '+ NOVO TREINADOR'}</span>
            </button>
          )}
        </div>
      </div>

      {/* Collapsible Create Trainer Retro Form */}
      {showCreateForm && onCreateTrainer && (
        <form className="trainer-create-panel pixel-box" onSubmit={handleCreateSubmit} noValidate>
          <div className="trainer-create-header">
            <span className="trainer-create-title">
              <UserPlus size={15} /> CADASTRAR NOVO TREINADOR
            </span>
          </div>

          {createError && (
            <div className="trainer-inline-error pixel-box-sm" role="alert">
              <AlertTriangle size={15} />
              <span>{createError}</span>
            </div>
          )}

          <div className="trainer-create-grid">
            <div className="trainer-form-field">
              <label htmlFor="new-trainer-name" className="trainer-field-label">
                NOME DO TREINADOR *
              </label>
              <input
                id="new-trainer-name"
                type="text"
                value={newName}
                onChange={(e) => {
                  setNewName(e.target.value)
                  setCreateError('')
                }}
                placeholder="Ex: Red, Blue, Professor Oak..."
                className="trainer-text-input"
                disabled={isCreating}
                required
              />
            </div>

            <div className="trainer-form-field badges-field">
              <label htmlFor="new-trainer-badges" className="trainer-field-label">
                INSÍGNIAS (0–9)
              </label>
              <input
                id="new-trainer-badges"
                type="number"
                min={0}
                max={9}
                value={newBadges}
                onChange={(e) => setNewBadges(e.target.value)}
                className="trainer-text-input"
                disabled={isCreating}
              />
            </div>

            <div className="trainer-form-field">
              <label htmlFor="new-trainer-poke-select" className="trainer-field-label">
                EQUIPE INICIAL (OPCIONAL)
              </label>
              <div className="trainer-add-poke-row">
                <select
                  id="new-trainer-poke-select"
                  value={newSelectedPokeId}
                  onChange={(e) => setNewSelectedPokeId(e.target.value)}
                  className="trainer-select-input"
                  disabled={isCreating}
                >
                  <option value="">Selecionar Pokémon...</option>
                  {sortedPokemonOptions.map((p) => (
                    <option key={p.id} value={p.id}>
                      {formatPokemonId(p.id)} - {p.name}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  className="pixel-btn"
                  onClick={handleAddInitialPokemon}
                  disabled={isCreating || !newSelectedPokeId}
                >
                  <Plus size={13} />
                  <span>ADD</span>
                </button>
              </div>
            </div>
          </div>

          {newPokemonIds.length > 0 && (
            <div className="initial-team-chips">
              {newPokemonIds.map((pid) => {
                const poke = pokemonMap.get(pid)
                if (!poke) return null
                return (
                  <span key={pid} className="initial-team-chip pixel-box-sm">
                    <span>{formatPokemonId(poke.id)} {poke.name}</span>
                    <button
                      type="button"
                      className="chip-remove-btn"
                      onClick={() => handleRemoveInitialPokemon(pid)}
                      aria-label={`Remover ${poke.name}`}
                      disabled={isCreating}
                    >
                      <X size={12} />
                    </button>
                  </span>
                )
              })}
            </div>
          )}

          <div className="trainer-create-actions">
            <button
              type="button"
              className="pixel-btn"
              onClick={handleToggleCreateForm}
              disabled={isCreating}
            >
              CANCELAR
            </button>
            <button
              type="submit"
              className="pixel-btn primary"
              disabled={isCreating}
            >
              <Save size={14} />
              <span>{isCreating ? 'SALVANDO...' : 'SALVAR TREINADOR'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Trainers Grid */}
      <div className="trainers-grid">
        {filteredTrainers.map((trainer) => {
          const lore = TRAINER_LORE[trainer.name] || {
            title: 'Treinador Pokémon',
            gym: 'Kanto',
            badgeName: 'Insígnias'
          }

          const isManaging = managingTrainerId === trainer.id
          const isConfirmingDelete = confirmDeleteId === trainer.id

          // Resolve pokemon objects for this trainer
          const team = (trainer.pokemonIds || []).map((id) => pokemonMap.get(id)).filter(Boolean)

          // Pokémon available to add to this trainer
          const availableToAdd = sortedPokemonOptions.filter(
            (p) => !(trainer.pokemonIds || []).includes(p.id)
          )

          return (
            <div key={trainer.id} className={`trainer-card pixel-box ${isManaging ? 'managing' : ''}`}>
              {/* Trainer Header */}
              <div className="trainer-card-header">
                <div className="trainer-avatar-box">
                  <span className="trainer-avatar-emoji">
                    {trainer.name.includes('Rocket') ? '🚀' : trainer.badges >= 8 ? '👑' : '🧢'}
                  </span>
                </div>
                <div className="trainer-meta">
                  <h3 className="trainer-name">{trainer.name}</h3>
                  <span className="trainer-title-badge">{lore.title}</span>
                  <span className="trainer-gym-badge">{lore.gym}</span>
                </div>

                <div className="trainer-badges-counter" title={`${trainer.badges} insígnias conquistadas`}>
                  <Award size={18} color="#f59e0b" />
                  <span className="badges-number">{trainer.badges}</span>
                  <span className="badges-text">INSÍGNIAS</span>
                </div>
              </div>

              {/* Gym Badges Display + Manage Toggle */}
              <div className="trainer-badges-bar">
                <div className="trainer-badges-row">
                  {Array.from({ length: 8 }).map((_, i) => (
                    <span
                      key={i}
                      className={`gym-badge-icon ${i < trainer.badges ? 'earned' : 'locked'}`}
                      title={i < trainer.badges ? `Insígnia ${i + 1} Conquistada` : 'Não obtida'}
                    >
                      🏅
                    </span>
                  ))}
                </div>

                {(onUpdateTrainer || onDeleteTrainer || onAddPokemonToTrainer) && (
                  <button
                    type="button"
                    className={`pixel-btn trainer-manage-btn ${isManaging ? 'primary' : ''}`}
                    onClick={() => handleToggleManage(trainer)}
                    title={isManaging ? 'Fechar painel de gerenciamento' : 'Gerenciar treinador e equipe'}
                  >
                    <Settings size={13} />
                    <span>{isManaging ? 'FECHAR' : 'GERENCIAR'}</span>
                  </button>
                )}
              </div>

              {/* Inline Management Panel */}
              {isManaging && (
                <div className="trainer-manage-panel pixel-box-sm">
                  {manageError && (
                    <div className="trainer-inline-error" role="alert">
                      <AlertTriangle size={14} />
                      <span>{manageError}</span>
                    </div>
                  )}

                  {/* Edit Name & Badges */}
                  {onUpdateTrainer && (
                    <form
                      className="trainer-edit-form"
                      onSubmit={(e) => handleUpdateSubmit(e, trainer)}
                    >
                      <div className="trainer-edit-fields">
                        <input
                          type="text"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                          placeholder="Nome"
                          className="trainer-text-input compact"
                          disabled={manageBusy}
                          aria-label="Nome do treinador"
                        />
                        <input
                          type="number"
                          min={0}
                          max={9}
                          value={editBadges}
                          onChange={(e) => setEditBadges(e.target.value)}
                          className="trainer-text-input compact badges-compact"
                          disabled={manageBusy}
                          aria-label="Insígnias do treinador"
                        />
                        <button
                          type="submit"
                          className="pixel-btn primary compact-btn"
                          disabled={manageBusy}
                          title="Salvar nome e insígnias"
                        >
                          <Save size={13} />
                          <span>SALVAR</span>
                        </button>
                      </div>
                    </form>
                  )}

                  {/* Add Pokémon to Team */}
                  {onAddPokemonToTrainer && (
                    <div className="trainer-add-poke-row">
                      <select
                        value={addPokemonSelection}
                        onChange={(e) => setAddPokemonSelection(e.target.value)}
                        className="trainer-select-input compact"
                        disabled={manageBusy}
                        aria-label="Selecionar Pokémon para adicionar à equipe"
                      >
                        <option value="">Adicionar Pokémon à equipe...</option>
                        {availableToAdd.map((p) => (
                          <option key={p.id} value={p.id}>
                            {formatPokemonId(p.id)} - {p.name}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="pixel-btn success compact-btn"
                        onClick={() => handleAddPokemonToTeam(trainer)}
                        disabled={manageBusy || !addPokemonSelection}
                      >
                        <Plus size={13} />
                        <span>ADD</span>
                      </button>
                    </div>
                  )}

                  {/* Delete Trainer with inline confirmation */}
                  {onDeleteTrainer && (
                    <div className="trainer-delete-zone">
                      {!isConfirmingDelete ? (
                        <button
                          type="button"
                          className="pixel-btn danger compact-btn"
                          onClick={() => {
                            soundFx.playBack()
                            setConfirmDeleteId(trainer.id)
                          }}
                          disabled={manageBusy}
                        >
                          <Trash2 size={13} />
                          <span>EXCLUIR TREINADOR</span>
                        </button>
                      ) : (
                        <div className="trainer-delete-confirm">
                          <span className="trainer-delete-msg">
                            CONFIRMAR EXCLUSÃO DE {trainer.name.toUpperCase()}?
                          </span>
                          <div className="trainer-delete-btns">
                            <button
                              type="button"
                              className="pixel-btn compact-btn"
                              onClick={() => setConfirmDeleteId(null)}
                              disabled={manageBusy}
                            >
                              NÃO
                            </button>
                            <button
                              type="button"
                              className="pixel-btn danger compact-btn"
                              onClick={() => handleConfirmDeleteTrainer(trainer.id)}
                              disabled={manageBusy}
                            >
                              {manageBusy ? '...' : 'SIM, EXCLUIR'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}

              {/* Team Section */}
              <div className="trainer-team-section">
                <div className="team-header-line">
                  <span className="team-title">EQUIPE REGISTRADA ({team.length})</span>
                  <span className="team-hint">
                    {isManaging ? 'Clique no X para remover' : 'Clique para inspecionar'}
                  </span>
                </div>

                {team.length === 0 ? (
                  <p className="empty-team-text">
                    Nenhum Pokémon registrado na equipe ainda.
                  </p>
                ) : (
                  <div className="team-pokemon-list">
                    {team.map((poke, index) => (
                      <div
                        key={`${trainer.id}-${poke.id}-${index}`}
                        className="team-pokemon-item pixel-box-sm"
                        onClick={() => handlePokemonClick(poke)}
                        title={`Ver detalhes de ${poke.name}`}
                      >
                        <div className="team-sprite-wrap">
                          <TeamMiniSprite pokemon={poke} />
                        </div>
                        <div className="team-poke-info">
                          <span className="team-poke-id">{formatPokemonId(poke.id)}</span>
                          <span className="team-poke-name">{poke.name}</span>
                          <div className="team-poke-types">
                            {poke.types.map((t) => {
                              const s = getTypeStyle(t.name)
                              return (
                                <span
                                  key={t.name}
                                  className="mini-type-dot"
                                  style={{ backgroundColor: s.bg }}
                                  title={t.name}
                                />
                              )
                            })}
                          </div>
                        </div>

                        {isManaging && onRemovePokemonFromTrainer && (
                          <button
                            type="button"
                            className="team-remove-btn"
                            onClick={(e) => handleRemovePokemonFromTeam(e, trainer.id, poke.id)}
                            title={`Remover ${poke.name} da equipe de ${trainer.name}`}
                            aria-label={`Remover ${poke.name}`}
                            disabled={manageBusy}
                          >
                            <X size={12} />
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
