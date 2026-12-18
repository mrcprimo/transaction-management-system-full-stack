package com.marcangelo.transaction_management_api.repository;

import static org.assertj.core.api.Assertions.assertThat;

import com.marcangelo.transaction_management_api.model.Transaction;
import com.marcangelo.transaction_management_api.model.TransactionStatus;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.ClassPathResource;

class TransactionCsvRepositoryTest {

    private static final String HEADER = "Transaction Date,Account Number,Account Holder Name,Amount,Status\n";

    @TempDir
    Path dir;

    @Test
    void createsFileFromSeedOnFirstStart() {
        Path csv = dir.resolve("data/transactions.csv");
        TransactionCsvRepository repository =
                new TransactionCsvRepository(csv, new ClassPathResource("seed/transactions.csv"));

        List<Transaction> all = repository.findAll();

        assertThat(csv).exists();
        assertThat(all).hasSize(12);
        assertThat(all.getFirst()).isEqualTo(new Transaction(
                LocalDate.of(2025, 3, 1), "7289-3445-1121", "Maria Johnson",
                new BigDecimal("150.00"), TransactionStatus.SETTLED));
    }

    @Test
    void createsHeaderOnlyFileWhenThereIsNoSeed() throws Exception {
        Path csv = dir.resolve("transactions.csv");
        TransactionCsvRepository repository = new TransactionCsvRepository(csv, null);

        assertThat(repository.findAll()).isEmpty();
        assertThat(Files.readString(csv)).isEqualTo(HEADER);
    }

    @Test
    void savedTransactionIsReadBackIncludingCommaAndQuoteInName() {
        TransactionCsvRepository repository = new TransactionCsvRepository(dir.resolve("t.csv"), null);
        Transaction transaction = new Transaction(
                LocalDate.of(2025, 4, 1), "1111-2222-3333", "Dela Cruz, \"JJ\" Juan",
                new BigDecimal("10.50"), TransactionStatus.PENDING);

        repository.save(transaction);

        assertThat(repository.findAll()).containsExactly(transaction);
    }

    @Test
    void skipsMalformedRowsAndKeepsTheRest() throws Exception {
        Path csv = dir.resolve("t.csv");
        Files.writeString(csv, HEADER
                + "2025-03-01,7289-3445-1121,Maria Johnson,150.00,Settled\n"
                + "not-a-date,1122-3456-7890,John Smith,75.50,Pending\n"
                + "2025-03-03,3344-5566-7788,Robert Chen,abc,Settled\n"
                + "2025-03-04,8899-0011-2233,Sarah Williams,310.75,Unknown\n"
                + "2025-03-05,2233-4455-6677,Emily Taylor\n"
                + "2025-03-06,1357-2468-9012,Michael Brown,99.95,Failed\n");
        TransactionCsvRepository repository = new TransactionCsvRepository(csv, null);

        assertThat(repository.findAll())
                .extracting(Transaction::accountHolderName)
                .containsExactly("Maria Johnson", "Michael Brown");
    }

    @Test
    void appendsOnANewLineWhenFileDoesNotEndWithLineBreak() throws Exception {
        Path csv = dir.resolve("t.csv");
        Files.writeString(csv, HEADER + "2025-03-01,7289-3445-1121,Maria Johnson,150.00,Settled");
        TransactionCsvRepository repository = new TransactionCsvRepository(csv, null);

        repository.save(new Transaction(
                LocalDate.of(2025, 4, 1), "1111-2222-3333", "New Person",
                new BigDecimal("1.00"), TransactionStatus.FAILED));

        assertThat(repository.findAll())
                .extracting(Transaction::accountHolderName)
                .containsExactly("Maria Johnson", "New Person");
    }

    @Test
    void doesNotOverwriteAnExistingFile() throws Exception {
        Path csv = dir.resolve("t.csv");
        String existing = HEADER + "2025-03-01,7289-3445-1121,Maria Johnson,150.00,Settled\n";
        Files.writeString(csv, existing);

        new TransactionCsvRepository(csv, new ByteArrayResource(HEADER.getBytes(StandardCharsets.UTF_8)));

        assertThat(Files.readString(csv)).isEqualTo(existing);
    }
}
