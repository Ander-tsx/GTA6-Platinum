package mx.edu.utez.platinum.controller;

import jakarta.validation.Valid;
import mx.edu.utez.platinum.dto.CatalogDtos.*;
import mx.edu.utez.platinum.model.Category;
import mx.edu.utez.platinum.model.RoadmapStep;
import mx.edu.utez.platinum.service.CatalogService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

/** CRUD de catálogos. Solo SuperAdmin (también se valida en SecurityConfig). */
@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('SUPERADMIN')")
public class AdminCatalogController {

	private final CatalogService catalog;

	public AdminCatalogController(CatalogService catalog) {
		this.catalog = catalog;
	}

	@PostMapping("/categories")
	@ResponseStatus(HttpStatus.CREATED)
	public Category createCategory(@Valid @RequestBody CategoryRequest req) {
		return catalog.saveCategory(null, req);
	}

	@PutMapping("/categories/{id}")
	public Category updateCategory(@PathVariable Long id, @Valid @RequestBody CategoryRequest req) {
		return catalog.saveCategory(id, req);
	}

	@DeleteMapping("/categories/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteCategory(@PathVariable Long id) {
		catalog.deleteCategory(id);
	}

	@PostMapping("/roadmap")
	@ResponseStatus(HttpStatus.CREATED)
	public RoadmapStep createStep(@Valid @RequestBody RoadmapRequest req) {
		return catalog.saveRoadmap(null, req);
	}

	@PutMapping("/roadmap/{id}")
	public RoadmapStep updateStep(@PathVariable Long id, @Valid @RequestBody RoadmapRequest req) {
		return catalog.saveRoadmap(id, req);
	}

	@DeleteMapping("/roadmap/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteStep(@PathVariable Long id) {
		catalog.deleteRoadmap(id);
	}

	@PostMapping("/trophies")
	@ResponseStatus(HttpStatus.CREATED)
	public TrophyView createTrophy(@Valid @RequestBody TrophyRequest req) {
		return catalog.saveTrophy(null, req);
	}

	@PutMapping("/trophies/{id}")
	public TrophyView updateTrophy(@PathVariable Long id, @Valid @RequestBody TrophyRequest req) {
		return catalog.saveTrophy(id, req);
	}

	@DeleteMapping("/trophies/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	public void deleteTrophy(@PathVariable Long id) {
		catalog.deleteTrophy(id);
	}
}
