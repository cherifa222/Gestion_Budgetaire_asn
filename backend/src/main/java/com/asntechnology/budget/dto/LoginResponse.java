package com.asntechnology.budget.dto;

import lombok.AllArgsConstructor;
import lombok.Getter;
@Getter
@AllArgsConstructor

public class LoginResponse {
    private String token;
    private String role;
    private String nom;
}
