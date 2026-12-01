package com.backend.repository;

import com.backend.model.Trainer;
import java.util.List;
import java.util.Optional;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface TrainerRepository extends MongoRepository<Trainer, Integer> {

	List<Trainer> findAllByOrderByIdAsc();

	List<Trainer> findByPokemonIdsContainingOrderByIdAsc(Integer pokemonId);

	Optional<Trainer> findTopByOrderByIdDesc();
}
