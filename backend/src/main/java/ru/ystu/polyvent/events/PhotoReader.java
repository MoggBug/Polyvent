package ru.ystu.polyvent.events;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Locale;
import javax.imageio.ImageIO;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;

@Component
public class PhotoReader {
    private static final int MAX_BYTES = 5 * 1024 * 1024;

    public EventPhoto read(Long eventId, MultipartFile file) {
        if (file.isEmpty() || file.getSize() > MAX_BYTES) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Выберите фото размером до 5 МБ");
        }
        try (var input = ImageIO.createImageInputStream(new ByteArrayInputStream(file.getBytes()))) {
            var readers = ImageIO.getImageReaders(input);
            if (!readers.hasNext()) {
                throw invalidPhoto();
            }
            var reader = readers.next();
            try {
                reader.setInput(input);
                String format = reader.getFormatName().toLowerCase(Locale.ROOT);
                if ((!format.equals("jpeg") && !format.equals("png"))
                        || (long) reader.getWidth(0) * reader.getHeight(0) > 16_000_000) {
                    throw invalidPhoto();
                }
                var output = new ByteArrayOutputStream();
                var parameters = reader.getDefaultReadParam();
                int scale = Math.max(1, (Math.max(reader.getWidth(0), reader.getHeight(0)) + 2047) / 2048);
                parameters.setSourceSubsampling(scale, scale, 0, 0);
                ImageIO.write(reader.read(0, parameters), format, output);
                if (output.size() > MAX_BYTES) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Сократите размер фотографии до 5 МБ");
                }
                return new EventPhoto(eventId, "image/" + format, output.toByteArray());
            } finally {
                reader.dispose();
            }
        } catch (IOException exception) {
            throw invalidPhoto();
        }
    }

    private ResponseStatusException invalidPhoto() {
        return new ResponseStatusException(HttpStatus.BAD_REQUEST,
                "Нужна исправная фотография JPEG или PNG, не больше 16 мегапикселей");
    }
}
