package mx.edu.utez.platinum.security;

import java.time.Duration;
import java.time.Instant;
import mx.edu.utez.platinum.model.User;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.stereotype.Service;

/** Emite los JWT firmados con HS256 que el backend valida como resource server. */
@Service
public class JwtService {

	private final JwtEncoder encoder;
	private final Duration expiration;
	private final String issuer;

	public JwtService(JwtEncoder encoder,
			@Value("${app.jwt.expiration}") Duration expiration,
			@Value("${app.jwt.issuer}") String issuer) {
		this.encoder = encoder;
		this.expiration = expiration;
		this.issuer = issuer;
	}

	public String issue(User user) {
		Instant now = Instant.now();
		JwtClaimsSet claims = JwtClaimsSet.builder()
				.issuer(issuer)
				.issuedAt(now)
				.expiresAt(now.plus(expiration))
				.subject(String.valueOf(user.getId()))
				.claim("username", user.getUsername())
				.claim("role", user.getRole().name())
				.build();
		JwsHeader header = JwsHeader.with(MacAlgorithm.HS256).build();
		return encoder.encode(JwtEncoderParameters.from(header, claims)).getTokenValue();
	}

	public long expiresInSeconds() {
		return expiration.toSeconds();
	}
}
