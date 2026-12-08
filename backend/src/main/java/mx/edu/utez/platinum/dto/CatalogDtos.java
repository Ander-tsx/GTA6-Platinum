package mx.edu.utez.platinum.dto;

import jakarta.validation.constraints.*;
import mx.edu.utez.platinum.model.*;

public final class CatalogDtos {

	private CatalogDtos() {}

	public record CategoryRequest(
			@NotBlank @Size(max = 60) String name,
			@Size(max = 255) String description,
			@Min(0) @Max(999) int sortOrder) {}

	public record RoadmapRequest(
			@Min(1) @Max(99) int stepNumber,
			@NotBlank @Size(max = 80) String title,
			@NotBlank @Size(max = 1000) String description,
			@Min(0) @Max(1000) Integer estimatedHours) {}

	public record TrophyRequest(
			@NotBlank @Size(max = 80) String name,
			@NotNull Grade grade,
			@NotBlank @Size(max = 255) String description,
			@Size(max = 500) String tip,
			@Size(max = 8000) String guide,
			boolean hidden,
			boolean missable,
			Long categoryId,
			Long roadmapStepId,
			@Min(0) @Max(999) int sortOrder) {}

	public record TrophyView(Long id, String name, String grade, String description, String tip, String guide,
			boolean hidden, boolean missable, Long categoryId, String categoryName,
			Long roadmapStepId, Integer roadmapStepNumber, int sortOrder, long commentCount) {
		public static TrophyView of(Trophy t) {
			return of(t, 0);
		}

		public static TrophyView of(Trophy t, long commentCount) {
			Category c = t.getCategory();
			RoadmapStep r = t.getRoadmapStep();
			return new TrophyView(t.getId(), t.getName(), t.getGrade().name(), t.getDescription(), t.getTip(), t.getGuide(),
					t.isHidden(), t.isMissable(),
					c == null ? null : c.getId(), c == null ? null : c.getName(),
					r == null ? null : r.getId(), r == null ? null : r.getStepNumber(), t.getSortOrder(), commentCount);
		}
	}

	public record ProgressView(java.util.List<Long> earnedIds, int earned, int total, int percent) {}

	public record UserAdminRequest(Role role, Boolean active) {}
}
