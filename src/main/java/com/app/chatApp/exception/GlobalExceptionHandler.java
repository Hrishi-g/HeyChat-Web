package com.app.chatApp.exception;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

import com.app.chatApp.dto.ExceptionDto;

@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ExceptionDto> handleValidationExceptions(MethodArgumentNotValidException ex) {
        String errorMessage = "Insufficient Credentials";
        if (ex.getBindingResult().hasFieldErrors() && ex.getBindingResult().getFieldError() != null) {
            String fieldMsg = ex.getBindingResult().getFieldError().getDefaultMessage();
            if (fieldMsg != null && !fieldMsg.isBlank()) {
                errorMessage = fieldMsg;
            }
        }
        return ResponseEntity.badRequest()
                .body(new ExceptionDto(HttpStatus.BAD_REQUEST.toString(), errorMessage));
    }

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<ExceptionDto> handleResponseStatusException(ResponseStatusException ex) {
        String message = ex.getReason() != null ? ex.getReason() : ex.getMessage();
        return ResponseEntity.status(ex.getStatusCode())
                .body(new ExceptionDto(ex.getStatusCode().toString(), message));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ExceptionDto> handleDataIntegrityViolationException(DataIntegrityViolationException ex) {
        String msg = ex.getMessage() != null ? ex.getMessage().toLowerCase() : "";
        String errorMessage = "User email already registered";
        if (msg.contains("email")) {
            errorMessage = "User email already registered";
        } else if (msg.contains("mbl") || msg.contains("mobile")) {
            errorMessage = "User mobile number already registered";
        }
        return ResponseEntity.status(HttpStatus.CONFLICT)
                .body(new ExceptionDto(HttpStatus.CONFLICT.toString(), errorMessage));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ExceptionDto> handleGenericException(Exception ex) {
        String message = ex.getMessage() != null ? ex.getMessage() : "Internal server error";
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                .body(new ExceptionDto(HttpStatus.INTERNAL_SERVER_ERROR.toString(), message));
    }
}
