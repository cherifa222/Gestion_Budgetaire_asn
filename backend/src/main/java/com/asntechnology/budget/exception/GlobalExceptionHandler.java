package com.asntechnology.budget.exception;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;
import lombok.extern.slf4j.Slf4j;
import org.springframework.web.servlet.resource.NoResourceFoundException;
@Slf4j
@RestControllerAdvice
public class GlobalExceptionHandler {
    private Map<String, Object> corps(String message) {
        Map<String, Object> body = new HashMap<>();
        body.put("horodatage", LocalDateTime.now());
        body.put("erreur", message);
        return body;
    }
    @ExceptionHandler(CreditInsuffisantException.class)
    public ResponseEntity<Map<String, Object>>
    gererCreditInsuffisant(CreditInsuffisantException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(corps(e.getMessage()));
    }
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, Object>> gererIntrouvable(IllegalArgumentException
                                                                        e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(corps(e.getMessage()));
    }
    @ExceptionHandler(IllegalStateException.class)
    public ResponseEntity<Map<String, Object>> gererRegleMetier(IllegalStateException e) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(corps(e.getMessage()));
    }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>>
    gererValidation(MethodArgumentNotValidException e) {
        String messages = e.getBindingResult().getFieldErrors().stream()
                .map(f -> f.getField() + " : " + f.getDefaultMessage())
                .reduce((a, b) -> a + " ; " + b)
                .orElse("Donnees invalides");
        return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(corps(messages));
    }
    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<Map<String, Object>> gererAccesRefuse(AccessDeniedException e) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN)
                .body(corps("Vous n'avez pas les droits necessaires pour cette action"));
    }
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> gererErreurGenerique(Exception e) {
        log.error("Erreur non geree", e);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(corps("Une erreur inattendue est survenue"));
    }
    @ExceptionHandler(CompteVerrouilleException.class)
    public ResponseEntity<Map<String, Object>> gererCompteVerrouille(CompteVerrouilleException e) {
        return ResponseEntity.status(HttpStatus.LOCKED)   // 423
                .body(corps(e.getMessage()));
    }
    @ExceptionHandler(NoResourceFoundException.class)
    public ResponseEntity<Map<String, Object>> gererRessourceIntrouvable(NoResourceFoundException e) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND)
                .body(corps("Endpoint introuvable : " + e.getResourcePath()));
    }
}