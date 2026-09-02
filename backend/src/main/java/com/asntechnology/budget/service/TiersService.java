package com.asntechnology.budget.service;

import com.asntechnology.budget.entity.RoleTiers;
import com.asntechnology.budget.entity.Tiers;
import com.asntechnology.budget.repository.TiersRepository;
import org.springframework.stereotype.Service;
import java.util.List;
@Service

public class TiersService {
    private final TiersRepository tiersRepository;
    public TiersService(TiersRepository tiersRepository) {
        this.tiersRepository = tiersRepository;
    }
    public Tiers creer(Tiers tiers) {
        return tiersRepository.save(tiers);
    }
    public List<Tiers> listerTous() {
        return tiersRepository.findAll();
    }
    public List<Tiers> listerParRole(RoleTiers role) {
        return tiersRepository.findByRole(role);
    }
    public Tiers obtenirParId(Long id) {
        return tiersRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Tiers introuvable"));
    }
    public Tiers modifier(Long id, Tiers donnees) {
        Tiers existant = obtenirParId(id);
        existant.setRaisonSocialeOuNom(donnees.getRaisonSocialeOuNom());
        existant.setContact(donnees.getContact());
        existant.setAdresse(donnees.getAdresse());
        existant.setCompteBancaire(donnees.getCompteBancaire());
        existant.setRole(donnees.getRole());
        return tiersRepository.save(existant);
    }

}
