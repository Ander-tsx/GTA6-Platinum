package mx.edu.utez.platinum.repository;

import java.util.List;
import java.util.Optional;
import mx.edu.utez.platinum.model.UserTrophy;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

public interface UserTrophyRepository extends JpaRepository<UserTrophy, Long> {

	@Query("select ut.trophy.id from UserTrophy ut where ut.user.id = :userId")
	List<Long> findTrophyIdsByUserId(Long userId);

	Optional<UserTrophy> findByUserIdAndTrophyId(Long userId, Long trophyId);

	@Transactional
	void deleteByTrophyId(Long trophyId);

	@Transactional
	void deleteByUserId(Long userId);
}
