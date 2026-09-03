package com.asntechnology.budget.repository;

import com.asntechnology.budget.entity.Mandat;
import com.asntechnology.budget.entity.StatutMandat;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface MandatRepository extends JpaRepository<Mandat, Long> {
    List<Mandat> findByStatut(StatutMandat statut);
}
