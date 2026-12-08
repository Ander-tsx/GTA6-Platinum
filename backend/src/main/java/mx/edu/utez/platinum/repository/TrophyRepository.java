package mx.edu.utez.platinum.repository;

import java.util.List;
import mx.edu.utez.platinum.model.Trophy;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TrophyRepository extends JpaRepository<Trophy, Long> {
	List<Trophy> findAllByOrderBySortOrderAscIdAsc();
	boolean existsByCategoryId(Long categoryId);
	boolean existsByRoadmapStepId(Long roadmapStepId);
	boolean existsByNameIgnoreCase(String name);
}
