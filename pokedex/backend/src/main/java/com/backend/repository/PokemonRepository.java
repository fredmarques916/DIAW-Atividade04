package com.backend.repository;

import com.backend.model.Pokemon;
import java.util.List;
import java.util.Optional;
import org.springframework.data.domain.Sort;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;

public interface PokemonRepository extends MongoRepository<Pokemon, Integer> {

	List<Pokemon> findAllByOrderByIdAsc();

	@Query("{ 'name': { $regex: ?0, $options: 'i' } }")
	List<Pokemon> findByNameRegex(String nameRegex, Sort sort);

	@Query("{ 'types': { $regex: ?0, $options: 'i' } }")
	List<Pokemon> findByTypeRegex(String typeRegex, Sort sort);

	@Query("{ 'name': { $regex: ?0, $options: 'i' }, 'types': { $regex: ?1, $options: 'i' } }")
	List<Pokemon> findByNameAndTypeRegex(String nameRegex, String typeRegex, Sort sort);

	Optional<Pokemon> findTopByOrderByIdDesc();
}
