package com.backend.controller;

import com.backend.model.Pokemon;
import com.backend.service.PokemonService;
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
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/pokemons")
public class PokemonController {

	private final PokemonService pokemonService;

	public PokemonController(PokemonService pokemonService) {
		this.pokemonService = pokemonService;
	}

	@GetMapping
	public List<Pokemon> findAll(
		@RequestParam(required = false) String name,
		@RequestParam(required = false) String type
	) {
		return pokemonService.findAll(name, type);
	}

	@GetMapping("/{id}")
	public Pokemon findById(@PathVariable Integer id) {
		return pokemonService.findById(id);
	}

	@GetMapping("/type/{type}")
	public List<Pokemon> findByType(@PathVariable String type) {
		return pokemonService.findByType(type);
	}

	@GetMapping("/search")
	public List<Pokemon> searchByName(@RequestParam String name) {
		return pokemonService.searchByName(name);
	}

	@PostMapping
	public ResponseEntity<Pokemon> create(@Valid @RequestBody Pokemon pokemon) {
		Pokemon created = pokemonService.create(pokemon);
		return ResponseEntity.status(HttpStatus.CREATED).body(created);
	}

	@PutMapping("/{id}")
	public ResponseEntity<Pokemon> update(@PathVariable Integer id, @Valid @RequestBody Pokemon pokemon) {
		Pokemon updated = pokemonService.update(id, pokemon);
		return ResponseEntity.ok(updated);
	}

	@DeleteMapping("/{id}")
	public ResponseEntity<Void> delete(@PathVariable Integer id) {
		pokemonService.delete(id);
		return ResponseEntity.noContent().build();
	}
}
