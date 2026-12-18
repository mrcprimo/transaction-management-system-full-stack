package com.marcangelo.transaction_management_api.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

/** The CSV path points at a folder, so reading it fails. */
@SpringBootTest(properties = "app.csv.path=target")
@AutoConfigureMockMvc
class TransactionControllerFailureTest {

    @Autowired
    MockMvc mvc;

    @Test
    void unreadableCsvReturns500WithoutLeakingDetails() throws Exception {
        mvc.perform(get("/transactions"))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.success").value(false))
                .andExpect(jsonPath("$.message").value("Could not load transactions. Please try again."));
    }
}
