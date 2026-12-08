package mx.edu.utez.platinum.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import mx.edu.utez.platinum.model.CommentVote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

public interface CommentVoteRepository extends JpaRepository<CommentVote, Long> {

	Optional<CommentVote> findByCommentIdAndUserId(Long commentId, Long userId);

	@Query("select v.comment.id, count(v) from CommentVote v where v.comment.id in :ids group by v.comment.id")
	List<Object[]> countByComments(Collection<Long> ids);

	@Query("select v.comment.id from CommentVote v where v.user.id = :userId and v.comment.id in :ids")
	List<Long> votedBy(Long userId, Collection<Long> ids);

	@Modifying
	@Query("delete from CommentVote v where v.comment.id in :ids")
	void deleteByCommentIds(Collection<Long> ids);

	@Modifying
	@Query("delete from CommentVote v where v.user.id = :userId")
	void deleteByUserId(Long userId);
}
