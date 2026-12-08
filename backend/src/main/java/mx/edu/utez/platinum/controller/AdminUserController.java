package mx.edu.utez.platinum.controller;

import java.util.List;
import mx.edu.utez.platinum.dto.AuthDtos.UserView;
import mx.edu.utez.platinum.dto.CatalogDtos.UserAdminRequest;
import mx.edu.utez.platinum.model.Role;
import mx.edu.utez.platinum.model.User;
import mx.edu.utez.platinum.repository.UserRepository;
import mx.edu.utez.platinum.repository.UserTrophyRepository;
import mx.edu.utez.platinum.security.CurrentUser;
import mx.edu.utez.platinum.service.CommentService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

/** Gestión de usuarios: cambiar rol, activar/desactivar y borrar. */
@RestController
@RequestMapping("/api/admin/users")
@PreAuthorize("hasRole('SUPERADMIN')")
public class AdminUserController {

	private final UserRepository users;
	private final UserTrophyRepository progress;
	private final CommentService comments;

	public AdminUserController(UserRepository users, UserTrophyRepository progress, CommentService comments) {
		this.users = users;
		this.progress = progress;
		this.comments = comments;
	}

	@GetMapping
	public List<UserView> list() {
		return users.findAll().stream().map(UserView::of).toList();
	}

	@PatchMapping("/{id}")
	@Transactional
	public UserView update(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @RequestBody UserAdminRequest req) {
		User user = find(id);
		boolean self = id.equals(CurrentUser.id(jwt));
		if (self && (req.role() == Role.PLAYER || Boolean.FALSE.equals(req.active()))) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No puedes quitarte tu propio acceso de SuperAdmin");
		}
		if (req.role() != null) user.setRole(req.role());
		if (req.active() != null) user.setActive(req.active());
		return UserView.of(user);
	}

	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	@Transactional
	public void delete(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id) {
		if (id.equals(CurrentUser.id(jwt))) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "No puedes borrar tu propia cuenta");
		}
		User user = find(id);
		progress.deleteByUserId(id);
		comments.deleteForUser(id);
		users.delete(user);
	}

	private User find(Long id) {
		return users.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Usuario no encontrado"));
	}
}
