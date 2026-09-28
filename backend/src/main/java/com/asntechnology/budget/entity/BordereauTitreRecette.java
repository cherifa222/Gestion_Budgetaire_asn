package com.asntechnology.budget.entity;

import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
@Entity
@Table(name = "bordereau_titre_recette")
@Getter
@Setter
@NoArgsConstructor

public class BordereauTitreRecette extends Bordereau {
}
