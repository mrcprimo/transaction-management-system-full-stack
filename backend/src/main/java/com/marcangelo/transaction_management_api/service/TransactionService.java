package com.marcangelo.transaction_management_api.service;

import com.marcangelo.transaction_management_api.dto.CreateTransactionRequest;
import com.marcangelo.transaction_management_api.exception.ValidationException;
import com.marcangelo.transaction_management_api.model.Transaction;
import com.marcangelo.transaction_management_api.model.TransactionStatus;
import com.marcangelo.transaction_management_api.repository.TransactionCsvRepository;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;

/** Business rules. The rules match the UI's validateTransaction(). */
@Service
public class TransactionService {

    /** 12 digits in groups of 4; the dashes are optional on input. */
    private static final Pattern ACCOUNT_NUMBER = Pattern.compile("^(\\d{4})-?(\\d{4})-?(\\d{4})$");
    private static final int MAX_NAME_LENGTH = 100;
    private static final int MAX_AMOUNT_INTEGER_DIGITS = 12;

    private final TransactionCsvRepository repository;

    public TransactionService(TransactionCsvRepository repository) {
        this.repository = repository;
    }

    public List<Transaction> getAll() {
        return repository.findAll();
    }

    public Transaction create(CreateTransactionRequest request) {
        if (request == null) {
            throw new ValidationException("Request body is required");
        }
        Transaction transaction = new Transaction(
                parseDate(request.transactionDate()),
                normalizeAccountNumber(request.accountNumber()),
                normalizeName(request.accountHolderName()),
                validateAmount(request.amount()),
                randomStatus());
        return repository.save(transaction);
    }

    private static LocalDate parseDate(String value) {
        if (isBlank(value)) {
            throw new ValidationException("Transaction date is required");
        }
        try {
            return LocalDate.parse(value.trim());
        } catch (DateTimeParseException e) {
            throw new ValidationException("Transaction date must be a real date in YYYY-MM-DD format");
        }
    }

    private static String normalizeAccountNumber(String value) {
        if (isBlank(value)) {
            throw new ValidationException("Account number is required");
        }
        Matcher matcher = ACCOUNT_NUMBER.matcher(value.trim());
        if (!matcher.matches()) {
            throw new ValidationException("Account number must be 12 digits, like 7289-3445-1121");
        }
        return matcher.group(1) + "-" + matcher.group(2) + "-" + matcher.group(3);
    }

    /** Trims and keeps the name on one line. */
    private static String normalizeName(String value) {
        if (isBlank(value)) {
            throw new ValidationException("Account holder name is required");
        }
        String name = value.replaceAll("\\s+", " ").trim();
        if (name.length() > MAX_NAME_LENGTH) {
            throw new ValidationException("Account holder name must be " + MAX_NAME_LENGTH + " characters or fewer");
        }
        return name;
    }

    private static BigDecimal validateAmount(BigDecimal amount) {
        if (amount == null) {
            throw new ValidationException("Amount is required");
        }
        if (amount.signum() <= 0) {
            throw new ValidationException("Amount must be more than 0");
        }
        if (amount.stripTrailingZeros().scale() > 2) {
            throw new ValidationException("Amount can have up to 2 decimal places");
        }
        if (amount.precision() - amount.scale() > MAX_AMOUNT_INTEGER_DIGITS) {
            throw new ValidationException("Amount is too large");
        }
        return amount.setScale(2, RoundingMode.UNNECESSARY);
    }

    private static TransactionStatus randomStatus() {
        TransactionStatus[] statuses = TransactionStatus.values();
        return statuses[ThreadLocalRandom.current().nextInt(statuses.length)];
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }
}
