package mx.edu.utez.platinum.config;

import mx.edu.utez.platinum.model.Role;
import mx.edu.utez.platinum.model.User;
import mx.edu.utez.platinum.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

/** Crea el SuperAdmin inicial con las variables de entorno si todavía no hay ninguno. */
@Component
@Order(1)
public class SuperAdminSeeder implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(SuperAdminSeeder.class);

	private final UserRepository users;
	private final PasswordEncoder encoder;
	private final String username;
	private final String email;
	private final String password;

	public SuperAdminSeeder(UserRepository users, PasswordEncoder encoder,
			@Value("${app.superadmin.username}") String username,
			@Value("${app.superadmin.email}") String email,
			@Value("${app.superadmin.password}") String password) {
		this.users = users;
		this.encoder = encoder;
		this.username = username;
		this.email = email;
		this.password = password;
	}

	@Override
	public void run(ApplicationArguments args) {
		if (users.existsByRole(Role.SUPERADMIN)) return;
		if (email.isBlank() || password.length() < 8) {
			log.warn("No hay SuperAdmin: define SUPERADMIN_EMAIL y SUPERADMIN_PASSWORD (8+ caracteres)");
			return;
		}
		User admin = new User();
		admin.setUsername(username);
		admin.setEmail(email.toLowerCase());
		admin.setPasswordHash(encoder.encode(password));
		admin.setRole(Role.SUPERADMIN);
		users.save(admin);
		log.info("SuperAdmin '{}' creado", username);
	}
}
