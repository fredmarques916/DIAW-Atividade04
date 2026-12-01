package com.backend.model;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.ArrayList;
import java.util.List;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.mapping.Document;

@Document(collection = "pokemons")
public class Pokemon {

	@Id
	private Integer id;

	@NotBlank(message = "O nome do Pokémon é obrigatório.")
	private String name;

	@NotNull(message = "HP é obrigatório.")
	@Min(value = 1, message = "HP deve ser no mínimo 1.")
	@Max(value = 999, message = "HP deve ser no máximo 999.")
	private Integer hp;

	@NotNull(message = "Attack é obrigatório.")
	@Min(value = 1, message = "Attack deve ser no mínimo 1.")
	@Max(value = 999, message = "Attack deve ser no máximo 999.")
	private Integer attack;

	@NotNull(message = "Defense é obrigatório.")
	@Min(value = 1, message = "Defense deve ser no mínimo 1.")
	@Max(value = 999, message = "Defense deve ser no máximo 999.")
	private Integer defense;

	@NotNull(message = "Special Attack é obrigatório.")
	@Min(value = 1, message = "Special Attack deve ser no mínimo 1.")
	@Max(value = 999, message = "Special Attack deve ser no máximo 999.")
	private Integer specialAttack;

	@NotNull(message = "Special Defense é obrigatório.")
	@Min(value = 1, message = "Special Defense deve ser no mínimo 1.")
	@Max(value = 999, message = "Special Defense deve ser no máximo 999.")
	private Integer specialDefense;

	@NotNull(message = "Speed é obrigatório.")
	@Min(value = 1, message = "Speed deve ser no mínimo 1.")
	@Max(value = 999, message = "Speed deve ser no máximo 999.")
	private Integer speed;

	private List<String> types = new ArrayList<>();

	public Pokemon() {
	}

	public Pokemon(
		Integer id,
		String name,
		Integer hp,
		Integer attack,
		Integer defense,
		Integer specialAttack,
		Integer specialDefense,
		Integer speed,
		List<String> types
	) {
		this.id = id;
		this.name = name;
		this.hp = hp;
		this.attack = attack;
		this.defense = defense;
		this.specialAttack = specialAttack;
		this.specialDefense = specialDefense;
		this.speed = speed;
		this.types = types != null ? new ArrayList<>(types) : new ArrayList<>();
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

	public Integer getHp() {
		return hp;
	}

	public void setHp(Integer hp) {
		this.hp = hp;
	}

	public Integer getAttack() {
		return attack;
	}

	public void setAttack(Integer attack) {
		this.attack = attack;
	}

	public Integer getDefense() {
		return defense;
	}

	public void setDefense(Integer defense) {
		this.defense = defense;
	}

	public Integer getSpecialAttack() {
		return specialAttack;
	}

	public void setSpecialAttack(Integer specialAttack) {
		this.specialAttack = specialAttack;
	}

	public Integer getSpecialDefense() {
		return specialDefense;
	}

	public void setSpecialDefense(Integer specialDefense) {
		this.specialDefense = specialDefense;
	}

	public Integer getSpeed() {
		return speed;
	}

	public void setSpeed(Integer speed) {
		this.speed = speed;
	}

	public List<String> getTypes() {
		return types;
	}

	public void setTypes(List<String> types) {
		this.types = types != null ? new ArrayList<>(types) : new ArrayList<>();
	}
}
