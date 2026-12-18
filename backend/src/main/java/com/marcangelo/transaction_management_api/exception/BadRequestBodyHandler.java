package com.marcangelo.transaction_management_api.exception;

import com.marcangelo.transaction_management_api.dto.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/**
 * Spring rejects a body it can't read (bad JSON, "abc" as the amount) before the controller runs,
 * so the controller's try/catch never sees it. This keeps that error in the same ApiResponse shape.
 */
@RestControllerAdvice
public class BadRequestBodyHandler {

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ApiResponse<Void>> handle(HttpMessageNotReadableException e) {
        return ResponseEntity.badRequest()
                .body(ApiResponse.error("The request is not valid. Check that every field has the right format."));
    }
}
