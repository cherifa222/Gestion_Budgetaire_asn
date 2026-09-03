package com.asntechnology.budget.repository;

import com.asntechnology.budget.entity.Liquidation;
import org.springframework.data.jpa.repository.JpaRepository;
public interface LiquidationRepository extends JpaRepository<Liquidation, Long> {
}
