package mx.edu.utez.platinum.repository;

import java.util.Optional;
import mx.edu.utez.platinum.model.Role;
import mx.edu.utez.platinum.model.User;
import org.springframework.data.jpa.repository.JpaRepository;

public interface UserRepository extends JpaRepository<User, Long> {
	Optional<User> findByUsernameIgnoreCase(String username);
	boolean existsByUsernameIgnoreCase(String username);
	boolean existsByEmailIgnoreCase(String email);
	boolean existsByRole(Role role);
	long countByRole(Role role);
}
