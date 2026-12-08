package mx.edu.utez.platinum.service;

import mx.edu.utez.platinum.dto.AuthDtos.*;
import mx.edu.utez.platinum.model.Role;
import mx.edu.utez.platinum.model.User;
import mx.edu.utez.platinum.repository.UserRepository;
import mx.edu.utez.platinum.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class AuthService {

	private final UserRepository users;
	private final PasswordEncoder encoder;
	private final JwtService jwt;

	public AuthService(UserRepository users, PasswordEncoder encoder, JwtService jwt) {
		this.users = users;
		this.encoder = encoder;
		this.jwt = jwt;
	}

	public TokenResponse login(LoginRequest req) {
		User user = users.findByUsernameIgnoreCase(req.username().trim())
				.filter(u -> encoder.matches(req.password(), u.getPasswordHash()))
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Usuario o contraseña incorrectos"));
		if (!user.isActive()) {
			throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Tu cuenta está desactivada");
		}
		return token(user);
	}

	@Transactional
	public TokenResponse register(RegisterRequest req) {
		if (users.existsByUsernameIgnoreCase(req.username())) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Ese usuario ya existe");
		}
		if (users.existsByEmailIgnoreCase(req.email())) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "Ese correo ya está registrado");
		}
		User user = new User();
		user.setUsername(req.username().trim());
		user.setEmail(req.email().trim().toLowerCase());
		user.setPasswordHash(encoder.encode(req.password()));
		user.setRole(Role.PLAYER);
		return token(users.save(user));
	}

	public User get(Long id) {
		return users.findById(id)
				.filter(User::isActive)
				.orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sesión inválida"));
	}

	@Transactional
	public UserView updateProfile(Long id, ProfileRequest req) {
		User user = get(id);
		String psn = req.psnOnlineId() == null ? "" : req.psnOnlineId().trim();
		user.setPsnOnlineId(psn.isEmpty() ? null : psn);
		return UserView.of(user);
	}

	@Transactional
	public void changePassword(Long id, PasswordRequest req) {
		User user = get(id);
		if (!encoder.matches(req.currentPassword(), user.getPasswordHash())) {
			throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "La contraseña actual no coincide");
		}
		user.setPasswordHash(encoder.encode(req.newPassword()));
	}

	private TokenResponse token(User user) {
		return new TokenResponse(jwt.issue(user), jwt.expiresInSeconds(), UserView.of(user));
	}
}
