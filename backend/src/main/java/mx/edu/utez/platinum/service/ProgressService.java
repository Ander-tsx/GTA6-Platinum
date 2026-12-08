package mx.edu.utez.platinum.service;

import java.util.List;
import mx.edu.utez.platinum.dto.CatalogDtos.ProgressView;
import mx.edu.utez.platinum.model.Trophy;
import mx.edu.utez.platinum.model.User;
import mx.edu.utez.platinum.model.UserTrophy;
import mx.edu.utez.platinum.repository.TrophyRepository;
import mx.edu.utez.platinum.repository.UserTrophyRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Trofeos que cada jugador lleva marcados. */
@Service
public class ProgressService {

	private final UserTrophyRepository progress;
	private final TrophyRepository trophies;
	private final AuthService auth;

	public ProgressService(UserTrophyRepository progress, TrophyRepository trophies, AuthService auth) {
		this.progress = progress;
		this.trophies = trophies;
		this.auth = auth;
	}

	public ProgressView get(Long userId) {
		List<Long> earned = progress.findTrophyIdsByUserId(userId);
		int total = (int) trophies.count();
		int percent = total == 0 ? 0 : Math.round(earned.size() * 100f / total);
		return new ProgressView(earned, earned.size(), total, percent);
	}

	@Transactional
	public ProgressView mark(Long userId, Long trophyId) {
		if (progress.findByUserIdAndTrophyId(userId, trophyId).isEmpty()) {
			User user = auth.get(userId);
			Trophy trophy = trophies.findById(trophyId)
					.orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trofeo no encontrado"));
			progress.save(new UserTrophy(user, trophy));
		}
		return get(userId);
	}

	@Transactional
	public ProgressView unmark(Long userId, Long trophyId) {
		progress.findByUserIdAndTrophyId(userId, trophyId).ifPresent(progress::delete);
		return get(userId);
	}

	@Transactional
	public ProgressView reset(Long userId) {
		progress.deleteByUserId(userId);
		return get(userId);
	}
}
