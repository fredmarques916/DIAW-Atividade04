package com.backend.config;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.backend.config.SqlScriptParser.SeedData;
import com.backend.model.Pokemon;
import com.backend.model.PokemonType;
import com.backend.model.Trainer;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;
import org.junit.jupiter.api.Test;

class SqlScriptParserTest {

	private final SqlScriptParser parser = new SqlScriptParser();

	@Test
	void parsesScriptPokedexSqlAccurately() throws IOException {
		Path scriptPath = parser.resolveScriptPath(null);
		assertTrue(Files.isRegularFile(scriptPath), "Script_Pokedex.sql deve existir");

		SeedData data = parser.parse(scriptPath);

		// 18 tipos (0..17)
		assertEquals(18, data.types().size());
		PokemonType typeless = data.types().stream()
			.filter(t -> t.getId() == 0)
			.findFirst()
			.orElse(null);
		assertNotNull(typeless);
		assertEquals("Typeless", typeless.getName());

		PokemonType electric = data.types().stream()
			.filter(t -> t.getId() == 5)
			.findFirst()
			.orElse(null);
		assertNotNull(electric);
		assertEquals("Electric", electric.getName());

		// 151 Pokémon (1..151)
		assertEquals(151, data.pokemons().size());

		Pokemon bulbasaur = data.pokemons().stream()
			.filter(p -> p.getId() == 1)
			.findFirst()
			.orElse(null);
		assertNotNull(bulbasaur);
		assertEquals("Bulbasaur", bulbasaur.getName());
		assertEquals(List.of("Grass", "Poison"), bulbasaur.getTypes());

		Pokemon pikachu = data.pokemons().stream()
			.filter(p -> p.getId() == 25)
			.findFirst()
			.orElse(null);
		assertNotNull(pikachu);
		assertEquals("Pikachu", pikachu.getName());
		assertEquals(35, pikachu.getHp());
		assertEquals(55, pikachu.getAttack());
		assertEquals(30, pikachu.getDefense());
		assertEquals(50, pikachu.getSpecialAttack());
		assertEquals(40, pikachu.getSpecialDefense());
		assertEquals(90, pikachu.getSpeed());
		assertEquals(List.of("Electric"), pikachu.getTypes());

		// Verifica unescape de aspas simples SQL ('' -> ')
		Pokemon farfetchd = data.pokemons().stream()
			.filter(p -> p.getId() == 83)
			.findFirst()
			.orElse(null);
		assertNotNull(farfetchd);
		assertEquals("Farfetch'd", farfetchd.getName());
		assertEquals(List.of("Normal", "Flying"), farfetchd.getTypes());

		// 12 treinadores (1..12)
		assertEquals(12, data.trainers().size());

		Trainer ash = data.trainers().stream()
			.filter(t -> t.getId() == 1)
			.findFirst()
			.orElse(null);
		assertNotNull(ash);
		assertEquals("Ash", ash.getName());
		assertEquals(9, ash.getBadges());
		assertEquals(6, ash.getPokemonIds().size());
		assertEquals(List.of(25, 3, 6, 9, 131, 143), ash.getPokemonIds());

		// Verifica preservação de ordem e duplicatas na equipe do treinador
		Trainer koga = data.trainers().stream()
			.filter(t -> t.getId() == 6)
			.findFirst()
			.orElse(null);
		assertNotNull(koga);
		assertEquals(List.of(48, 48, 48, 49), koga.getPokemonIds());

		Trainer lance = data.trainers().stream()
			.filter(t -> t.getId() == 12)
			.findFirst()
			.orElse(null);
		assertNotNull(lance);
		assertEquals(List.of(130, 148, 149, 142, 149), lance.getPokemonIds());
	}
}
