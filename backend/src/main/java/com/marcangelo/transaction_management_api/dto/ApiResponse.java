package com.marcangelo.transaction_management_api.dto;

/**
 * Every response has the same shape, so the UI can always show {@code message}.
 * {@code data} is null when the request failed.
 */
public record ApiResponse<T>(boolean success, String message, T data) {

    public static <T> ApiResponse<T> success(String message, T data) {
        return new ApiResponse<>(true, message, data);
    }

    public static <T> ApiResponse<T> error(String message) {
        return new ApiResponse<>(false, message, null);
    }
}
