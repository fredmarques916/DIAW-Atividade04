const RAW_API_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api'
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '')

/**
 * Converte um documento Pokemon flat retornado pelo Spring Boot
 * para o formato esperado pelos componentes do frontend.
 */
export function adaptPokemonFromApi(dto, typesCatalog = []) {
  if (!dto) return null

  const typeIdByName = new Map(
    typesCatalog.map((t) => [String(t.name || '').toLowerCase(), t.id])
  )

  const normalizedTypes = (dto.types || []).map((t, index) => {
    if (typeof t === 'string') {
      const matchedId = typeIdByName.get(t.toLowerCase())
      return { id: matchedId ?? `${t}-${index}`, name: t }
    }
    return {
      id: t.id ?? typeIdByName.get(String(t.name || '').toLowerCase()) ?? index,
      name: t.name
    }
  })

  return {
    id: dto.id,
    name: dto.name,
    stats: {
      hp: Number(dto.hp ?? dto.stats?.hp ?? 0),
      attack: Number(dto.attack ?? dto.stats?.attack ?? 0),
      defense: Number(dto.defense ?? dto.stats?.defense ?? 0),
      specialAttack: Number(dto.specialAttack ?? dto.stats?.specialAttack ?? 0),
      specialDefense: Number(dto.specialDefense ?? dto.stats?.specialDefense ?? 0),
      speed: Number(dto.speed ?? dto.stats?.speed ?? 0)
    },
    types: normalizedTypes
  }
}

/**
 * Converte um payload de formulário do frontend para o formato DTO flat
 * esperado pela API Spring Boot.
 */
export function adaptPokemonToApi(form) {
  const stats = form.stats || form
  const types = (form.types || []).map((t) =>
    typeof t === 'string' ? t : t.name
  ).filter(Boolean)

  const payload = {
    name: String(form.name || '').trim(),
    hp: Number(stats.hp),
    attack: Number(stats.attack),
    defense: Number(stats.defense),
    specialAttack: Number(stats.specialAttack),
    specialDefense: Number(stats.specialDefense),
    speed: Number(stats.speed),
    types
  }

  if (form.id !== undefined && form.id !== null && String(form.id).trim() !== '') {
    payload.id = Number(form.id)
  }

  return payload
}

async function parseErrorResponse(response) {
  let message = `Erro na API (HTTP ${response.status})`
  try {
    const contentType = response.headers.get('content-type') || ''
    if (contentType.includes('application/json')) {
      const data = await response.json()
      message = data.message || data.error || message
    } else {
      const text = await response.text()
      if (text) message = text
    }
  } catch {
    // Mantém mensagem padrão caso o corpo não seja legível
  }

  const error = new Error(message)
  error.status = response.status
  return error
}

async function request(path, options = {}) {
  const url = `${API_BASE_URL}${path}`
  const { headers, ...rest } = options

  let response
  try {
    response = await fetch(url, {
      ...rest,
      headers: {
        Accept: 'application/json',
        ...(rest.body ? { 'Content-Type': 'application/json' } : {}),
        ...headers
      }
    })
  } catch (err) {
    if (err.name === 'AbortError') {
      throw err
    }
    const netErr = new Error(
      `Não foi possível conectar ao servidor (${API_BASE_URL}). Verifique se o backend Spring Boot está em execução.`
    )
    netErr.isNetworkError = true
    throw netErr
  }

  if (!response.ok) {
    throw await parseErrorResponse(response)
  }

  if (response.status === 204) {
    return null
  }

  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    return response.json()
  }
  return null
}

// ============================================================================
// POKÉMON ENDPOINTS
// ============================================================================

