package com.backend.service;

import com.backend.model.PokemonType;
import com.backend.repository.PokemonTypeRepository;
import java.util.List;
import org.springframework.stereotype.Service;

@Service
public class PokemonTypeService {

	private final PokemonTypeRepository pokemonTypeRepository;

	public PokemonTypeService(PokemonTypeRepository pokemonTypeRepository) {
		this.pokemonTypeRepository = pokemonTypeRepository;
	}

	public List<PokemonType> findAll() {
		return pokemonTypeRepository.findAllByOrderByIdAsc();
	}
}
