package com.asntechnology.budget.repository;

import com.asntechnology.budget.entity.RoleTiers;
import com.asntechnology.budget.entity.Tiers;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TiersRepository extends JpaRepository<Tiers, Long> {
    List<Tiers> findByRole(RoleTiers role);

}
