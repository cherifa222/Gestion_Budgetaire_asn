package com.asntechnology.budget.repository;
import com.asntechnology.budget.entity.Article;
import org.springframework.data.jpa.repository.JpaRepository;
public interface ArticleRepository extends JpaRepository<Article, Long> {
}
