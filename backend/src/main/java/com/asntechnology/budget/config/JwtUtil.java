package com.asntechnology.budget.config;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.stereotype.Component;
import javax.crypto.SecretKey;
import java.util.Date;
@Component

public class JwtUtil {
    // Cle secrete de signature (32 caracteres minimum).
    private final SecretKey key = Keys.hmacShaKeyFor(
            "sigb-asn-technology-cle-secrete-2026-projet".getBytes());
    private final long EXPIRATION_MS = 1000 * 60 * 60 * 10; // 10 heures
    public String genererToken(String login, String role) {
        return Jwts.builder()
                .subject(login)
                .claim("role", role)
                .issuedAt(new Date())
                .expiration(new Date(System.currentTimeMillis() + EXPIRATION_MS))
                .signWith(key)
                .compact();
    }
    public String extraireLogin(String token) {
        return Jwts.parser().verifyWith(key).build()
                .parseSignedClaims(token).getPayload().getSubject();
    }
    public boolean estValide(String token) {
        try {
            Jwts.parser().verifyWith(key).build().parseSignedClaims(token);
            return true;
        } catch (JwtException | IllegalArgumentException e) {
            return false;
        }
    }
}
