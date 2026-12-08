package mx.edu.utez.platinum.controller;

import java.util.List;
import mx.edu.utez.platinum.dto.CatalogDtos.TrophyView;
import mx.edu.utez.platinum.model.Category;
import mx.edu.utez.platinum.model.RoadmapStep;
import mx.edu.utez.platinum.service.CatalogService;
import org.springframework.web.bind.annotation.*;

/** Lectura pública de la guía: no requiere sesión. */
@RestController
@RequestMapping("/api")
public class CatalogController {

	private final CatalogService catalog;

	public CatalogController(CatalogService catalog) {
		this.catalog = catalog;
	}

	@GetMapping("/trophies")
	public List<TrophyView> trophies() {
		return catalog.listTrophies();
	}

	@GetMapping("/trophies/{id}")
	public TrophyView trophy(@PathVariable Long id) {
		return catalog.getTrophy(id);
	}

	@GetMapping("/categories")
	public List<Category> categories() {
		return catalog.listCategories();
	}

	@GetMapping("/roadmap")
	public List<RoadmapStep> roadmap() {
		return catalog.listRoadmap();
	}
}
