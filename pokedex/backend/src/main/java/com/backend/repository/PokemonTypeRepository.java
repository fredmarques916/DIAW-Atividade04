package com.backend.repository;

import com.backend.model.PokemonType;
import java.util.List;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface PokemonTypeRepository extends MongoRepository<PokemonType, Integer> {

	List<PokemonType> findAllByOrderByIdAsc();
}
