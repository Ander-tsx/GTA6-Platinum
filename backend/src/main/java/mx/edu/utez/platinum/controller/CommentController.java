package mx.edu.utez.platinum.controller;

import java.io.IOException;
import java.nio.file.Files;
import java.time.Duration;
import java.util.List;
import mx.edu.utez.platinum.dto.CommentDtos.*;
import mx.edu.utez.platinum.security.CurrentUser;
import mx.edu.utez.platinum.service.CommentService;
import mx.edu.utez.platinum.service.UploadService;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api")
public class CommentController {

	private final CommentService comments;
	private final UploadService uploads;

	public CommentController(CommentService comments, UploadService uploads) {
		this.comments = comments;
		this.uploads = uploads;
	}

	/** Público; si viene token se marcan los votos propios y lo que se puede borrar. */
	@GetMapping("/trophies/{id}/comments")
	public List<CommentView> list(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
		return comments.forTrophy(id, jwt == null ? null : CurrentUser.id(jwt), isAdmin(jwt));
	}

	@PostMapping(value = "/trophies/{id}/comments", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	@ResponseStatus(HttpStatus.CREATED)
	public CommentView create(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt,
			@RequestParam("body") String body,
			@RequestParam(value = "image", required = false) MultipartFile image) {
		return comments.create(id, CurrentUser.id(jwt), body, image);
	}

	@DeleteMapping("/comments/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void delete(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
		comments.delete(id, CurrentUser.id(jwt), isAdmin(jwt));
	}

	@PostMapping("/comments/{id}/vote")
	public VoteView vote(@PathVariable Long id, @AuthenticationPrincipal Jwt jwt) {
		return comments.toggleVote(id, CurrentUser.id(jwt));
	}

	@GetMapping("/uploads/{name}")
	public ResponseEntity<byte[]> image(@PathVariable String name) throws IOException {
		return ResponseEntity.ok()
				.contentType(UploadService.mediaType(name))
				.cacheControl(CacheControl.maxAge(Duration.ofDays(30)).cachePublic().immutable())
				.header("X-Content-Type-Options", "nosniff")
				.body(Files.readAllBytes(uploads.resolve(name)));
	}

	private static boolean isAdmin(Jwt jwt) {
		return jwt != null && "SUPERADMIN".equals(jwt.getClaimAsString("role"));
	}
}
