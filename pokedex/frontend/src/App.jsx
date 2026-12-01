import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { RefreshCw, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react'
import Header from './components/Header'
import SearchBar from './components/SearchBar'
import TypeFilter from './components/TypeFilter'
import SortControl from './components/SortControl'
import PokemonList from './components/PokemonList'
import PokemonDetailsModal from './components/PokemonDetailsModal'
import PokemonFormModal from './components/PokemonFormModal'
import TrainersView from './components/TrainersView'
import PokemonComparison from './components/PokemonComparison'
import GameBoyShell from './components/GameBoyShell'
import { soundFx } from './utils/soundEffects'
import { calculateBST } from './utils/pokemonHelpers'
import * as api from './services/api'
import './App.css'

export default function App() {
  // Remote API data state
  const [allPokemon, setAllPokemon] = useState([])
  const [apiSearchResult, setApiSearchResult] = useState({ key: '', items: null })
  const [allTypes, setAllTypes] = useState([])
  const [allTrainers, setAllTrainers] = useState([])

  // Loading & Error feedback state
  const [loadingInitial, setLoadingInitial] = useState(true)
  const [reloadTick, setReloadTick] = useState(0)
  const [searchVersion, setSearchVersion] = useState(0)
  const [apiError, setApiError] = useState('')
  const [toast, setToast] = useState(null)
  const toastTimerRef = useRef(null)

  // CRUD Modal state (Create / Edit Pokémon)
  const [formModalState, setFormModalState] = useState({
    open: false,
    mode: 'create',
    pokemon: null
  })
  const [confirmDeleteOnOpen, setConfirmDeleteOnOpen] = useState(false)

  // Main navigation tab: 'pokedex' | 'trainers' | 'battle'
  const [activeTab, setActiveTab] = useState('pokedex')

  // Search & Filter state
  const [searchTerm, setSearchTerm] = useState('')
  const [debouncedSearchTerm, setDebouncedSearchTerm] = useState('')
  const [selectedType, setSelectedType] = useState('')

  // Sorting state
  const [sortBy, setSortBy] = useState('id')
  const [sortOrder, setSortOrder] = useState('asc')

  // Favorites state persisted in localStorage
  const [favorites, setFavorites] = useState(() => {
    try {
      const saved = localStorage.getItem('pokedex_retro_favorites')
      return saved ? JSON.parse(saved) : []
    } catch {
      return []
    }
  })

  const [showOnlyFavorites, setShowOnlyFavorites] = useState(false)

  // Visual Sprite Style: 'artwork' | 'retro' | 'pixel'
  const [spriteStyle, setSpriteStyle] = useState('artwork')

  // Selected Pokemon for Details Modal
  const [selectedPokemon, setSelectedPokemon] = useState(null)

  // Compare List for Battle Arena (up to 2 pokemon)
  const [compareList, setCompareList] = useState([])

  // Theme state: 'kanto' | 'dmg' | 'color' | 'dark'
  const [currentTheme, setCurrentTheme] = useState(() => {
    return localStorage.getItem('pokedex_retro_theme') || 'kanto'
  })

  // Sound Muted state
  const [isMuted, setIsMuted] = useState(() => soundFx.isMuted())

  // GameBoy Handheld Shell Frame vs Full-Screen Mode
  const [isConsoleFrame, setIsConsoleFrame] = useState(() => {
    const saved = localStorage.getItem('pokedex_console_frame')
    return saved !== null ? saved === 'true' : false
  })

  // Toast helper
  const showToast = useCallback((message, type = 'success') => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current)
    }
    setToast({ message, type })
    toastTimerRef.current = setTimeout(() => {
      setToast(null)
    }, 3800)
  }, [])

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current)
      }
    }
  }, [])

  // Fetch initial dataset (Pokémon, Types, Trainers) from Spring Boot API
  useEffect(() => {
    const controller = new AbortController()
    let active = true

    const fetchAll = async () => {
      try {
        const [typesData, trainersData] = await Promise.all([
          api.getTypes({ signal: controller.signal }),
          api.getTrainers({ signal: controller.signal })
        ])
        const pokemonData = await api.getPokemons({ signal: controller.signal }, typesData)

        if (!active) return
        setAllTypes(typesData)
        setAllTrainers(trainersData)
        setAllPokemon(pokemonData)
        setApiError('')
      } catch (err) {
        if (err.name === 'AbortError' || !active) return
        setApiError(err.message || 'Erro ao carregar dados da Pokédex.')
      } finally {
        if (active) {
          setLoadingInitial(false)
        }
      }
    }

    fetchAll()

    return () => {
      active = false
      controller.abort()
    }
  }, [reloadTick])

  // Debounce search term (~250ms) before querying the API
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchTerm(searchTerm)
    }, 250)
    return () => clearTimeout(timer)
  }, [searchTerm])

  const hasActiveApiQuery = Boolean(debouncedSearchTerm.trim() || selectedType.trim())
  const currentQueryKey = `${debouncedSearchTerm.trim()}|${selectedType.trim()}|${reloadTick}|${searchVersion}`

  // Query Spring Boot REST API dynamically when searchTerm or selectedType changes
  useEffect(() => {
    if (loadingInitial || !hasActiveApiQuery) return

    const controller = new AbortController()
    let active = true

    const fetchFiltered = async () => {
      try {
        const result = await api.getPokemons(
          {
            name: debouncedSearchTerm,
            type: selectedType,
            signal: controller.signal
          },
          allTypes
        )
        if (active) {
          setApiSearchResult({ key: currentQueryKey, items: result })
          setApiError('')
        }
      } catch (err) {
        if (err.name === 'AbortError') return
        if (active) {
          setApiSearchResult({ key: currentQueryKey, items: [] })
          setApiError(err.message || 'Erro ao filtrar Pokémon na API.')
        }
      }
    }

    fetchFiltered()

    return () => {
      active = false
      controller.abort()
    }
  }, [hasActiveApiQuery, currentQueryKey, debouncedSearchTerm, selectedType, loadingInitial, allTypes])

  const isSearchingApi = !loadingInitial && hasActiveApiQuery && apiSearchResult.key !== currentQueryKey
  const displayedPokemon = useMemo(() => {
    if (hasActiveApiQuery && apiSearchResult.key === currentQueryKey) {
      return apiSearchResult.items || []
    }
    return allPokemon
  }, [hasActiveApiQuery, apiSearchResult, currentQueryKey, allPokemon])

  // Synchronize theme attribute to <html> element
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', currentTheme)
    localStorage.setItem('pokedex_retro_theme', currentTheme)
  }, [currentTheme])

  // Persist console frame preference
  useEffect(() => {
    localStorage.setItem('pokedex_console_frame', String(isConsoleFrame))
  }, [isConsoleFrame])

  // Persist favorites
  useEffect(() => {
    try {
      localStorage.setItem('pokedex_retro_favorites', JSON.stringify(favorites))
    } catch {
      // Ignore storage errors
    }
  }, [favorites])

  // Toggle Favorite
  const handleToggleFavorite = useCallback((id) => {
    setFavorites((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    )
  }, [])

  // Toggle Pokémon in Comparison list
  const handleToggleCompare = useCallback((pokemon) => {
    setCompareList((prev) => {
      const exists = prev.some((p) => p.id === pokemon.id)
      if (exists) {
        return prev.filter((p) => p.id !== pokemon.id)
      }
      if (prev.length >= 2) {
        return [prev[0], pokemon]
      }
      return [...prev, pokemon]
    })
  }, [])

  // Sound Mute Toggle
  const handleToggleMute = useCallback(() => {
    const next = soundFx.toggleMute()
    setIsMuted(next)
  }, [])

  // Apply favorites filter & client-side sorting over API results
  const filteredAndSortedPokemon = useMemo(() => {
    return displayedPokemon
      .filter((p) => {
        if (showOnlyFavorites && !favorites.includes(p.id)) {
          return false
        }
        return true
      })
      .sort((a, b) => {
        let diff = 0
        if (sortBy === 'id') {
          diff = a.id - b.id
        } else if (sortBy === 'name') {
          diff = a.name.localeCompare(b.name)
        } else if (sortBy === 'bst') {
          diff = calculateBST(a.stats) - calculateBST(b.stats)
        } else if (a.stats[sortBy] !== undefined && b.stats[sortBy] !== undefined) {
          diff = a.stats[sortBy] - b.stats[sortBy]
        }

        return sortOrder === 'asc' ? diff : -diff
      })
  }, [displayedPokemon, showOnlyFavorites, favorites, sortBy, sortOrder])

  // Modal navigation handlers
  const currentModalIndex = useMemo(() => {
    if (!selectedPokemon) return -1
    return filteredAndSortedPokemon.findIndex((p) => p.id === selectedPokemon.id)
  }, [selectedPokemon, filteredAndSortedPokemon])

  const handleNavigatePrev = useCallback(() => {
    if (filteredAndSortedPokemon.length === 0) return
    const prevIndex =
      currentModalIndex <= 0
        ? filteredAndSortedPokemon.length - 1
        : currentModalIndex - 1
    setSelectedPokemon(filteredAndSortedPokemon[prevIndex])
  }, [currentModalIndex, filteredAndSortedPokemon])

  const handleNavigateNext = useCallback(() => {
    if (filteredAndSortedPokemon.length === 0) return
    const nextIndex =
      currentModalIndex >= filteredAndSortedPokemon.length - 1
        ? 0
        : currentModalIndex + 1
    setSelectedPokemon(filteredAndSortedPokemon[nextIndex])
  }, [currentModalIndex, filteredAndSortedPokemon])

  // Random Pokémon dice button
  const handlePickRandom = useCallback(() => {
    if (allPokemon.length === 0) return
    const randomIndex = Math.floor(Math.random() * allPokemon.length)
    setSelectedPokemon(allPokemon[randomIndex])
  }, [allPokemon])

  // Reset Filters
  const handleResetFilters = useCallback(() => {
    setSearchTerm('')
    setDebouncedSearchTerm('')
    setSelectedType('')
    setShowOnlyFavorites(false)
    setSortBy('id')
    setSortOrder('asc')
  }, [])

  const handleRetryConnection = useCallback(() => {
    soundFx.playClick()
    setLoadingInitial(true)
    setApiError('')
    setReloadTick((prev) => prev + 1)
    showToast('Reconectando à API Spring Boot...', 'info')
  }, [showToast])

  // Refresh Pokémon & Trainers lists cleanly after any CRUD mutation
  const refreshCatalogFromApi = useCallback(async () => {
    const [freshPokemon, freshTrainers] = await Promise.all([
      api.getPokemons({}, allTypes),
      api.getTrainers()
    ])
    setAllPokemon(freshPokemon)
    setAllTrainers(freshTrainers)
    setSearchVersion((prev) => prev + 1)
    return { freshPokemon, freshTrainers }
  }, [allTypes])

  // Open Details Modal normally (without delete confirm active) and refresh via GET /api/pokemons/{id}
  const handleOpenDetails = useCallback((pokemon) => {
    setConfirmDeleteOnOpen(false)
    setSelectedPokemon(pokemon)
    if (!pokemon?.id) return
    api.getPokemonById(pokemon.id, allTypes)
      .then((fresh) => {
        if (!fresh) return
        setSelectedPokemon((current) =>
          current && current.id === fresh.id ? fresh : current
        )
      })
      .catch(() => {
        // Mantém os dados já carregados caso ocorra falha pontual
      })
  }, [allTypes])

  // Open Create Pokémon Modal
  const handleOpenCreatePokemon = useCallback(() => {
    setFormModalState({ open: true, mode: 'create', pokemon: null })
  }, [])

  // Open Edit Pokémon Modal
  const handleOpenEditPokemon = useCallback((pokemon) => {
    setFormModalState({ open: true, mode: 'edit', pokemon })
  }, [])

  // Quick delete from card opens Details Modal with inline confirmation active
  const handleRequestDeletePokemon = useCallback((pokemon) => {
    setConfirmDeleteOnOpen(true)
    setSelectedPokemon(pokemon)
  }, [])

  // Persist Create / Update Pokémon via API
  const handleSavePokemon = useCallback(async (payload) => {
    if (formModalState.mode === 'edit' && formModalState.pokemon) {
      const updated = await api.updatePokemon(formModalState.pokemon.id, payload, allTypes)
      await refreshCatalogFromApi()
      setCompareList((prev) =>
        prev.map((item) => (item.id === updated.id ? updated : item))
      )
      setSelectedPokemon((prev) => (prev && prev.id === updated.id ? updated : prev))
      setFormModalState({ open: false, mode: 'create', pokemon: null })
      showToast(`Pokémon #${String(updated.id).padStart(3, '0')} (${updated.name}) atualizado!`, 'success')
    } else {
      const created = await api.createPokemon(payload, allTypes)
      await refreshCatalogFromApi()
      setFormModalState({ open: false, mode: 'create', pokemon: null })
      setActiveTab('pokedex')
      showToast(`Pokémon #${String(created.id).padStart(3, '0')} (${created.name}) cadastrado!`, 'success')
    }
  }, [formModalState, allTypes, refreshCatalogFromApi, showToast])

  // Persist Delete Pokémon via API
  const handleDeletePokemon = useCallback(async (id) => {
    const targetName = selectedPokemon?.id === id ? selectedPokemon.name : `#${id}`
    await api.deletePokemon(id)
    setSelectedPokemon(null)
    setConfirmDeleteOnOpen(false)
    setFavorites((prev) => prev.filter((favId) => favId !== id))
    setCompareList((prev) => prev.filter((item) => item.id !== id))
    await refreshCatalogFromApi()
    soundFx.playBack()
    showToast(`Pokémon ${targetName} excluído da Pokédex!`, 'info')
  }, [selectedPokemon, refreshCatalogFromApi, showToast])

  // Trainers CRUD & Team Management via API
  const refreshTrainersFromApi = useCallback(async () => {
    const freshTrainers = await api.getTrainers()
    setAllTrainers(freshTrainers)
    return freshTrainers
  }, [])

  const handleCreateTrainer = useCallback(async (trainerData) => {
    const created = await api.createTrainer(trainerData)
    await refreshTrainersFromApi()
    showToast(`Treinador ${created.name} cadastrado!`, 'success')
    return created
  }, [refreshTrainersFromApi, showToast])

  const handleUpdateTrainer = useCallback(async (trainerId, trainerData) => {
    const updated = await api.updateTrainer(trainerId, trainerData)
    await refreshTrainersFromApi()
    showToast(`Treinador ${updated.name} atualizado!`, 'success')
    return updated
  }, [refreshTrainersFromApi, showToast])

  const handleDeleteTrainer = useCallback(async (trainerId) => {
    const target = allTrainers.find((t) => t.id === trainerId)
    await api.deleteTrainer(trainerId)
    await refreshTrainersFromApi()
    showToast(`Treinador ${target?.name || `#${trainerId}`} removido!`, 'info')
  }, [allTrainers, refreshTrainersFromApi, showToast])

  const handleAddPokemonToTrainer = useCallback(async (trainerId, pokemonId) => {
    const updated = await api.addPokemonToTrainer(trainerId, pokemonId)
    await refreshTrainersFromApi()
    const poke = allPokemon.find((p) => p.id === pokemonId)
    showToast(
      `${poke?.name || `#${pokemonId}`} adicionado à equipe de ${updated.name}!`,
      'success'
    )
    return updated
  }, [allPokemon, refreshTrainersFromApi, showToast])

  const handleRemovePokemonFromTrainer = useCallback(async (trainerId, pokemonId) => {
    const updated = await api.removePokemonFromTrainer(trainerId, pokemonId)
    await refreshTrainersFromApi()
    const poke = allPokemon.find((p) => p.id === pokemonId)
    showToast(
      `${poke?.name || `#${pokemonId}`} removido da equipe de ${updated.name}.`,
      'info'
    )
    return updated
  }, [allPokemon, refreshTrainersFromApi, showToast])

  // Content to render depending on activeTab
  const renderTabContent = () => {
    if (loadingInitial) {
      return (
        <div className="api-loading-box pixel-box" role="status" aria-live="polite">
          <div className="retro-spinner" aria-hidden="true">⚡</div>
          <h2 className="api-loading-title">CONECTANDO À POKÉDEX API...</h2>
          <p className="api-loading-sub">
            Carregando Pokémon, tipos e treinadores do MongoDB Atlas via Spring Boot.
          </p>
        </div>
      )
    }

    if (activeTab === 'trainers') {
      return (
        <TrainersView
          trainers={allTrainers}
          allPokemon={allPokemon}
          onSelectPokemon={handleOpenDetails}
          onCreateTrainer={handleCreateTrainer}
          onUpdateTrainer={handleUpdateTrainer}
          onDeleteTrainer={handleDeleteTrainer}
          onAddPokemonToTrainer={handleAddPokemonToTrainer}
          onRemovePokemonFromTrainer={handleRemovePokemonFromTrainer}
        />
      )
    }

    if (activeTab === 'battle') {
      return (
        <PokemonComparison
          allPokemon={allPokemon}
          compareList={compareList}
          onSetCompareList={setCompareList}
          onOpenDetails={handleOpenDetails}
        />
      )
    }

    // Default: 'pokedex'
    return (
      <>
        {/* Search Bar */}
        <SearchBar
          searchTerm={searchTerm}
          setSearchTerm={setSearchTerm}
          totalResults={filteredAndSortedPokemon.length}
          totalPokemon={allPokemon.length}
        />

        {/* Type Filter */}
        <TypeFilter
          types={allTypes}
          selectedType={selectedType}
          onSelectType={setSelectedType}
          pokemonList={allPokemon}
        />

        {/* Sort & Display Controls */}
        <SortControl
          sortBy={sortBy}
          setSortBy={setSortBy}
          sortOrder={sortOrder}
          setSortOrder={setSortOrder}
          showOnlyFavorites={showOnlyFavorites}
          setShowOnlyFavorites={setShowOnlyFavorites}
          favoritesCount={favorites.length}
          spriteStyle={spriteStyle}
          setSpriteStyle={setSpriteStyle}
        />

        {isSearchingApi && (
          <div className="api-inline-status pixel-box-sm" role="status">
            <RefreshCw size={13} className="spin-icon" />
            <span>CONSULTANDO API SPRING BOOT...</span>
          </div>
        )}

        {/* Pokemon Cards List */}
        <PokemonList
          pokemon={filteredAndSortedPokemon}
          favorites={favorites}
          onToggleFavorite={handleToggleFavorite}
          compareList={compareList}
          onToggleCompare={handleToggleCompare}
          onOpenDetails={handleOpenDetails}
          onEditPokemon={handleOpenEditPokemon}
          onRequestDelete={handleRequestDeletePokemon}
          spriteStyle={spriteStyle}
          onResetFilters={handleResetFilters}
        />
      </>
    )
  }

  const mainView = (
    <div className="main-content-area">
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentTheme={currentTheme}
        setCurrentTheme={setCurrentTheme}
        isMuted={isMuted}
        onToggleMute={handleToggleMute}
        onPickRandom={handlePickRandom}
        onCreatePokemon={handleOpenCreatePokemon}
        isConsoleFrame={isConsoleFrame}
        setIsConsoleFrame={setIsConsoleFrame}
      />

      {apiError && (
        <div className="api-error-banner pixel-box" role="alert">
          <div className="api-error-content">
            <AlertTriangle size={20} className="api-error-icon" />
            <div>
              <strong className="api-error-title">FALHA NA COMUNICAÇÃO COM A API</strong>
              <p className="api-error-message">{apiError}</p>
            </div>
          </div>
          <button
            type="button"
            className="pixel-btn primary"
            onClick={handleRetryConnection}
          >
            <RefreshCw size={14} />
            <span>TENTAR NOVAMENTE</span>
          </button>
        </div>
      )}

      {renderTabContent()}
    </div>
  )

  return (
    <div className="app-root">
      {isConsoleFrame ? (
        <GameBoyShell
          onDpadUp={() => {}}
          onDpadDown={() => {}}
          onDpadLeft={() => {
            if (activeTab === 'battle') setActiveTab('trainers')
            else if (activeTab === 'trainers') setActiveTab('pokedex')
          }}
          onDpadRight={() => {
            if (activeTab === 'pokedex') setActiveTab('trainers')
            else if (activeTab === 'trainers') setActiveTab('battle')
          }}
          onBtnA={() => {
            if (!selectedPokemon && filteredAndSortedPokemon.length > 0) {
              setSelectedPokemon(filteredAndSortedPokemon[0])
            }
          }}
          onBtnB={() => {
            if (selectedPokemon) setSelectedPokemon(null)
          }}
          onSelect={() => {
            const themes = ['kanto', 'dmg', 'color', 'dark']
            const nextIdx = (themes.indexOf(currentTheme) + 1) % themes.length
            setCurrentTheme(themes[nextIdx])
          }}
          onStart={handlePickRandom}
        >
          {mainView}
        </GameBoyShell>
      ) : (
        <div className="standalone-viewport scanlines">
          {mainView}
        </div>
      )}

      {/* Details Modal */}
      {selectedPokemon && (
        <PokemonDetailsModal
          pokemon={selectedPokemon}
          onClose={() => {
            setSelectedPokemon(null)
            setConfirmDeleteOnOpen(false)
          }}
          isFavorite={favorites.includes(selectedPokemon.id)}
          onToggleFavorite={handleToggleFavorite}
          isSelectedForCompare={compareList.some((p) => p.id === selectedPokemon.id)}
          onToggleCompare={handleToggleCompare}
          onNavigatePrev={handleNavigatePrev}
          onNavigateNext={handleNavigateNext}
          onEdit={handleOpenEditPokemon}
          onDelete={handleDeletePokemon}
          initialConfirmDelete={confirmDeleteOnOpen}
          trainers={allTrainers}
        />
      )}

      {/* Create / Edit Pokémon Modal */}
      {formModalState.open && (
        <PokemonFormModal
          key={`${formModalState.mode}-${formModalState.pokemon?.id ?? 'new'}`}
          mode={formModalState.mode}
          initialPokemon={formModalState.pokemon}
          allTypes={allTypes}
          onClose={() => setFormModalState({ open: false, mode: 'create', pokemon: null })}
          onSubmit={handleSavePokemon}
        />
      )}

      {/* Retro Toast Notification */}
      {toast && (
        <div
          className={`retro-toast pixel-box ${toast.type}`}
          role="status"
          aria-live="polite"
        >
          {toast.type === 'error' ? (
            <AlertTriangle size={16} />
          ) : toast.type === 'info' ? (
            <Info size={16} />
          ) : (
            <CheckCircle2 size={16} />
          )}
          <span className="retro-toast-text">{toast.message}</span>
          <button
            type="button"
            className="retro-toast-close"
            onClick={() => setToast(null)}
            aria-label="Fechar notificação"
          >
            <X size={14} />
          </button>
        </div>
      )}

      {/* Footer */}
      <footer className="app-footer">
        <p className="footer-text">
          🎮 POKÉDEX GAMEBOY 2D • DESENVOLVIMENTO E INTEGRAÇÃO DE APLICAÇÕES WEB (DIAW)
        </p>
        <p className="footer-subtext">
          Full Stack: React + Vite • Spring Boot • MongoDB Atlas • Áudio Chiptune Web Audio API
        </p>
      </footer>
    </div>
  )
}
