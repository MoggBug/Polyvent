package ru.ystu.polyvent.common;

import jakarta.servlet.http.HttpServletRequest;
import java.net.URI;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.http.HttpStatus;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
@Order(Ordered.HIGHEST_PRECEDENCE)
public class ApiExceptionHandler {
    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ProblemDetail largeUpload() { return ProblemDetail.forStatusAndDetail(HttpStatus.CONTENT_TOO_LARGE, "Фото слишком большое. Максимальный размер — 5 МБ"); }

    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    ProblemDetail changed() {
        return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, "Событие изменилось. Обновите страницу перед сохранением");
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    ProblemDetail invalidParameter(MethodArgumentTypeMismatchException exception, HttpServletRequest request) {
        ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
                "Некорректное значение параметра: " + exception.getName());
        problem.setInstance(URI.create(request.getRequestURI()));
        return problem;
    }
}
