package com.backend.model;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "trainers")
public class Trainer {

	@Id
	private Integer id;

	@NotBlank(message = "O nome do treinador é obrigatório.")
	private String name;

	@NotNull(message = "A quantidade de insígnias é obrigatória.")
	@Min(value = 0, message = "A quantidade de insígnias não pode ser negativa.")
	private Integer badges;

	private List<Integer> pokemonIds = new ArrayList<>();

	public Trainer() {
	}

	public Trainer(Integer id, String name, Integer badges, List<Integer> pokemonIds) {
		this.id = id;
		this.name = name;
		this.badges = badges;
		this.pokemonIds = pokemonIds != null ? new ArrayList<>(pokemonIds) : new ArrayList<>();
	}

	public Integer getId() {
		return id;
	}

	public void setId(Integer id) {
		this.id = id;
	}

	public String getName() {
		return name;
	}

	public void setName(String name) {
		this.name = name;
	}

	public Integer getBadges() {
		return badges;
	}

	public void setBadges(Integer badges) {
		this.badges = badges;
	}

	public List<Integer> getPokemonIds() {
		return pokemonIds;
	}

	public void setPokemonIds(List<Integer> pokemonIds) {
		this.pokemonIds = pokemonIds != null ? new ArrayList<>(pokemonIds) : new ArrayList<>();
	}
}
