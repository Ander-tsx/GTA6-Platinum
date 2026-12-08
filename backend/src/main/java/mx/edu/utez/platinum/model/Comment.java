package mx.edu.utez.platinum.model;

import jakarta.persistence.*;
import java.time.Instant;

/** Consejo de un jugador dentro del hilo de un trofeo. */
@Entity
@Table(name = "comments", indexes = @Index(columnList = "trophy_id"))
public class Comment {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "trophy_id")
	private Trophy trophy;

	@ManyToOne(fetch = FetchType.EAGER, optional = false)
	@JoinColumn(name = "user_id")
	private User author;

	@Column(nullable = false, length = 2000)
	private String body;

	@Column(length = 80)
	private String imageName;

	@Column(nullable = false, updatable = false)
	private Instant createdAt = Instant.now();

	protected Comment() {}

	public Comment(Trophy trophy, User author, String body, String imageName) {
		this.trophy = trophy;
		this.author = author;
		this.body = body;
		this.imageName = imageName;
	}

	public Long getId() { return id; }
	public Trophy getTrophy() { return trophy; }
	public User getAuthor() { return author; }
	public String getBody() { return body; }
	public String getImageName() { return imageName; }
	public Instant getCreatedAt() { return createdAt; }
}
