package mx.edu.utez.platinum.repository;

import java.util.List;
import mx.edu.utez.platinum.model.RoadmapStep;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RoadmapStepRepository extends JpaRepository<RoadmapStep, Long> {
	List<RoadmapStep> findAllByOrderByStepNumberAsc();
}
