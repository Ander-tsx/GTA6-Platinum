package mx.edu.utez.platinum.dto;

import java.time.Instant;

public final class CommentDtos {

	private CommentDtos() {}

	public record CommentView(Long id, Long trophyId, String trophyName, String body, String imageUrl,
			Instant createdAt, Long authorId, String authorName, boolean authorIsAdmin,
			long helpful, boolean votedByMe, boolean canDelete) {}

	public record VoteView(long helpful, boolean votedByMe) {}
}
