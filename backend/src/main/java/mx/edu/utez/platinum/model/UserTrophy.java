package mx.edu.utez.platinum.model;

import jakarta.persistence.*;
import java.time.Instant;

/** Trofeo que un jugador marcó como obtenido. */
@Entity
@Table(name = "user_trophies", uniqueConstraints = @UniqueConstraint(columnNames = {"user_id", "trophy_id"}))
public class UserTrophy {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "user_id")
	private User user;

	@ManyToOne(fetch = FetchType.LAZY, optional = false)
	@JoinColumn(name = "trophy_id")
	private Trophy trophy;

	@Column(nullable = false)
	private Instant earnedAt = Instant.now();

	protected UserTrophy() {}

	public UserTrophy(User user, Trophy trophy) {
		this.user = user;
		this.trophy = trophy;
	}

	public Long getId() { return id; }
	public User getUser() { return user; }
	public Trophy getTrophy() { return trophy; }
	public Instant getEarnedAt() { return earnedAt; }
}
