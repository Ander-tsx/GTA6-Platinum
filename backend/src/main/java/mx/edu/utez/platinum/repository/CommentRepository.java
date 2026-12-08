package mx.edu.utez.platinum.repository;

import java.util.List;
import mx.edu.utez.platinum.model.Comment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

public interface CommentRepository extends JpaRepository<Comment, Long> {

	List<Comment> findByTrophyIdOrderByCreatedAtDesc(Long trophyId);

	List<Comment> findTop100ByOrderByCreatedAtDesc();

	List<Comment> findByTrophyId(Long trophyId);

	List<Comment> findByAuthorId(Long userId);

	@Query("select c.trophy.id, count(c) from Comment c group by c.trophy.id")
	List<Object[]> countByTrophy();
}
