package com.marcangelo.transaction_management_api.exception;

/** Bad input from the client. The controller turns it into a 400. */
public class ValidationException extends RuntimeException {

    public ValidationException(String message) {
        super(message);
    }
}
