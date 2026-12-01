package com.backend.service;

import com.backend.model.Pokemon;
import com.backend.model.Trainer;
import com.backend.repository.PokemonRepository;
import com.backend.repository.TrainerRepository;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class TrainerService {

	private final TrainerRepository trainerRepository;
	private final PokemonRepository pokemonRepository;

	public TrainerService(TrainerRepository trainerRepository, PokemonRepository pokemonRepository) {
		this.trainerRepository = trainerRepository;
		this.pokemonRepository = pokemonRepository;
	}

	public List<Trainer> findAll() {
		return trainerRepository.findAllByOrderByIdAsc();
	}

	public Trainer findById(Integer id) {
		return trainerRepository.findById(id)
			.orElseThrow(() -> new ResponseStatusException(
				HttpStatus.NOT_FOUND, "Treinador com ID " + id + " não encontrado."
			));
	}

	public List<Pokemon> findPokemonsByTrainerId(Integer trainerId) {
		Trainer trainer = findById(trainerId);
		List<Integer> pokemonIds = trainer.getPokemonIds();
		if (pokemonIds == null || pokemonIds.isEmpty()) {
			return List.of();
		}

		Map<Integer, Pokemon> pokemonMap = pokemonRepository.findAllById(pokemonIds)
			.stream()
			.collect(Collectors.toMap(Pokemon::getId, Function.identity()));

		List<Pokemon> team = new ArrayList<>();
		for (Integer pokemonId : pokemonIds) {
			Pokemon pokemon = pokemonMap.get(pokemonId);
			if (pokemon != null) {
				team.add(pokemon);
			}
		}
		return team;
	}

	public List<Trainer> findByPokemonId(Integer pokemonId) {
		return trainerRepository.findByPokemonIdsContainingOrderByIdAsc(pokemonId);
	}

	public Trainer create(Trainer trainer) {
		Integer targetId = trainer.getId();
		if (targetId == null) {
			int nextId = trainerRepository.findTopByOrderByIdDesc()
				.map(existing -> existing.getId() + 1)
				.orElse(1);
			trainer.setId(nextId);
		} else if (targetId <= 0) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "O ID do treinador deve ser um número positivo.");
		} else if (trainerRepository.existsById(targetId)) {
			throw new ResponseStatusException(
				HttpStatus.CONFLICT, "Já existe um treinador cadastrado com o ID " + targetId + "."
			);
		}

		trainer.setName(trainer.getName().trim());
		trainer.setPokemonIds(validatePokemonIds(trainer.getPokemonIds()));
		return trainerRepository.save(trainer);
	}

	public Trainer update(Integer id, Trainer payload) {
		Trainer existing = findById(id);
		existing.setName(payload.getName().trim());
		existing.setBadges(payload.getBadges());
		existing.setPokemonIds(validatePokemonIds(payload.getPokemonIds()));
		return trainerRepository.save(existing);
	}

	public Trainer addPokemonToTrainer(Integer trainerId, Integer pokemonId) {
		Trainer trainer = findById(trainerId);
		if (!pokemonRepository.existsById(pokemonId)) {
			throw new ResponseStatusException(
				HttpStatus.NOT_FOUND, "Pokémon com ID " + pokemonId + " não encontrado."
			);
		}
		List<Integer> updated = new ArrayList<>(trainer.getPokemonIds());
		updated.add(pokemonId);
		trainer.setPokemonIds(updated);
		return trainerRepository.save(trainer);
	}

	public Trainer removePokemonFromTrainer(Integer trainerId, Integer pokemonId) {
		Trainer trainer = findById(trainerId);
		List<Integer> updated = new ArrayList<>(trainer.getPokemonIds());
		int index = updated.indexOf(pokemonId);
		if (index >= 0) {
			updated.remove(index);
			trainer.setPokemonIds(updated);
			return trainerRepository.save(trainer);
		}
		return trainer;
	}

	public void delete(Integer id) {
		if (!trainerRepository.existsById(id)) {
			throw new ResponseStatusException(
				HttpStatus.NOT_FOUND, "Treinador com ID " + id + " não encontrado."
			);
		}
		trainerRepository.deleteById(id);
	}

	private List<Integer> validatePokemonIds(List<Integer> rawIds) {
		if (rawIds == null) {
			return new ArrayList<>();
		}
		return rawIds.stream()
			.filter(Objects::nonNull)
			.toList();
	}
}
