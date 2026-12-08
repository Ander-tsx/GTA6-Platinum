package mx.edu.utez.platinum.model;

import jakarta.persistence.*;

/** Voto de "útil" de un usuario a un comentario. */
@Entity
@Table(name = "comment_votes", uniqueConstraints = @UniqueConstraint(columnNames = {"comment_id", "user_id"}))
public class CommentVote {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "comment_id")
	private Comment comment;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "user_id")
	private User user;

	protected CommentVote() {}

	public CommentVote(Comment comment, User user) {
		this.comment = comment;
		this.user = user;
	}

	public Long getId() { return id; }
}
