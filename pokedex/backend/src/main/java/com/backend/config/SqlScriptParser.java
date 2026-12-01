package com.backend.config;

import com.backend.model.Pokemon;
import com.backend.model.PokemonType;
import com.backend.model.Trainer;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Component;

@Component
public class SqlScriptParser {

	private static final Pattern INSERT_HEADER_PATTERN = Pattern.compile(
		"INSERT\\s+INTO\\s+`?(\\w+)`?\\s*\\([^)]*\\)\\s*VALUES\\s*",
		Pattern.CASE_INSENSITIVE
	);

	public record SeedData(List<PokemonType> types, List<Pokemon> pokemons, List<Trainer> trainers) {
	}

	public Path resolveScriptPath(String configuredPath) {
		List<String> candidates = new ArrayList<>();
		if (configuredPath != null && !configuredPath.isBlank()) {
			candidates.add(configuredPath.trim());
		}
		candidates.add("../../Script_Pokedex.sql");
		candidates.add("../Script_Pokedex.sql");
		candidates.add("Script_Pokedex.sql");

		for (String candidate : candidates) {
			Path path = Path.of(candidate).toAbsolutePath().normalize();
			if (Files.isRegularFile(path)) {
				return path;
			}
		}

		throw new IllegalStateException(
			"Não foi possível localizar o arquivo Script_Pokedex.sql nos caminhos verificados: " + candidates
		);
	}

	public SeedData parse(Path scriptPath) throws IOException {
		String sql = Files.readString(scriptPath, StandardCharsets.UTF_8);
		return parseSql(sql);
	}

	public SeedData parseSql(String sql) {
		Map<String, List<List<String>>> tables = extractInsertRows(sql);

		List<PokemonType> types = new ArrayList<>();
		Map<Integer, String> typeNameById = new HashMap<>();
		for (List<String> row : tables.getOrDefault("types", List.of())) {
			if (row.size() < 2) {
				continue;
			}
			int id = Integer.parseInt(row.get(0));
			String name = row.get(1);
			types.add(new PokemonType(id, name));
			typeNameById.put(id, name);
		}
		types.sort(Comparator.comparing(PokemonType::getId));

		Map<Integer, List<Integer>> typeIdsByPokemon = new HashMap<>();
		for (List<String> row : tables.getOrDefault("rel_pokemon_type", List.of())) {
			if (row.size() < 2) {
				continue;
			}
			int pokemonId = Integer.parseInt(row.get(0));
			int typeId = Integer.parseInt(row.get(1));
			List<Integer> list = typeIdsByPokemon.computeIfAbsent(pokemonId, k -> new ArrayList<>());
			if (!list.contains(typeId)) {
				list.add(typeId);
			}
		}

		List<Pokemon> pokemons = new ArrayList<>();
		for (List<String> row : tables.getOrDefault("pokemon", List.of())) {
			if (row.size() < 8) {
				continue;
			}
			int id = Integer.parseInt(row.get(0));
			String name = row.get(1);
			int hp = Integer.parseInt(row.get(2));
			int attack = Integer.parseInt(row.get(3));
			int defense = Integer.parseInt(row.get(4));
			int specialAttack = Integer.parseInt(row.get(5));
			int specialDefense = Integer.parseInt(row.get(6));
			int speed = Integer.parseInt(row.get(7));

			List<String> pokemonTypes = new ArrayList<>();
			for (Integer typeId : typeIdsByPokemon.getOrDefault(id, List.of())) {
				String typeName = typeNameById.get(typeId);
				if (typeName != null) {
					pokemonTypes.add(typeName);
				}
			}

			pokemons.add(new Pokemon(
				id,
				name,
				hp,
				attack,
				defense,
				specialAttack,
				specialDefense,
				speed,
				pokemonTypes
			));
		}
		pokemons.sort(Comparator.comparing(Pokemon::getId));

		Map<Integer, List<Integer>> pokemonIdsByTrainer = new HashMap<>();
		for (List<String> row : tables.getOrDefault("rel_trainer_pokemon", List.of())) {
			if (row.size() < 2) {
				continue;
			}
			int trainerId = Integer.parseInt(row.get(0));
			int pokemonId = Integer.parseInt(row.get(1));
			pokemonIdsByTrainer.computeIfAbsent(trainerId, k -> new ArrayList<>()).add(pokemonId);
		}

		List<Trainer> trainers = new ArrayList<>();
		for (List<String> row : tables.getOrDefault("trainers", List.of())) {
			if (row.size() < 3) {
				continue;
			}
			int id = Integer.parseInt(row.get(0));
			String name = row.get(1);
			int badges = Integer.parseInt(row.get(2));
			List<Integer> team = pokemonIdsByTrainer.getOrDefault(id, List.of());
			trainers.add(new Trainer(id, name, badges, team));
		}
		trainers.sort(Comparator.comparing(Trainer::getId));

		return new SeedData(types, pokemons, trainers);
	}

	private Map<String, List<List<String>>> extractInsertRows(String sql) {
		Map<String, List<List<String>>> result = new LinkedHashMap<>();
		Matcher matcher = INSERT_HEADER_PATTERN.matcher(sql);

		while (matcher.find()) {
			String tableName = matcher.group(1).toLowerCase();
			int valuesStart = matcher.end();
			int valuesEnd = findStatementEnd(sql, valuesStart);
			String valuesBlock = sql.substring(valuesStart, valuesEnd);

			List<List<String>> rows = parseTuples(valuesBlock);
			result.computeIfAbsent(tableName, k -> new ArrayList<>()).addAll(rows);
		}

		return result;
	}

	private int findStatementEnd(String sql, int startIndex) {
		boolean inQuotes = false;
		for (int i = startIndex; i < sql.length(); i++) {
			char c = sql.charAt(i);
			if (c == '\'') {
				if (inQuotes && i + 1 < sql.length() && sql.charAt(i + 1) == '\'') {
					i++;
				} else {
					inQuotes = !inQuotes;
				}
			} else if (c == ';' && !inQuotes) {
				return i;
			}
		}
		return sql.length();
	}

	private List<List<String>> parseTuples(String valuesBlock) {
		List<List<String>> rows = new ArrayList<>();
		int length = valuesBlock.length();
		int i = 0;

		while (i < length) {
			while (i < length && valuesBlock.charAt(i) != '(') {
				i++;
			}
			if (i >= length) {
				break;
			}
			i++; // skip '('

			List<String> fields = new ArrayList<>();
			StringBuilder current = new StringBuilder();
			boolean inQuotes = false;
			boolean wasQuoted = false;

			while (i < length) {
				char c = valuesBlock.charAt(i);
				if (inQuotes) {
					if (c == '\'') {
						if (i + 1 < length && valuesBlock.charAt(i + 1) == '\'') {
							current.append('\'');
							i += 2;
							continue;
						}
						inQuotes = false;
					} else {
						current.append(c);
					}
					i++;
				} else {
					if (c == '\'') {
						if (!wasQuoted) {
							current.setLength(0);
						}
						inQuotes = true;
						wasQuoted = true;
						i++;
					} else if (c == ',') {
						fields.add(wasQuoted ? current.toString() : current.toString().trim());
						current.setLength(0);
						wasQuoted = false;
						i++;
					} else if (c == ')') {
						fields.add(wasQuoted ? current.toString() : current.toString().trim());
						rows.add(fields);
						i++;
						break;
					} else {
						if (!wasQuoted) {
							current.append(c);
						}
						i++;
					}
				}
			}
		}

		return rows;
	}
}
