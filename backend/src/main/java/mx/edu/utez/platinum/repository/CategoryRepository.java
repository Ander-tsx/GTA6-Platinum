package mx.edu.utez.platinum.repository;

import java.util.List;
import mx.edu.utez.platinum.model.Category;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CategoryRepository extends JpaRepository<Category, Long> {
	List<Category> findAllByOrderBySortOrderAscNameAsc();
	boolean existsByNameIgnoreCase(String name);
}
