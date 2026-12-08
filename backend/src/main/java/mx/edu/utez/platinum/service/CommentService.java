package mx.edu.utez.platinum.service;

import java.util.*;
import java.util.stream.Collectors;
import mx.edu.utez.platinum.dto.CommentDtos.*;
import mx.edu.utez.platinum.model.*;
import mx.edu.utez.platinum.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

/** Hilo de consejos de la comunidad en cada trofeo. */
@Service
public class CommentService {

	public static final int MAX_BODY = 2000;

	private final CommentRepository comments;
	private final CommentVoteRepository votes;
	private final TrophyRepository trophies;
	private final AuthService auth;
	private final UploadService uploads;

	public CommentService(CommentRepository comments, CommentVoteRepository votes, TrophyRepository trophies,
			AuthService auth, UploadService uploads) {
		this.comments = comments;
		this.votes = votes;
		this.trophies = trophies;
		this.auth = auth;
		this.uploads = uploads;
	}

	@Transactional(readOnly = true)
	public List<CommentView> forTrophy(Long trophyId, Long viewerId, boolean viewerIsAdmin) {
		return views(comments.findByTrophyIdOrderByCreatedAtDesc(trophyId), viewerId, viewerIsAdmin);
	}

	@Transactional(readOnly = true)
	public List<CommentView> latest(Long viewerId) {
		return views(comments.findTop100ByOrderByCreatedAtDesc(), viewerId, true);
	}

	@Transactional
	public CommentView create(Long trophyId, Long userId, String body, MultipartFile image) {
		String text = body == null ? "" : body.strip();
		if (text.length() < 2) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Escribe tu consejo");
		}
		if (text.length() > MAX_BODY) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Máximo " + MAX_BODY + " caracteres");
		}
		Trophy trophy = trophies.findById(trophyId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trofeo no encontrado"));
		User user = auth.get(userId);
		String imageName = image == null || image.isEmpty() ? null : uploads.store(image);
		Comment saved = comments.save(new Comment(trophy, user, text, imageName));
		return views(List.of(saved), userId, user.getRole() == Role.SUPERADMIN).getFirst();
	}

	@Transactional
	public void delete(Long commentId, Long userId, boolean isAdmin) {
		Comment c = comments.findById(commentId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Comentario no encontrado"));
		if (!isAdmin && !c.getAuthor().getId().equals(userId)) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Solo puedes borrar tus comentarios");
		}
		deleteAll(List.of(c));
	}

	@Transactional
	public VoteView toggleVote(Long commentId, Long userId) {
		Comment c = comments.findById(commentId)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Comentario no encontrado"));
		if (c.getAuthor().getId().equals(userId)) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No puedes votar tu propio consejo");
		}
		Optional<CommentVote> existing = votes.findByCommentIdAndUserId(commentId, userId);
		existing.ifPresentOrElse(votes::delete, () -> votes.save(new CommentVote(c, auth.get(userId))));
		votes.flush();
		long count = votes.countByComments(List.of(commentId)).stream().mapToLong(r -> (Long) r[1]).sum();
		return new VoteView(count, existing.isEmpty());
	}

	/** Borra comentarios con sus votos e imágenes (al borrar trofeos o usuarios). */
	@Transactional
	public void deleteAll(List<Comment> list) {
		if (list.isEmpty()) return;
		votes.deleteByCommentIds(list.stream().map(Comment::getId).toList());
		list.forEach(c -> uploads.delete(c.getImageName()));
		comments.deleteAll(list);
	}

	@Transactional
	public void deleteForTrophy(Long trophyId) {
		deleteAll(comments.findByTrophyId(trophyId));
	}

	@Transactional
	public void deleteForUser(Long userId) {
		deleteAll(comments.findByAuthorId(userId));
		votes.deleteByUserId(userId);
	}

	public Map<Long, Long> countsByTrophy() {
		return comments.countByTrophy().stream().collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
	}

	private List<CommentView> views(List<Comment> list, Long viewerId, boolean viewerIsAdmin) {
		if (list.isEmpty()) return List.of();
		List<Long> ids = list.stream().map(Comment::getId).toList();
		Map<Long, Long> counts = votes.countByComments(ids).stream()
				.collect(Collectors.toMap(r -> (Long) r[0], r -> (Long) r[1]));
		Set<Long> mine = viewerId == null ? Set.of() : new HashSet<>(votes.votedBy(viewerId, ids));
		return list.stream().map(c -> new CommentView(
				c.getId(), c.getTrophy().getId(), c.getTrophy().getName(), c.getBody(),
				c.getImageName() == null ? null : "api/uploads/" + c.getImageName(),
				c.getCreatedAt(), c.getAuthor().getId(), c.getAuthor().getUsername(),
				c.getAuthor().getRole() == Role.SUPERADMIN,
				counts.getOrDefault(c.getId(), 0L), mine.contains(c.getId()),
				viewerId != null && (viewerIsAdmin || c.getAuthor().getId().equals(viewerId))))
			.toList();
	}
}
