package com.marcangelo.transaction_management_api.repository;

import com.marcangelo.transaction_management_api.model.Transaction;
import com.marcangelo.transaction_management_api.model.TransactionStatus;
import java.io.IOException;
import java.io.InputStream;
import java.io.RandomAccessFile;
import java.io.Reader;
import java.io.UncheckedIOException;
import java.io.Writer;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.locks.ReentrantReadWriteLock;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVPrinter;
import org.apache.commons.csv.CSVRecord;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Repository;

/** Reads and appends transactions in a CSV file. Knows nothing about business rules. */
@Repository
public class TransactionCsvRepository {

    private static final Logger log = LoggerFactory.getLogger(TransactionCsvRepository.class);

    private static final String[] HEADERS =
            {"Transaction Date", "Account Number", "Account Holder Name", "Amount", "Status"};
    private static final CSVFormat READ_FORMAT = CSVFormat.DEFAULT.builder()
            .setHeader(HEADERS)
            .setSkipHeaderRecord(true)
            .setIgnoreEmptyLines(true)
            .setTrim(true)
            .get();
    private static final CSVFormat WRITE_FORMAT = CSVFormat.DEFAULT.builder()
            .setRecordSeparator("\n")
            .get();

    private final Path csvPath;
    /** Many readers at once, one writer at a time, so concurrent POSTs never mix their lines. */
    private final ReentrantReadWriteLock lock = new ReentrantReadWriteLock();

    public TransactionCsvRepository(
            @Value("${app.csv.path}") Path csvPath,
            @Value("${app.csv.seed}") Resource seed) {
        this.csvPath = csvPath;
        createFileIfMissing(seed);
    }

    public List<Transaction> findAll() {
        lock.readLock().lock();
        try (Reader reader = Files.newBufferedReader(csvPath, StandardCharsets.UTF_8);
             CSVParser parser = READ_FORMAT.parse(reader)) {
            List<Transaction> transactions = new ArrayList<>();
            for (CSVRecord record : parser) {
                try {
                    transactions.add(toTransaction(record));
                } catch (RuntimeException e) {
                    // One bad line should not hide every other transaction.
                    log.warn("Skipping malformed CSV line {}: {}", parser.getCurrentLineNumber(), e.getMessage());
                }
            }
            return transactions;
        } catch (IOException e) {
            throw new UncheckedIOException("Could not read " + csvPath, e);
        } finally {
            lock.readLock().unlock();
        }
    }

    public Transaction save(Transaction transaction) {
        lock.writeLock().lock();
        try {
            boolean needsLineBreak = !endsWithLineBreak();
            try (Writer writer = Files.newBufferedWriter(csvPath, StandardCharsets.UTF_8, StandardOpenOption.APPEND);
                 CSVPrinter printer = new CSVPrinter(writer, WRITE_FORMAT)) {
                if (needsLineBreak) {
                    printer.println();
                }
                printer.printRecord(
                        transaction.transactionDate(),
                        transaction.accountNumber(),
                        transaction.accountHolderName(),
                        transaction.amount().toPlainString(),
                        transaction.status().label());
            }
            return transaction;
        } catch (IOException e) {
            throw new UncheckedIOException("Could not write " + csvPath, e);
        } finally {
            lock.writeLock().unlock();
        }
    }

    private static Transaction toTransaction(CSVRecord record) {
        if (record.size() != HEADERS.length) {
            throw new IllegalArgumentException("expected " + HEADERS.length + " columns, found " + record.size());
        }
        return new Transaction(
                LocalDate.parse(record.get(0)),
                record.get(1),
                record.get(2),
                new BigDecimal(record.get(3)),
                TransactionStatus.fromLabel(record.get(4)));
    }

    /** A hand-edited file may not end with a line break; appending to it would join two rows. */
    private boolean endsWithLineBreak() throws IOException {
        try (RandomAccessFile file = new RandomAccessFile(csvPath.toFile(), "r")) {
            if (file.length() == 0) {
                return true;
            }
            file.seek(file.length() - 1);
            return file.read() == '\n';
        }
    }

    /** First start: copy the seed data, or write just the header if there is no seed. */
    private void createFileIfMissing(Resource seed) {
        if (Files.exists(csvPath)) {
            return;
        }
        try {
            Path parent = csvPath.toAbsolutePath().getParent();
            if (parent != null) {
                Files.createDirectories(parent);
            }
            if (seed != null && seed.exists()) {
                try (InputStream in = seed.getInputStream()) {
                    Files.copy(in, csvPath);
                }
                log.info("Created {} from seed {}", csvPath, seed.getDescription());
            } else {
                Files.writeString(csvPath, String.join(",", HEADERS) + "\n", StandardCharsets.UTF_8);
                log.info("Created empty {}", csvPath);
            }
        } catch (IOException e) {
            throw new UncheckedIOException("Could not create " + csvPath, e);
        }
    }
}
