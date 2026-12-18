package com.marcangelo.transaction_management_api.controller;

import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.in;
import static org.hamcrest.Matchers.startsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

/** Runs the whole app against a fresh copy of the seed CSV. */
@SpringBootTest(properties = "app.csv.path=target/test-data/${random.uuid}.csv")
@AutoConfigureMockMvc
class TransactionControllerTest {

    @Autowired
    MockMvc mvc;

    @Test
    void getReturnsAllSeedTransactionsWithAMessage() throws Exception {
        mvc.perform(get("/transactions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value("Loaded 12 transactions"))
                .andExpect(jsonPath("$.data", hasSize(12)))
                .andExpect(jsonPath("$.data[0].transactionDate").value("2025-03-01"))
                .andExpect(jsonPath("$.data[0].accountNumber").value("7289-3445-1121"))
                .andExpect(jsonPath("$.data[0].accountHolderName").value("Maria Johnson"))
                .andExpect(jsonPath("$.data[0].amount").value(150.00))
                .andExpect(jsonPath("$.data[0].status").value("Settled"));
    }

    @Test
    void postCreatesTransactionWithRandomStatus() throws Exception {
        mvc.perform(post("/transactions").contentType(MediaType.APPLICATION_JSON).content("""
                        {"transactionDate":"2025-03-11","accountNumber":"1234-5678-9012",
                         "accountHolderName":"Juan Dela Cruz","amount":99.5}
                        """))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.message").value(startsWith("Transaction added with status ")))
                .andExpect(jsonPath("$.data.transactionDate").value("2025-03-11"))
                .andExpect(jsonPath("$.data.amount").value(99.50))
                .andExpect(jsonPath("$.data.status").value(in(List.of("Pending", "Settled", "Failed"))));

        mvc.perform(get("/transactions")).andExpect(jsonPath("$.data", hasSize(13)));
    }

    @Test
    void postWithInvalidDataReturns400WithMessage() throws Exception {
        mvc.perform(post("/transactions").contentType(MediaType.APPLICATION_JSON).content("""
                        {"transactionDate":"2025-03-11","accountNumber":"123",
                         "accountHolderName":"Juan","amount":10}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.data").doesNotExist())
                .andExpect(jsonPath("$.message").value("Account number must be 12 digits, like 7289-3445-1121"));
    }

    @Test
    void postWithUnreadableBodyReturns400InTheSameShape() throws Exception {
        mvc.perform(post("/transactions").contentType(MediaType.APPLICATION_JSON).content("""
                        {"transactionDate":"2025-03-11","accountNumber":"1234-5678-9012",
                         "accountHolderName":"Juan","amount":"abc"}
                        """))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("The request is not valid. Check that every field has the right format."));
    }

    @Test
    void allowsCorsFromTheAngularDevServer() throws Exception {
        mvc.perform(options("/transactions")
                        .header("Origin", "http://localhost:4200")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"));
    }

    @Test
    void rejectsCorsFromOtherOrigins() throws Exception {
        mvc.perform(options("/transactions")
                        .header("Origin", "http://evil.example")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden());
    }
}
