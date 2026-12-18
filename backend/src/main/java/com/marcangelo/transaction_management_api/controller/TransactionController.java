package com.marcangelo.transaction_management_api.controller;

import com.marcangelo.transaction_management_api.dto.ApiResponse;
import com.marcangelo.transaction_management_api.dto.CreateTransactionRequest;
import com.marcangelo.transaction_management_api.exception.ValidationException;
import com.marcangelo.transaction_management_api.model.Transaction;
import com.marcangelo.transaction_management_api.service.TransactionService;
import java.util.List;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/transactions")
public class TransactionController {

    private static final Logger log = LoggerFactory.getLogger(TransactionController.class);

    private final TransactionService service;

    public TransactionController(TransactionService service) {
        this.service = service;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<Transaction>>> getAll() {
        try {
            log.info("GET /transactions");
            List<Transaction> transactions = service.getAll();
            log.info("GET /transactions returned {} transactions", transactions.size());
            return ResponseEntity.ok(ApiResponse.success("Loaded " + transactions.size() + " transactions", transactions));
        } catch (Exception e) {
            log.error("GET /transactions failed", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Could not load transactions. Please try again."));
        }
    }

    @PostMapping
    public ResponseEntity<ApiResponse<Transaction>> create(@RequestBody CreateTransactionRequest request) {
        try {
            log.info("POST /transactions");
            Transaction saved = service.create(request);
            log.info("POST /transactions saved with status {}", saved.status().label());
            return ResponseEntity.status(HttpStatus.CREATED)
                    .body(ApiResponse.success("Transaction added with status " + saved.status().label(), saved));
        } catch (ValidationException e) {
            log.warn("POST /transactions rejected: {}", e.getMessage());
            return ResponseEntity.badRequest().body(ApiResponse.error(e.getMessage()));
        } catch (Exception e) {
            log.error("POST /transactions failed", e);
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(ApiResponse.error("Could not save the transaction. Please try again."));
        }
    }
}
