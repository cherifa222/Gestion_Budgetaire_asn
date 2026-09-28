package com.asntechnology.budget.repository;

import com.asntechnology.budget.entity.StatutTitre;
import com.asntechnology.budget.entity.TitreRecette;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;


public interface TitreRecetteRepository extends JpaRepository<TitreRecette, Long> {
    List<TitreRecette> findByStatut(StatutTitre statut);
}