export async function getPokemons({ name = '', type = '', signal } = {}, typesCatalog = []) {
  const trimmedName = String(name || '').trim()
  const trimmedType = String(type || '').trim()
  const isPureDigits = /^\d+$/.test(trimmedName)

  // Busca por ID exato via GET /api/pokemons/{id}
  if (trimmedName && isPureDigits) {
    try {
      const dto = await request(`/pokemons/${Number(trimmedName)}`, { signal })
      const adapted = adaptPokemonFromApi(dto, typesCatalog)
      if (!adapted) return []
      if (trimmedType) {
        const matchesType = adapted.types.some(
          (t) => t.name.toLowerCase() === trimmedType.toLowerCase()
        )
        return matchesType ? [adapted] : []
      }
      return [adapted]
    } catch (err) {
      if (err.status === 404) {
        // Fallback para correspondência parcial de ID (ex: "2" encontra #002, #012, #020...)
        const allDtos = await request(
          trimmedType ? `/pokemons/type/${encodeURIComponent(trimmedType)}` : '/pokemons',
          { signal }
        )
        return (allDtos || [])
          .filter((p) => String(p.id).includes(trimmedName))
          .map((dto) => adaptPokemonFromApi(dto, typesCatalog))
      }
      throw err
    }
  }

  let path = '/pokemons'
  if (trimmedName && trimmedType) {
    const params = new URLSearchParams({
      name: trimmedName,
      type: trimmedType
    })
    path = `/pokemons?${params.toString()}`
  } else if (trimmedType) {
    path = `/pokemons/type/${encodeURIComponent(trimmedType)}`
  } else if (trimmedName) {
    const params = new URLSearchParams({ name: trimmedName })
    path = `/pokemons/search?${params.toString()}`
  }

  const dtos = await request(path, { signal })
  return (dtos || []).map((dto) => adaptPokemonFromApi(dto, typesCatalog))
}

export async function getPokemonById(id, typesCatalog = []) {
  const dto = await request(`/pokemons/${id}`)
  return adaptPokemonFromApi(dto, typesCatalog)
}

export async function createPokemon(pokemonForm, typesCatalog = []) {
  const payload = adaptPokemonToApi(pokemonForm)
  const created = await request('/pokemons', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
  return adaptPokemonFromApi(created, typesCatalog)
}

export async function updatePokemon(id, pokemonForm, typesCatalog = []) {
  const payload = adaptPokemonToApi({ ...pokemonForm, id })
  const updated = await request(`/pokemons/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  })
  return adaptPokemonFromApi(updated, typesCatalog)
}

export async function deletePokemon(id) {
  await request(`/pokemons/${id}`, {
    method: 'DELETE'
  })
}

// ============================================================================
// TYPES ENDPOINTS
// ============================================================================

export async function getTypes({ signal } = {}) {
  const types = await request('/types', { signal })
  return types || []
}

// ============================================================================
// TRAINERS ENDPOINTS
// ============================================================================

export async function getTrainers({ signal } = {}) {
  const trainers = await request('/trainers', { signal })
  return trainers || []
}

export async function getTrainerById(id) {
  return request(`/trainers/${id}`)
}

export async function getTrainerPokemons(id, typesCatalog = []) {
  const dtos = await request(`/trainers/${id}/pokemons`)
  return (dtos || []).map((dto) => adaptPokemonFromApi(dto, typesCatalog))
}

export async function getTrainersByPokemon(pokemonId) {
  const trainers = await request(`/trainers/pokemon/${pokemonId}`)
  return trainers || []
}

export async function createTrainer(trainerData) {
  const payload = {
    name: String(trainerData.name || '').trim(),
    badges: Number(trainerData.badges ?? 0),
    pokemonIds: (trainerData.pokemonIds || []).map(Number)
  }
  return request('/trainers', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
}

export async function updateTrainer(id, trainerData) {
  const payload = {
    id: Number(id),
    name: String(trainerData.name || '').trim(),
    badges: Number(trainerData.badges ?? 0),
    pokemonIds: (trainerData.pokemonIds || []).map(Number)
  }
  return request(`/trainers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload)
  })
}

export async function deleteTrainer(id) {
  await request(`/trainers/${id}`, {
    method: 'DELETE'
  })
}

export async function addPokemonToTrainer(trainerId, pokemonId) {
  return request(`/trainers/${trainerId}/pokemons/${pokemonId}`, {
    method: 'POST'
  })
}

export async function removePokemonFromTrainer(trainerId, pokemonId) {
  return request(`/trainers/${trainerId}/pokemons/${pokemonId}`, {
    method: 'DELETE'
  })
}
