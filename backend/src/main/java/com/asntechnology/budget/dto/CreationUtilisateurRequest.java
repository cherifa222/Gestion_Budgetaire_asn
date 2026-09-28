package com.asntechnology.budget.dto;

import com.asntechnology.budget.entity.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter

public class CreationUtilisateurRequest {
    @NotBlank(message = "le nom est obligatoire")
    private String nom;

    @NotBlank(message = "le login est obligatoire")
    private String login;

    @NotBlank(message = "le mot de passe est obligatoire")
    private String motDePasse;

    @NotNull(message = "le role est obligatoire")
    private Role role;
}
