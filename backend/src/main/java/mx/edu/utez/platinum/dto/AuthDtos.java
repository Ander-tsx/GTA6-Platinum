package mx.edu.utez.platinum.dto;

import jakarta.validation.constraints.*;
import mx.edu.utez.platinum.model.User;

public final class AuthDtos {

	private AuthDtos() {}

	public record LoginRequest(
			@NotBlank(message = "Escribe tu usuario") @Size(max = 120) String username,
			@NotBlank(message = "Escribe tu contraseña") @Size(max = 72) String password) {}

	public record RegisterRequest(
			@NotBlank @Pattern(regexp = "^[A-Za-z0-9_]{3,40}$", message = "3 a 40 letras, números o _") String username,
			@NotBlank @Email(message = "Correo inválido") @Size(max = 120) String email,
			@NotBlank @Size(min = 8, max = 72, message = "Mínimo 8 caracteres")
			@Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$", message = "Debe tener letras y números") String password) {}

	public record ProfileRequest(
			@Pattern(regexp = "^$|^[A-Za-z][A-Za-z0-9_-]{2,15}$", message = "ID de PSN inválido") String psnOnlineId) {}

	public record PasswordRequest(
			@NotBlank String currentPassword,
			@NotBlank @Size(min = 8, max = 72, message = "Mínimo 8 caracteres")
			@Pattern(regexp = "^(?=.*[A-Za-z])(?=.*\\d).+$", message = "Debe tener letras y números") String newPassword) {}

	public record UserView(Long id, String username, String email, String role, boolean active, String psnOnlineId) {
		public static UserView of(User u) {
			return new UserView(u.getId(), u.getUsername(), u.getEmail(), u.getRole().name(), u.isActive(), u.getPsnOnlineId());
		}
	}

	public record TokenResponse(String token, long expiresIn, UserView user) {}
}
