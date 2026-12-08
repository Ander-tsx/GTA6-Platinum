package mx.edu.utez.platinum.controller;

import java.util.List;
import mx.edu.utez.platinum.dto.CommentDtos.CommentView;
import mx.edu.utez.platinum.security.CurrentUser;
import mx.edu.utez.platinum.service.CommentService;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

/** Moderación: últimos comentarios de todos los trofeos. */
@RestController
@RequestMapping("/api/admin/comments")
@PreAuthorize("hasRole('SUPERADMIN')")
public class AdminCommentController {

	private final CommentService comments;

	public AdminCommentController(CommentService comments) {
		this.comments = comments;
	}

	@GetMapping
	public List<CommentView> latest(@AuthenticationPrincipal Jwt jwt) {
		return comments.latest(CurrentUser.id(jwt));
	}
}
