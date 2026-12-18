package com.marcangelo.transaction_management_api.dto;

import java.math.BigDecimal;

/** The body of POST /transactions. The server assigns the status. */
public record CreateTransactionRequest(
        String transactionDate,
        String accountNumber,
        String accountHolderName,
        BigDecimal amount) {
}
