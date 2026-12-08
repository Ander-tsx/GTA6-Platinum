package mx.edu.utez.platinum.service;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.util.UUID;
import java.util.regex.Pattern;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

/** Guarda las imágenes de los comentarios en disco (volumen de Docker). */
@Service
public class UploadService {

	public static final Pattern SAFE_NAME = Pattern.compile("^[a-f0-9-]{36}\\.(png|jpg|gif|webp)$");
	private static final long MAX_BYTES = 4 * 1024 * 1024;

	private final Path dir;

	public UploadService(@Value("${app.uploads.dir}") String dir) throws IOException {
		this.dir = Path.of(dir).toAbsolutePath().normalize();
		Files.createDirectories(this.dir);
	}

	/** Valida por contenido (no por extensión) y devuelve el nombre generado. */
	public String store(MultipartFile file) {
		if (file.getSize() > MAX_BYTES) {
			throw new ResponseStatusException(HttpStatus.PAYLOAD_TOO_LARGE, "La imagen pesa más de 4 MB");
		}
		byte[] head = new byte[12];
		try (InputStream in = file.getInputStream()) {
			if (in.readNBytes(head, 0, 12) < 12) throw badImage();
		} catch (IOException e) {
			throw badImage();
		}
		String ext = detect(head);
		String name = UUID.randomUUID() + "." + ext;
		try (InputStream in = file.getInputStream()) {
			Files.copy(in, dir.resolve(name), StandardCopyOption.REPLACE_EXISTING);
		} catch (IOException e) {
			throw new ResponseStatusException(HttpStatus.INTERNAL_SERVER_ERROR, "No se pudo guardar la imagen");
		}
		return name;
	}

	public Path resolve(String name) {
		if (!SAFE_NAME.matcher(name).matches()) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Imagen no encontrada");
		}
		Path path = dir.resolve(name);
		if (!Files.isRegularFile(path)) {
			throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Imagen no encontrada");
		}
		return path;
	}

	public void delete(String name) {
		if (name == null || !SAFE_NAME.matcher(name).matches()) return;
		try {
			Files.deleteIfExists(dir.resolve(name));
		} catch (IOException ignored) {
			// Un archivo huérfano no rompe nada
		}
	}

	public static MediaType mediaType(String name) {
		return switch (name.substring(name.lastIndexOf('.') + 1)) {
			case "png" -> MediaType.IMAGE_PNG;
			case "gif" -> MediaType.IMAGE_GIF;
			case "webp" -> MediaType.parseMediaType("image/webp");
			default -> MediaType.IMAGE_JPEG;
		};
	}

	private static String detect(byte[] h) {
		if ((h[0] & 0xFF) == 0x89 && h[1] == 'P' && h[2] == 'N' && h[3] == 'G') return "png";
		if ((h[0] & 0xFF) == 0xFF && (h[1] & 0xFF) == 0xD8 && (h[2] & 0xFF) == 0xFF) return "jpg";
		if (h[0] == 'G' && h[1] == 'I' && h[2] == 'F' && h[3] == '8') return "gif";
		if (h[0] == 'R' && h[1] == 'I' && h[2] == 'F' && h[3] == 'F' && h[8] == 'W' && h[9] == 'E' && h[10] == 'B' && h[11] == 'P') return "webp";
		throw badImage();
	}

	private static ResponseStatusException badImage() {
		return new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE, "Solo se aceptan imágenes PNG, JPG, GIF o WEBP");
	}
}
