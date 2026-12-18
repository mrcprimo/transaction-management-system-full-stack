package com.marcangelo.transaction_management_api.model;

import com.fasterxml.jackson.annotation.JsonValue;

/** Stored and returned as its label: "Pending", "Settled" or "Failed". */
public enum TransactionStatus {
    PENDING("Pending"),
    SETTLED("Settled"),
    FAILED("Failed");

    private final String label;

    TransactionStatus(String label) {
        this.label = label;
    }

    @JsonValue
    public String label() {
        return label;
    }

    public static TransactionStatus fromLabel(String label) {
        for (TransactionStatus status : values()) {
            if (status.label.equalsIgnoreCase(label)) {
                return status;
            }
        }
        throw new IllegalArgumentException("Unknown status: " + label);
    }
}
