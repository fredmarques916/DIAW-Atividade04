package com.backend.service;

import com.backend.model.Pokemon;
import com.backend.model.Trainer;
import com.backend.repository.PokemonRepository;
import com.backend.repository.TrainerRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;
import java.util.regex.Pattern;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class PokemonService {

	private static final Sort SORT_BY_ID_ASC = Sort.by(Sort.Direction.ASC, "id");

	private final PokemonRepository pokemonRepository;
	private final TrainerRepository trainerRepository;

	public PokemonService(PokemonRepository pokemonRepository, TrainerRepository trainerRepository) {
		this.pokemonRepository = pokemonRepository;
		this.trainerRepository = trainerRepository;
	}

	public List<Pokemon> findAll(String name, String type) {
		boolean hasName = name != null && !name.isBlank();
		boolean hasType = type != null && !type.isBlank();

		if (hasName && hasType) {
			return pokemonRepository.findByNameAndTypeRegex(
				Pattern.quote(name.trim()),
				"^" + Pattern.quote(type.trim()) + "$",
				SORT_BY_ID_ASC
			);
		}
		if (hasName) {
			return searchByName(name);
		}
		if (hasType) {
			return findByType(type);
		}
		return pokemonRepository.findAllByOrderByIdAsc();
	}

	public Pokemon findById(Integer id) {
		return pokemonRepository.findById(id)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND, "Pokémon com ID " + id + " não encontrado."
			));
	}

	public List<Pokemon> findByType(String type) {
		if (type == null || type.isBlank()) {
			return pokemonRepository.findAllByOrderByIdAsc();
		}
		return pokemonRepository.findByTypeRegex("^" + Pattern.quote(type.trim()) + "$", SORT_BY_ID_ASC);
	}

	public List<Pokemon> searchByName(String name) {
		if (name == null || name.isBlank()) {
			return pokemonRepository.findAllByOrderByIdAsc();
		}
		return pokemonRepository.findByNameRegex(Pattern.quote(name.trim()), SORT_BY_ID_ASC);
	}

	public Pokemon create(Pokemon pokemon) {
		Integer targetId = pokemon.getId();
		if (targetId == null) {
			int nextId = pokemonRepository.findTopByOrderByIdDesc()
				.map(existing -> existing.getId() + 1)
				.orElse(1);
			pokemon.setId(nextId);
		} else if (targetId <= 0) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O ID do Pokémon deve ser um número positivo.");
		} else if (pokemonRepository.existsById(targetId)) {
			throw new ResponseStatusException(
				HttpStatus.CONFLICT, "Já existe um Pokémon cadastrado com o ID " + targetId + "."
			);
		}

		pokemon.setName(pokemon.getName().trim());
		pokemon.setTypes(sanitizeTypes(pokemon.getTypes()));
		return pokemonRepository.save(pokemon);
	}

	public Pokemon update(Integer id, Pokemon payload) {
		Pokemon existing = findById(id);
		existing.setName(payload.getName().trim());
		existing.setHp(payload.getHp());
		existing.setAttack(payload.getAttack());
		existing.setDefense(payload.getDefense());
		existing.setSpecialAttack(payload.getSpecialAttack());
		existing.setSpecialDefense(payload.getSpecialDefense());
		existing.setSpeed(payload.getSpeed());
		existing.setTypes(sanitizeTypes(payload.getTypes()));
		return pokemonRepository.save(existing);
	}

	public void delete(Integer id) {
		if (!pokemonRepository.existsById(id)) {
			throw new ResponseStatusException(
				HttpStatus.NOT_FOUND, "Pokémon com ID " + id + " não encontrado."
			);
		}
		pokemonRepository.deleteById(id);

		// Remove referências desse Pokémon nas equipes dos treinadores
		List<Trainer> affectedTrainers = trainerRepository.findByPokemonIdsContainingOrderByIdAsc(id);
		for (Trainer trainer : affectedTrainers) {
			List<Integer> updatedIds = new ArrayList<>(trainer.getPokemonIds());
			updatedIds.removeIf(pokeId -> Objects.equals(pokeId, id));
			trainer.setPokemonIds(updatedIds);
			trainerRepository.save(trainer);
		}
	}

	private List<String> sanitizeTypes(List<String> rawTypes) {
		if (rawTypes == null) {
			return new ArrayList<>();
		}
		return rawTypes.stream()
			.filter(Objects::nonNull)
			.map(String::trim)
			.filter(t -> !t.isEmpty())
			.distinct()
			.toList();
	}
}
