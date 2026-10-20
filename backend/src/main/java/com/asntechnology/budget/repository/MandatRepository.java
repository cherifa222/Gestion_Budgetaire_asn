package com.asntechnology.budget.repository;

import com.asntechnology.budget.entity.Mandat;
import com.asntechnology.budget.entity.StatutMandat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
public interface MandatRepository extends JpaRepository<Mandat, Long> {
    List<Mandat> findByStatut(StatutMandat statut);

    @Query("SELECT COUNT(m) FROM Mandat m WHERE m.statut = :statut "
            + "AND m.ligneBudgetaire.exercice.numExercice = :exerciceId")
    long compterParStatutEtExercice(@Param("statut") StatutMandat statut,
                                    @Param("exerciceId") Long exerciceId);
}
