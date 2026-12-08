package mx.edu.utez.platinum.model;

import jakarta.persistence.*;

@Entity
@Table(name = "trophies")
public class Trophy {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true, length = 80)
	private String name;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false, length = 10)
	private Grade grade;

	@Column(nullable = false, length = 255)
	private String description;

	@Column(length = 500)
	private String tip;

	/** Guía larga del trofeo (texto plano con saltos de línea). */
	@Column(columnDefinition = "TEXT")
	private String guide;

	@Column(nullable = false)
	private boolean hidden;

	@Column(nullable = false)
	private boolean missable;

	@ManyToOne(fetch = FetchType.EAGER)
	@JoinColumn(name = "category_id")
	private Category category;

	@ManyToOne(fetch = FetchType.EAGER)
	@JoinColumn(name = "roadmap_step_id")
	private RoadmapStep roadmapStep;

	@Column(nullable = false)
	private int sortOrder;

	public Long getId() { return id; }
	public String getName() { return name; }
	public void setName(String name) { this.name = name; }
	public Grade getGrade() { return grade; }
	public void setGrade(Grade grade) { this.grade = grade; }
	public String getDescription() { return description; }
	public void setDescription(String description) { this.description = description; }
	public String getTip() { return tip; }
	public void setTip(String tip) { this.tip = tip; }
	public String getGuide() { return guide; }
	public void setGuide(String guide) { this.guide = guide; }
	public boolean isHidden() { return hidden; }
	public void setHidden(boolean hidden) { this.hidden = hidden; }
	public boolean isMissable() { return missable; }
	public void setMissable(boolean missable) { this.missable = missable; }
	public Category getCategory() { return category; }
	public void setCategory(Category category) { this.category = category; }
	public RoadmapStep getRoadmapStep() { return roadmapStep; }
	public void setRoadmapStep(RoadmapStep roadmapStep) { this.roadmapStep = roadmapStep; }
	public int getSortOrder() { return sortOrder; }
	public void setSortOrder(int sortOrder) { this.sortOrder = sortOrder; }
}
