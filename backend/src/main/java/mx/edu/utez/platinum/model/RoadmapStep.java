package mx.edu.utez.platinum.model;

import jakarta.persistence.*;

/** Fase de la ruta al platino (historia, 100 %, limpieza...). */
@Entity
@Table(name = "roadmap_steps")
public class RoadmapStep {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false, unique = true)
	private int stepNumber;

	@Column(nullable = false, length = 80)
	private String title;

	@Column(nullable = false, length = 1000)
	private String description;

	private Integer estimatedHours;

	public Long getId() { return id; }
	public int getStepNumber() { return stepNumber; }
	public void setStepNumber(int stepNumber) { this.stepNumber = stepNumber; }
	public String getTitle() { return title; }
	public void setTitle(String title) { this.title = title; }
	public String getDescription() { return description; }
	public void setDescription(String description) { this.description = description; }
	public Integer getEstimatedHours() { return estimatedHours; }
	public void setEstimatedHours(Integer estimatedHours) { this.estimatedHours = estimatedHours; }
}
