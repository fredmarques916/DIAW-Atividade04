package com.backend;

import static org.junit.jupiter.api.Assertions.assertNotNull;

import com.backend.controller.PokemonController;
import com.backend.controller.PokemonTypeController;
import com.backend.controller.TrainerController;
import com.backend.repository.PokemonRepository;
import com.backend.repository.PokemonTypeRepository;
import com.backend.repository.TrainerRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

@SpringBootTest(properties = {
	"pokedex.seed.enabled=false",
	"spring.mongodb.uri=mongodb://localhost:27017/pokedex_test",
	"spring.mongodb.database=pokedex_test"
})
class BackendApplicationTests {

	@MockitoBean
	private PokemonRepository pokemonRepository;

	@MockitoBean
	private PokemonTypeRepository pokemonTypeRepository;

	@MockitoBean
	private TrainerRepository trainerRepository;

	@Autowired
	private PokemonController pokemonController;

	@Autowired
	private PokemonTypeController pokemonTypeController;

	@Autowired
	private TrainerController trainerController;

	@Test
	void contextLoads() {
		assertNotNull(pokemonController);
		assertNotNull(pokemonTypeController);
		assertNotNull(trainerController);
	}
}
