package mx.edu.utez.platinum.service;

import java.util.List;
import mx.edu.utez.platinum.dto.CatalogDtos.*;
import mx.edu.utez.platinum.model.*;
import mx.edu.utez.platinum.repository.*;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

/** Catálogos que alimenta el SuperAdmin: categorías, ruta y trofeos. */
@Service
public class CatalogService {

	private final CategoryRepository categories;
	private final RoadmapStepRepository roadmap;
	private final TrophyRepository trophies;
	private final UserTrophyRepository progress;
	private final CommentService comments;

	public CatalogService(CategoryRepository categories, RoadmapStepRepository roadmap,
			TrophyRepository trophies, UserTrophyRepository progress, CommentService comments) {
		this.comments = comments;
		this.categories = categories;
		this.roadmap = roadmap;
		this.trophies = trophies;
		this.progress = progress;
	}

	// ---------- Categorías ----------
	public List<Category> listCategories() {
		return categories.findAllByOrderBySortOrderAscNameAsc();
	}

	@Transactional
	public Category saveCategory(Long id, CategoryRequest req) {
		Category c = id == null ? new Category() : categories.findById(id).orElseThrow(() -> notFound("Categoría"));
		c.setName(req.name().trim());
		c.setDescription(blankToNull(req.description()));
		c.setSortOrder(req.sortOrder());
		return saveUnique(() -> categories.saveAndFlush(c), "Ya existe una categoría con ese nombre");
	}

	@Transactional
	public void deleteCategory(Long id) {
		if (trophies.existsByCategoryId(id)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "La categoría tiene trofeos; muévelos antes de borrarla");
		}
		categories.delete(categories.findById(id).orElseThrow(() -> notFound("Categoría")));
	}

	// ---------- Ruta al platino ----------
	public List<RoadmapStep> listRoadmap() {
		return roadmap.findAllByOrderByStepNumberAsc();
	}

	@Transactional
	public RoadmapStep saveRoadmap(Long id, RoadmapRequest req) {
		RoadmapStep r = id == null ? new RoadmapStep() : roadmap.findById(id).orElseThrow(() -> notFound("Paso"));
		r.setStepNumber(req.stepNumber());
		r.setTitle(req.title().trim());
		r.setDescription(req.description().trim());
		r.setEstimatedHours(req.estimatedHours());
		return saveUnique(() -> roadmap.saveAndFlush(r), "Ya existe un paso con ese número");
	}

	@Transactional
	public void deleteRoadmap(Long id) {
		if (trophies.existsByRoadmapStepId(id)) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, "El paso tiene trofeos asignados");
		}
		roadmap.delete(roadmap.findById(id).orElseThrow(() -> notFound("Paso")));
	}

	// ---------- Trofeos ----------
	public List<TrophyView> listTrophies() {
		var counts = comments.countsByTrophy();
		return trophies.findAllByOrderBySortOrderAscIdAsc().stream()
				.map(t -> TrophyView.of(t, counts.getOrDefault(t.getId(), 0L))).toList();
	}

	public TrophyView getTrophy(Long id) {
		Trophy t = trophies.findById(id).orElseThrow(() -> notFound("Trofeo"));
		return TrophyView.of(t, comments.countsByTrophy().getOrDefault(id, 0L));
	}

	@Transactional
	public TrophyView saveTrophy(Long id, TrophyRequest req) {
		Trophy t = id == null ? new Trophy() : trophies.findById(id).orElseThrow(() -> notFound("Trofeo"));
		t.setName(req.name().trim());
		t.setGrade(req.grade());
		t.setDescription(req.description().trim());
		t.setTip(blankToNull(req.tip()));
		t.setGuide(blankToNull(req.guide()));
		t.setHidden(req.hidden());
		t.setMissable(req.missable());
		t.setCategory(req.categoryId() == null ? null
				: categories.findById(req.categoryId()).orElseThrow(() -> notFound("Categoría")));
		t.setRoadmapStep(req.roadmapStepId() == null ? null
				: roadmap.findById(req.roadmapStepId()).orElseThrow(() -> notFound("Paso")));
		t.setSortOrder(req.sortOrder());
		return TrophyView.of(saveUnique(() -> trophies.saveAndFlush(t), "Ya existe un trofeo con ese nombre"));
	}

	@Transactional
	public void deleteTrophy(Long id) {
		Trophy t = trophies.findById(id).orElseThrow(() -> notFound("Trofeo"));
		progress.deleteByTrophyId(id);
		comments.deleteForTrophy(id);
		trophies.delete(t);
	}

	private static <T> T saveUnique(java.util.function.Supplier<T> save, String conflictMessage) {
		try {
			return save.get();
		} catch (DataIntegrityViolationException e) {
			throw new ResponseStatusException(HttpStatus.CONFLICT, conflictMessage);
		}
	}

	private static ResponseStatusException notFound(String what) {
		return new ResponseStatusException(HttpStatus.NOT_FOUND, what + " no encontrado");
	}

	private static String blankToNull(String s) {
		return s == null || s.isBlank() ? null : s.trim();
	}
}
