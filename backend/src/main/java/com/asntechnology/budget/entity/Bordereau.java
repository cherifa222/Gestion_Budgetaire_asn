package com.asntechnology.budget.entity;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;
import java.time.LocalDate;
@MappedSuperclass
@Getter
@Setter
public abstract class Bordereau {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;
    @Column(nullable = false)
    private LocalDate dateEmission = LocalDate.now();
}
