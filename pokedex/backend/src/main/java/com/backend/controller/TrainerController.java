package com.backend.controller;

import com.backend.model.Pokemon;
import com.backend.model.Trainer;
import com.backend.service.TrainerService;
import jakarta.validation.Valid;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/trainers")
public class TrainerController {

	private final TrainerService trainerService;

	public TrainerController(TrainerService trainerService) {
		this.trainerService = trainerService;
	}

	@GetMapping
	public List<Trainer> findAll() {
		return trainerService.findAll();
	}

	@GetMapping("/{id}")
	public Trainer findById(@PathVariable Integer id) {
		return trainerService.findById(id);
	}

	@GetMapping("/{id}/pokemons")
	public List<Pokemon> findPokemonsByTrainerId(@PathVariable Integer id) {
		return trainerService.findPokemonsByTrainerId(id);
	}

	@GetMapping("/pokemon/{pokemonId}")
	public List<Trainer> findByPokemonId(@PathVariable Integer pokemonId) {
		return trainerService.findByPokemonId(pokemonId);
	}

	@PostMapping
	public ResponseEntity<Trainer> create(@Valid @RequestBody Trainer trainer) {
		Trainer created = trainerService.create(trainer);
		return ResponseEntity.status(HttpStatus.CREATED).body(created);
	}

	@PutMapping("/{id}")
	public ResponseEntity<Trainer> update(@PathVariable Integer id, @Valid @RequestBody Trainer trainer) {
		Trainer updated = trainerService.update(id, trainer);
		return ResponseEntity.ok(updated);
	}

	@PostMapping("/{id}/pokemons/{pokemonId}")
	public ResponseEntity<Trainer> addPokemonToTrainer(
		@PathVariable Integer id,
		@PathVariable Integer pokemonId
	) {
		Trainer updated = trainerService.addPokemonToTrainer(id, pokemonId);
		return ResponseEntity.ok(updated);
	}

	@DeleteMapping("/{id}/pokemons/{pokemonId}")
	public ResponseEntity<Trainer> removePokemonFromTrainer(
		@PathVariable Integer id,
		@PathVariable Integer pokemonId
	) {
		Trainer updated = trainerService.removePokemonFromTrainer(id, pokemonId);
		return ResponseEntity.ok(updated);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Integer id) {
		trainerService.delete(id);
		return ResponseEntity.noContent().build();
	}
}
