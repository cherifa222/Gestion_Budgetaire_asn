package com.asntechnology.budget.repository;
import com.asntechnology.budget.entity.ReductionTitre;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
public interface ReductionTitreRepository extends JpaRepository<ReductionTitre, Long> {
    List<ReductionTitre> findByTitreRecette_Id(Long titreId);
}

