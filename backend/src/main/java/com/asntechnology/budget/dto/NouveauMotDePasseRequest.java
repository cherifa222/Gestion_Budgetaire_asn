package com.asntechnology.budget.dto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;
@Getter
@Setter
public class NouveauMotDePasseRequest {
    @NotBlank(message = "le mot de passe est obligatoire")
    @Size(min = 8, message = "le mot de passe doit contenir au moins 8 caracteres")
    private String motDePasse;
}
