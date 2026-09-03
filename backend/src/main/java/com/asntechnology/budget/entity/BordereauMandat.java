package com.asntechnology.budget.entity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;
@Entity
@Table(name = "bordereau_mandat")
@Getter
@Setter
@NoArgsConstructor
public class BordereauMandat extends Bordereau {
    // dateEmission et id sont herites de Bordereau
}
