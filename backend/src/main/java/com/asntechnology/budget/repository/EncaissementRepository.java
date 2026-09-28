package com.asntechnology.budget.repository;

import com.asntechnology.budget.entity.Encaissement;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;


public interface EncaissementRepository extends JpaRepository<Encaissement, Long> {
    List<Encaissement> findByTitreRecette_Id(Long titreId);

}
