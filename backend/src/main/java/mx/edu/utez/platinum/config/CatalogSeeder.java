package mx.edu.utez.platinum.config;

import java.util.HashMap;
import java.util.Map;
import mx.edu.utez.platinum.model.*;
import mx.edu.utez.platinum.repository.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Carga inicial de la guía (solo si la tabla de trofeos está vacía).
 * Después todo se administra desde el panel del SuperAdmin.
 */
@Component
@Order(2)
public class CatalogSeeder implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(CatalogSeeder.class);

	private final CategoryRepository categories;
	private final RoadmapStepRepository roadmap;
	private final TrophyRepository trophies;

	public CatalogSeeder(CategoryRepository categories, RoadmapStepRepository roadmap, TrophyRepository trophies) {
		this.categories = categories;
		this.roadmap = roadmap;
		this.trophies = trophies;
	}

	// categoría: nombre | descripción
	private static final String[][] CATEGORIES = {
		{"Platino", "El trofeo final"},
		{"Historia", "Se obtienen solos al avanzar la trama"},
		{"Misiones secundarias", "Líneas de personajes opcionales"},
		{"Actividades", "Carreras, campos de tiro, pesca y minijuegos"},
		{"Coleccionables", "Escaneos, cartas, meditación y exploración"},
		{"Crimen", "Robos, golpes y persecuciones"},
		{"Secretos", "Easter eggs y acciones muy específicas"},
		{"Completista", "Progreso global y dinero"},
	};

	// paso | título | descripción | horas
	private static final String[][] ROADMAP = {
		{"1", "Termina la historia",
			"Juega los 5 capítulos sin prisa. Haz misiones opcionales, escaneos de vehículos y estudios de animales conforme aparezcan; adelantas mucho del 100 %. Los 13 trofeos de historia salen solos.", "70"},
		{"2", "Checklist del 100 %",
			"Al terminar la historia se desbloquea en Progreso > Estadísticas > 100 %. Pide 70/80 desafíos, 200 escaneos de vehículos, 100 estudios de animales, 300 acrobacias, 100 misiones opcionales y oro en los 42 campos de tiro.", "100"},
		{"3", "Extraños y limpieza",
			"Completa las 8 líneas de Extraños (no cuentan para el 100 %) y revisa qué trofeos sueltos te faltan con el filtro 'Pendientes'.", "10"},
	};

	// nombre | grado | descripción | consejo | oculto | perdible | categoría | paso
	private static final String[][] TROPHIES = {
		{"Vice Got a Price!", "PLATINUM", "Consigue todos los demás trofeos.", "Sin multijugador ni DLC. Los trucos desactivan trofeos y guardado: no los uses.", "0", "0", "Platino", ""},
		{"Just Like Paradise", "BRONZE", "Completa la misión 'Gone Fishing'.", "Primera misión del Capítulo 1.", "1", "0", "Historia", "1"},
		{"Paradise Lost", "BRONZE", "Completa el Capítulo 1.", null, "1", "0", "Historia", "1"},
		{"T**s Ass Drug Money", "BRONZE", "Completa el Capítulo 2.", null, "1", "0", "Historia", "1"},
		{"Trust", "BRONZE", "Completa la misión 'Breakfast Run'.", "Capítulo 2.", "1", "0", "Historia", "1"},
		{"Vice City, Baby!", "BRONZE", "Completa el Capítulo 3.", null, "1", "0", "Historia", "1"},
		{"Break the Bank", "BRONZE", "Completa 'The Cartel Heist'.", "Capítulo 3.", "1", "0", "Historia", "1"},
		{"Top of the World, Ma", "BRONZE", "Completa el Capítulo 4.", null, "1", "0", "Historia", "1"},
		{"Family Matters", "BRONZE", "Completa la misión 'Child's Play'.", "Capítulo 4.", "1", "0", "Historia", "1"},
		{"DWNFALL", "BRONZE", "Completa la misión 'Headliners'.", "Capítulo 4.", "1", "0", "Historia", "1"},
		{"Hi-Jacked", "BRONZE", "Completa 'VCIA Takedown'.", "Capítulo 4.", "1", "0", "Historia", "1"},
		{"Snow Storm", "BRONZE", "Completa 'Operation Savage Glory'.", "Capítulo 5.", "1", "0", "Historia", "1"},
		{"You Gotta Know When to Get Off", "GOLD", "Completa la misión final.", "Después puedes seguir en mundo libre; no hay repetición de misiones.", "1", "0", "Historia", "1"},
		{"Road to Rehabilitation", "BRONZE", "Termina la línea de misiones de Andy.", "5 encargos.", "1", "0", "Misiones secundarias", "1"},
		{"This Was No Boat Accident", "BRONZE", "Termina la línea de Kenton ('Maritime Dispute').", null, "1", "0", "Misiones secundarias", "1"},
		{"The Lone Rider", "BRONZE", "Termina la línea de misiones de Billy.", "5 encargos.", "1", "0", "Misiones secundarias", "1"},
		{"Supply & Demand", "BRONZE", "Termina la línea de Randy ('Delivery Day').", null, "1", "0", "Misiones secundarias", "1"},
		{"Spin On This!", "BRONZE", "Completa el segundo encargo de Tyrone.", "Consiste en destruir laboratorios.", "1", "0", "Misiones secundarias", "1"},
		{"Fair Game", "BRONZE", "Caza el animal único que te pide Bret.", null, "1", "0", "Misiones secundarias", "1"},
		{"Strangers & Freaks", "SILVER", "Completa 8 líneas de Extraños.", "No las pide el 100 %: déjalas para el final.", "0", "0", "Misiones secundarias", "3"},
		{"Master of None", "BRONZE", "Prueba una vez cada uno de los 9 tipos de actividad.", "Suele salir solo mientras haces el 100 %.", "0", "0", "Actividades", "2"},
		{"The Shootist", "SILVER", "Medalla de oro en los 42 desafíos de campo de tiro.", "Necesitas el pase 'Waiver' de $5 para entrar.", "0", "0", "Actividades", "2"},
		{"Top Fun", "BRONZE", "Gana una carrera de drones en cada una de las 14 ubicaciones.", null, "0", "0", "Actividades", "2"},
		{"Earn Cash, Not Kudos", "BRONZE", "Gana 20 carreras distintas.", null, "0", "0", "Actividades", "2"},
		{"Baited My Tackle", "BRONZE", "Gana a Cal en un desafío de pesca.", "Icono morado al oeste de Key Lento.", "0", "0", "Actividades", "2"},
		{"Stick Fiddler", "BRONZE", "Termina todos los niveles de un juego de arcade.", null, "0", "0", "Actividades", "2"},
		{"Cunning Stunts", "SILVER", "Completa 250 de las 397 acrobacias.", "El checklist del 100 % pide 300: haz esas y sale de paso.", "0", "0", "Coleccionables", "2"},
		{"You WAiNKer!", "SILVER", "Escanea 100 ubicaciones WAiNK.", null, "0", "0", "Coleccionables", "2"},
		{"Whip It Good", "BRONZE", "Descubre 100 vehículos.", "Escanea todo lo que veas desde la historia; el 100 % pide 200.", "0", "0", "Coleccionables", "1"},
		{"Don't Touch My Deck", "SILVER", "Completa 3 colecciones de cartas.", null, "0", "0", "Coleccionables", "2"},
		{"Positive Mental Attitude", "BRONZE", "Medita en 18 puntos de meditación.", "Algunas guías piden hacer la meditación opcional del balcón de Lucía (Cap. 1); hazla por si acaso.", "0", "0", "Coleccionables", "2"},
		{"The Goodtime State", "BRONZE", "Quita toda la niebla del mapa.", null, "0", "0", "Coleccionables", "2"},
		{"One Last Thing", "BRONZE", "Completa 50 de los 80 desafíos.", "El 100 % pide 70.", "0", "0", "Coleccionables", "2"},
		{"Maximum Withdrawal", "SILVER", "Roba 5 bóvedas de banco y escapa.", null, "0", "0", "Crimen", "2"},
		{"A Classic Blitz Play", "BRONZE", "Asalta un camión blindado y escapa.", null, "0", "0", "Crimen", "2"},
		{"Sneakthief", "BRONZE", "Roba una joyería sin que te detecten.", "Usa la ganzúa eléctrica (snap gun).", "0", "0", "Crimen", "2"},
		{"Hot Together", "BRONZE", "Escapa de 4 estrellas junto a tu pareja.", null, "0", "0", "Crimen", "2"},
		{"Retail Therapy", "BRONZE", "Roba 3 tiendas seguidas con tu pareja sin nivel de búsqueda.", null, "0", "0", "Crimen", "2"},
		{"Pest Control", "BRONZE", "Asalta una operación ilegal de cada pandilla.", null, "0", "0", "Crimen", "2"},
		{"Gunslinger", "BRONZE", "Abate 5 enemigos en un solo uso de Combat Focus.", null, "0", "0", "Crimen", "2"},
		{"Dime on the Dollar", "BRONZE", "Entrega $250,000 en billetes marcados a un perista.", null, "0", "0", "Crimen", "2"},
		{"Catch Me If You Can", "BRONZE", "Roba un avión del aeropuerto y escapa de la VCIA.", null, "1", "0", "Secretos", "3"},
		{"Challenging Tank", "BRONZE", "Roba un tanque militar y dispara a enemigos.", null, "1", "0", "Secretos", "3"},
		{"In The Beginning...", "BRONZE", "Pide un Apple Martini en el Ocean View Rooftop Bar.", null, "1", "0", "Secretos", "3"},
		{"Capital Offense", "BRONZE", "Atraviesa el escaparate de la agencia con el Banshee azul.", null, "1", "0", "Secretos", "3"},
		{"Let's Go Bowling", "BRONZE", "Roba los 3 objetos de valor del Kingpin Bowling.", null, "1", "0", "Secretos", "3"},
		{"Personal Best", "BRONZE", "Lleva la fuerza al máximo con ambos personajes.", null, "1", "0", "Secretos", "2"},
		{"Actions Speak Louder", "BRONZE", "Realiza 500 acciones que afecten tu perfil criminal.", null, "1", "0", "Secretos", "2"},
		{"Bad Luck, I Guess", "BRONZE", "Vuelve a robar Little Cuba Payday Loans con Lucía y huye a pie.", null, "1", "0", "Secretos", "3"},
		{"The Truth Is Out There", "BRONZE", "Completa el easter egg OVNI cerca de Kelly County.", null, "1", "0", "Secretos", "3"},
		{"Ten Pin", "BRONZE", "Tira a 10 peatones desde una moto en menos de 60 s.", null, "1", "0", "Secretos", "3"},
		{"A Long Road", "GOLD", "Alcanza el 100 % de compleción.", "El trofeo más largo. Sigue el checklist del juego.", "0", "0", "Completista", "2"},
		{"Treat Yo Self", "BRONZE", "Gasta $100,000 entre todos los tipos de tienda.", null, "0", "0", "Completista", "2"},
		{"Little Boxes", "BRONZE", "Compra los 8 garajes disponibles.", null, "0", "0", "Completista", "2"},
		{"On the Spot", "BRONZE", "Registra 10 vehículos con Scooter Bros.", null, "0", "0", "Completista", "2"},
	};

	/** Guías largas iniciales. Solo se escriben si el trofeo todavía no tiene una. */
	private static final Map<String, String> GUIDES = Map.of(
		"Vice Got a Price!",
			"Todo el platino es de un jugador y sale en una sola partida.\n\nNo hay ajustes de dificultad ni New Game+, y ninguna misión se puede repetir. Al terminar la historia sigues en mundo libre para completar lo que falte.\n\nGuarda en un slot manual antes de cada misión importante: hay 15 manuales y 1 automático.",
		"A Long Road",
			"El checklist oficial se desbloquea al terminar la historia, en Progreso > Estadísticas > 100 %.\n\nNo necesitas hacerlo todo, pero sí cerca del 60 % del contenido:\n• 70 de 80 desafíos\n• 200 de 277 escaneos de vehículos\n• 100 de 255 estudios de animales\n• 300 acrobacias\n• 100 misiones opcionales\n• Oro en los 42 campos de tiro\n\nSi escaneas vehículos y animales desde el inicio te ahorras muchas horas.",
		"The Shootist",
			"Hay 42 desafíos repartidos entre los campos de tiro del mapa.\n\nLos desafíos más complicados son los de tiempo con arma de un solo disparo: practica el cambio rápido de objetivo antes de buscar el oro. El oro de los 42 también cuenta para el 100 %.",
		"Cunning Stunts",
			"Hay 397 acrobacias en el mapa; el trofeo pide 250, pero el 100 % pide 300.\n\nUsa motos ligeras para las rampas y vehículos rápidos para los saltos largos. Las acrobacias completadas se marcan en el mapa al desbloquear el checklist.",
		"Strangers & Freaks",
			"Son líneas de personajes excéntricos que aparecen por el mapa. Algunas se activan solo con uno de los dos protagonistas.\n\nNo cuentan para el 100 %, así que deja las que no salgan naturalmente para el final del platino.",
		"Positive Mental Attitude",
			"Hay 18 puntos de meditación. Algunos solo los puede usar un personaje y otros los dos.\n\nVarias guías recomiendan hacer la meditación opcional del balcón de Lucía en el Capítulo 1. No está confirmado que sea obligatoria, pero cuesta un minuto hacerla.",
		"Maximum Withdrawal",
			"Hay 8 bóvedas de banco y el trofeo pide 5. Planea la ruta de escape antes de entrar: escapar es parte del requisito.\n\nLos bancos de zonas con menos policía son más fáciles para empezar."
	);

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		seed();
		trophies.findAll().stream()
				.filter(t -> t.getGuide() == null && GUIDES.containsKey(t.getName()))
				.forEach(t -> t.setGuide(GUIDES.get(t.getName())));
	}

	private void seed() {
		if (trophies.count() > 0) return;

		Map<String, Category> cats = new HashMap<>();
		for (int i = 0; i < CATEGORIES.length; i++) {
			String name = CATEGORIES[i][0];
			Category c = categories.findAll().stream().filter(x -> x.getName().equals(name)).findFirst().orElseGet(Category::new);
			c.setName(name);
			c.setDescription(CATEGORIES[i][1]);
			c.setSortOrder(i);
			cats.put(name, categories.save(c));
		}

		Map<String, RoadmapStep> steps = new HashMap<>();
		for (String[] r : ROADMAP) {
			int number = Integer.parseInt(r[0]);
			RoadmapStep s = roadmap.findAll().stream().filter(x -> x.getStepNumber() == number).findFirst().orElseGet(RoadmapStep::new);
			s.setStepNumber(number);
			s.setTitle(r[1]);
			s.setDescription(r[2]);
			s.setEstimatedHours(Integer.valueOf(r[3]));
			steps.put(r[0], roadmap.save(s));
		}

		int order = 0;
		for (String[] t : TROPHIES) {
			Trophy trophy = new Trophy();
			trophy.setName(t[0]);
			trophy.setGrade(Grade.valueOf(t[1]));
			trophy.setDescription(t[2]);
			trophy.setTip(t[3]);
			trophy.setHidden("1".equals(t[4]));
			trophy.setMissable("1".equals(t[5]));
			trophy.setCategory(cats.get(t[6]));
			trophy.setRoadmapStep(t[7].isEmpty() ? null : steps.get(t[7]));
			trophy.setSortOrder(order++);
			trophies.save(trophy);
		}
		log.info("Guía inicial cargada: {} trofeos", TROPHIES.length);
	}
}
