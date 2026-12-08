package mx.edu.utez.platinum.security;

import org.springframework.security.oauth2.jwt.Jwt;

/** Id del usuario autenticado, tomado del "sub" del token. */
public final class CurrentUser {

	private CurrentUser() {}

	public static Long id(Jwt jwt) {
		return Long.valueOf(jwt.getSubject());
	}
}
