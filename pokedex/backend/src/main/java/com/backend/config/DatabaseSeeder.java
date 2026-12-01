package com.backend.config;

import com.backend.config.SqlScriptParser.SeedData;
import com.backend.repository.PokemonRepository;
import com.backend.repository.PokemonTypeRepository;
import com.backend.repository.TrainerRepository;
import java.nio.file.Path;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@ConditionalOnProperty(name = "pokedex.seed.enabled", havingValue = "true", matchIfMissing = true)
public class DatabaseSeeder implements CommandLineRunner {

	private static final Logger LOGGER = LoggerFactory.getLogger(DatabaseSeeder.class);

	private final PokemonTypeRepository pokemonTypeRepository;
	private final PokemonRepository pokemonRepository;
	private final TrainerRepository trainerRepository;
	private final SqlScriptParser sqlScriptParser;
	private final String configuredScriptPath;

	public DatabaseSeeder(
		PokemonTypeRepository pokemonTypeRepository,
		PokemonRepository pokemonRepository,
		TrainerRepository trainerRepository,
		SqlScriptParser sqlScriptParser,
		@Value("${pokedex.seed.script-path:}") String configuredScriptPath
	) {
		this.pokemonTypeRepository = pokemonTypeRepository;
		this.pokemonRepository = pokemonRepository;
		this.trainerRepository = trainerRepository;
		this.sqlScriptParser = sqlScriptParser;
		this.configuredScriptPath = configuredScriptPath;
	}

	@Override
	public void run(String... args) throws Exception {
		long existingTypes = pokemonTypeRepository.count();
		long existingPokemons = pokemonRepository.count();
		long existingTrainers = trainerRepository.count();

		if (existingTypes > 0 && existingPokemons > 0 && existingTrainers > 0) {
			LOGGER.info(
				"Coleções MongoDB já populadas (types={}, pokemons={}, trainers={}). Carga inicial ignorada.",
				existingTypes,
				existingPokemons,
				existingTrainers
			);
			return;
		}

		Path scriptPath = sqlScriptParser.resolveScriptPath(configuredScriptPath);
		LOGGER.info("Iniciando carga inicial do MongoDB a partir de {}", scriptPath);

		SeedData seedData = sqlScriptParser.parse(scriptPath);

		if (existingTypes == 0) {
			pokemonTypeRepository.saveAll(seedData.types());
			LOGGER.info("Coleção 'types' populada com {} registros.", seedData.types().size());
		}

		if (existingPokemons == 0) {
			pokemonRepository.saveAll(seedData.pokemons());
			LOGGER.info("Coleção 'pokemons' populada com {} registros.", seedData.pokemons().size());
		}

		if (existingTrainers == 0) {
			trainerRepository.saveAll(seedData.trainers());
			LOGGER.info("Coleção 'trainers' populada com {} registros.", seedData.trainers().size());
		}
	}
}
