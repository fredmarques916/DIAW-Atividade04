package com.backend.controller;

import com.backend.model.PokemonType;
import com.backend.service.PokemonTypeService;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/types")
public class PokemonTypeController {

	private final PokemonTypeService pokemonTypeService;

	public PokemonTypeController(PokemonTypeService pokemonTypeService) {
		this.pokemonTypeService = pokemonTypeService;
	}

	@GetMapping
	public List<PokemonType> findAll() {
		return pokemonTypeService.findAll();
	}
}
