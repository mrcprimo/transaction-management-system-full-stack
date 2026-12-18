package com.marcangelo.transaction_management_api.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.marcangelo.transaction_management_api.dto.CreateTransactionRequest;
import com.marcangelo.transaction_management_api.exception.ValidationException;
import com.marcangelo.transaction_management_api.model.Transaction;
import com.marcangelo.transaction_management_api.repository.TransactionCsvRepository;
import java.math.BigDecimal;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.stream.Stream;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.Arguments;
import org.junit.jupiter.params.provider.MethodSource;

class TransactionServiceTest {

    @TempDir
    Path dir;

    private TransactionService service;

    @BeforeEach
    void setUp() {
        service = new TransactionService(new TransactionCsvRepository(dir.resolve("t.csv"), null));
    }

    @Test
    void createsNormalizedTransactionWithAStatusAndSavesIt() {
        Transaction saved = service.create(new CreateTransactionRequest(
                "2025-03-15", "111122223333", "  Juan   Dela Cruz ", new BigDecimal("12.5")));

        assertThat(saved.transactionDate()).isEqualTo(LocalDate.of(2025, 3, 15));
        assertThat(saved.accountNumber()).isEqualTo("1111-2222-3333");
        assertThat(saved.accountHolderName()).isEqualTo("Juan Dela Cruz");
        assertThat(saved.amount()).isEqualTo(new BigDecimal("12.50"));
        assertThat(saved.status()).isNotNull();
        assertThat(service.getAll()).containsExactly(saved);
    }

    @ParameterizedTest(name = "{1}")
    @MethodSource("invalidRequests")
    void rejectsInvalidRequests(CreateTransactionRequest request, String expectedMessage) {
        assertThatThrownBy(() -> service.create(request))
                .isInstanceOf(ValidationException.class)
                .hasMessage(expectedMessage);
        assertThat(service.getAll()).isEmpty();
    }

    static Stream<Arguments> invalidRequests() {
        BigDecimal ok = new BigDecimal("10.00");
        String acct = "1111-2222-3333";
        return Stream.of(
                Arguments.of(null, "Request body is required"),
                Arguments.of(req(null, acct, "A", ok), "Transaction date is required"),
                Arguments.of(req("2025-02-30", acct, "A", ok), "Transaction date must be a real date in YYYY-MM-DD format"),
                Arguments.of(req("03/01/2025", acct, "A", ok), "Transaction date must be a real date in YYYY-MM-DD format"),
                Arguments.of(req("2025-03-01", " ", "A", ok), "Account number is required"),
                Arguments.of(req("2025-03-01", "1111-2222-333", "A", ok), "Account number must be 12 digits, like 7289-3445-1121"),
                Arguments.of(req("2025-03-01", "abcd-2222-3333", "A", ok), "Account number must be 12 digits, like 7289-3445-1121"),
                Arguments.of(req("2025-03-01", acct, "", ok), "Account holder name is required"),
                Arguments.of(req("2025-03-01", acct, "x".repeat(101), ok), "Account holder name must be 100 characters or fewer"),
                Arguments.of(req("2025-03-01", acct, "A", null), "Amount is required"),
                Arguments.of(req("2025-03-01", acct, "A", BigDecimal.ZERO), "Amount must be more than 0"),
                Arguments.of(req("2025-03-01", acct, "A", new BigDecimal("-5")), "Amount must be more than 0"),
                Arguments.of(req("2025-03-01", acct, "A", new BigDecimal("1.005")), "Amount can have up to 2 decimal places"),
                Arguments.of(req("2025-03-01", acct, "A", new BigDecimal("1234567890123")), "Amount is too large"));
    }

    private static CreateTransactionRequest req(String date, String account, String name, BigDecimal amount) {
        return new CreateTransactionRequest(date, account, name, amount);
    }
}
