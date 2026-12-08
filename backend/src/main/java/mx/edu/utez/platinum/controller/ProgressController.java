package mx.edu.utez.platinum.controller;

import mx.edu.utez.platinum.dto.CatalogDtos.ProgressView;
import mx.edu.utez.platinum.security.CurrentUser;
import mx.edu.utez.platinum.service.ProgressService;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/progress")
public class ProgressController {

	private final ProgressService progress;

	public ProgressController(ProgressService progress) {
		this.progress = progress;
	}

	@GetMapping
	public ProgressView get(@AuthenticationPrincipal Jwt jwt) {
		return progress.get(CurrentUser.id(jwt));
	}

	@PutMapping("/{trophyId}")
	public ProgressView mark(@AuthenticationPrincipal Jwt jwt, @PathVariable Long trophyId) {
		return progress.mark(CurrentUser.id(jwt), trophyId);
	}

	@DeleteMapping("/{trophyId}")
	public ProgressView unmark(@AuthenticationPrincipal Jwt jwt, @PathVariable Long trophyId) {
		return progress.unmark(CurrentUser.id(jwt), trophyId);
	}

	@DeleteMapping
	public ProgressView reset(@AuthenticationPrincipal Jwt jwt) {
		return progress.reset(CurrentUser.id(jwt));
	}
}
