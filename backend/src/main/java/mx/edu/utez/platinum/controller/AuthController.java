package mx.edu.utez.platinum.controller;

import jakarta.validation.Valid;
import mx.edu.utez.platinum.dto.AuthDtos.*;
import mx.edu.utez.platinum.security.CurrentUser;
import mx.edu.utez.platinum.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

	private final AuthService auth;

	public AuthController(AuthService auth) {
		this.auth = auth;
	}

	@PostMapping("/login")
	public TokenResponse login(@Valid @RequestBody LoginRequest req) {
		return auth.login(req);
	}

	@PostMapping("/register")
	@ResponseStatus(HttpStatus.CREATED)
	public TokenResponse register(@Valid @RequestBody RegisterRequest req) {
		return auth.register(req);
	}

	@GetMapping("/me")
	public UserView me(@AuthenticationPrincipal Jwt jwt) {
		return UserView.of(auth.get(CurrentUser.id(jwt)));
	}

	@PatchMapping("/me")
	public UserView updateProfile(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody ProfileRequest req) {
		return auth.updateProfile(CurrentUser.id(jwt), req);
	}

	@PutMapping("/me/password")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void changePassword(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody PasswordRequest req) {
		auth.changePassword(CurrentUser.id(jwt), req);
	}
}
