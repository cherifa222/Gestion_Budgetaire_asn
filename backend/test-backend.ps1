# =====================================================================
# test-backend.ps1  -  Campagne de tests du backend SIGB (ASN Technology)
#
# Usage (depuis le dossier ou se trouve ce fichier) :
#     powershell -ExecutionPolicy Bypass -File .\test-backend.ps1
#
# Pre-requis : le backend tourne sur http://localhost:8080
#              (dans les logs : "Started BudgetBackendApplication")
#
# Le script cree ses propres donnees de test (exercice avec une annee >= 3000,
# utilisateur "test_xxxxxx") et ecrit le resultat dans rapport-tests.txt
# =====================================================================

$BASE = "http://localhost:8080"

# ---- Identifiants reels de tes 3 comptes DataSeeder (modifie ici si besoin) ----
$LOGIN_DG   = "dg.kabore";  $MDP_DG   = "dg2026"
$LOGIN_SFC  = "a.odg";      $MDP_SFC  = "sf2026"
$LOGIN_CSC  = "a.drabo"; $MDP_CSC = "sc2026"

# Mettre $false si le verrouillage apres 3 echecs n'est pas encore code
$TEST_VERROUILLAGE = $true

$script:Pass = 0
$script:Fail = 0
$script:Failures = @()

# ---------------------------------------------------------------------
# Outils
# ---------------------------------------------------------------------
function Api {
    param([string]$Method, [string]$Path, [string]$Token = "", $Body = $null)

    $headers = @{}
    if ($Token -ne "") { $headers["Authorization"] = "Bearer " + $Token }

    $params = @{
        Uri             = ($BASE + $Path)
        Method          = $Method
        Headers         = $headers
        UseBasicParsing = $true
    }
    if ($null -ne $Body) {
        $params["ContentType"] = "application/json"
        $params["Body"] = ($Body | ConvertTo-Json -Depth 8 -Compress)
    }

    try {
        $resp = Invoke-WebRequest @params
        $raw = [string]$resp.Content
        $data = $null
        if ($raw.Trim() -ne "") {
            try { $data = $raw | ConvertFrom-Json } catch { $data = $raw }
        }
        return [pscustomobject]@{ Status = [int]$resp.StatusCode; Data = $data; Raw = $raw }
    }
    catch {
        $err = $_
        $status = 0
        if ($err.Exception.Response) {
            try { $status = [int]$err.Exception.Response.StatusCode } catch { $status = 0 }
        }
        $raw = ""
        if ($err.ErrorDetails -and $err.ErrorDetails.Message) { $raw = [string]$err.ErrorDetails.Message }
        if ($raw -eq "" -and $err.Exception.Response) {
            try {
                $sr = New-Object System.IO.StreamReader($err.Exception.Response.GetResponseStream())
                $raw = $sr.ReadToEnd()
            } catch { }
        }
        if ($raw -eq "" -and $status -eq 0) { $raw = $err.Exception.Message }
        $data = $null
        if ($raw.Trim() -ne "") {
            try { $data = $raw | ConvertFrom-Json } catch { $data = $raw }
        }
        return [pscustomobject]@{ Status = $status; Data = $data; Raw = $raw }
    }
}

function Short($r) {
    $t = [string]$r.Raw
    if ($t.Length -gt 220) { $t = $t.Substring(0, 220) + "..." }
    return "(HTTP " + $r.Status + ") " + $t
}

function IsOk($r)  { return ($r.Status -ge 200 -and $r.Status -lt 300) }
function Is4xx($r) { return ($r.Status -ge 400 -and $r.Status -lt 500) }
function Has($r, $txt) { return ([string]$r.Raw).ToLower().Contains(([string]$txt).ToLower()) }

function D($x) {
    if ($null -eq $x) { return [decimal]0 }
    return [decimal]$x
}

function Check {
    param([string]$Name, [bool]$Condition, [string]$Detail = "")
    if ($Condition) {
        Write-Host ("[PASS] " + $Name) -ForegroundColor Green
        $script:Pass++
    }
    else {
        Write-Host ("[FAIL] " + $Name + "  " + $Detail) -ForegroundColor Red
        $script:Fail++
        $script:Failures += ("[FAIL] " + $Name + "  " + $Detail)
    }
}

function Section($titre) {
    Write-Host ""
    Write-Host ("=== " + $titre + " ===") -ForegroundColor Cyan
}

function Summary {
    Write-Host ""
    Write-Host "==================== RESULTAT ====================" -ForegroundColor Cyan
    Write-Host ("PASS : " + $script:Pass) -ForegroundColor Green
    $couleur = "Green"
    if ($script:Fail -gt 0) { $couleur = "Red" }
    Write-Host ("FAIL : " + $script:Fail) -ForegroundColor $couleur

    $lignes = @()
    $lignes += ("Date : " + (Get-Date -Format "yyyy-MM-dd HH:mm:ss"))
    $lignes += ("PASS : " + $script:Pass + "   FAIL : " + $script:Fail)
    $lignes += ""
    if ($script:Fail -gt 0) {
        Write-Host ""
        Write-Host "Echecs (a m'envoyer, ils sont aussi dans rapport-tests.txt) :" -ForegroundColor Yellow
        foreach ($f in $script:Failures) {
            Write-Host $f
            $lignes += $f
        }
    }
    else {
        $lignes += "Aucun echec."
    }
    $lignes | Out-File -FilePath ".\rapport-tests.txt" -Encoding utf8
}

function Abort($msg) {
    Write-Host ("ABANDON : " + $msg) -ForegroundColor Red
    $script:Fail++
    $script:Failures += ("[ABANDON] " + $msg)
    Summary
    exit 1
}

function Login($login, $motDePasse) {
    return (Api -Method POST -Path "/api/auth/login" -Body @{ login = $login; motDePasse = $motDePasse })
}

$stamp = Get-Date -Format "HHmmss"
$annee = Get-Random -Minimum 3000 -Maximum 9000

# ---------------------------------------------------------------------
Section "0. Le backend repond-il ?"
# ---------------------------------------------------------------------
$r = Login $LOGIN_DG $MDP_DG
if ($r.Status -eq 0) {
    Abort ("Backend injoignable sur " + $BASE + " : lance d'abord l'application (Started BudgetBackendApplication). Detail : " + $r.Raw)
}
Check "Le serveur repond sur le port 8080" ($r.Status -ne 0) (Short $r)

# ---------------------------------------------------------------------
Section "1. Authentification"
# ---------------------------------------------------------------------
$rDG = Login $LOGIN_DG $MDP_DG
Check "Connexion DG (HTTP 200)" (IsOk $rDG) (Short $rDG)
Check "Connexion DG : role = DG" ($rDG.Data.role -eq "DG") (Short $rDG)
Check "Connexion DG : un token est renvoye" (([string]$rDG.Data.token).Length -gt 20) (Short $rDG)
Check "Connexion DG : le mot de passe n'apparait jamais dans la reponse" (-not (Has $rDG "motDePasse")) (Short $rDG)

$rSFC = Login $LOGIN_SFC $MDP_SFC
Check "Connexion Service Financier (HTTP 200)" (IsOk $rSFC) (Short $rSFC)
Check "Connexion Service Financier : role = SERVICE_FINANCIER" ($rSFC.Data.role -eq "SERVICE_FINANCIER") (Short $rSFC)

$rCSC = Login $LOGIN_CSC $MDP_CSC
Check "Connexion Service Commercial (HTTP 200)" (IsOk $rCSC) (Short $rCSC)
Check "Connexion Service Commercial : role = SERVICE_COMMERCIAL" ($rCSC.Data.role -eq "SERVICE_COMMERCIAL") (Short $rCSC)

$dg  = [string]$rDG.Data.token
$sfc = [string]$rSFC.Data.token
$csc = [string]$rCSC.Data.token
if ($dg.Length -lt 20 -or $sfc.Length -lt 20 -or $csc.Length -lt 20) {
    Abort "Un des 3 comptes ne se connecte pas : verifie LOGIN_DG/MDP_DG, LOGIN_SFC/MDP_SFC, LOGIN_CSC/MDP_CSC en haut du script."
}

$rInconnu = Login ("inconnu" + $stamp) "nimportequoi"
Check "Login inexistant refuse (4xx, pas de 500)" (Is4xx $rInconnu) (Short $rInconnu)

$rNoTok = Api -Method GET -Path "/api/lignes-budgetaires/exercice/1"
Check "Route protegee sans token refusee (401 ou 403)" ($rNoTok.Status -eq 401 -or $rNoTok.Status -eq 403) (Short $rNoTok)

$rBadTok = Api -Method GET -Path "/api/lignes-budgetaires/exercice/1" -Token "abc.def.ghi"
Check "Token invalide refuse (401 ou 403)" ($rBadTok.Status -eq 401 -or $rBadTok.Status -eq 403) (Short $rBadTok)

# ---------------------------------------------------------------------
Section "2. Utilisateurs, roles et verrouillage de compte"
# ---------------------------------------------------------------------
$testLogin = "test_" + $stamp
$testMdp = "Test@2026"
$newUser = @{ nom = "Utilisateur de test"; login = $testLogin; motDePasse = $testMdp; role = "SERVICE_COMMERCIAL" }

$rU = Api -Method POST -Path "/api/utilisateurs" -Token $dg -Body $newUser
Check "DG cree un utilisateur (HTTP 2xx)" (IsOk $rU) (Short $rU)
Check "Utilisateur cree : le mot de passe n'est pas expose" (-not (Has $rU "motDePasse")) (Short $rU)
$userId = $rU.Data.id

$rU2 = Api -Method POST -Path "/api/utilisateurs" -Token $sfc -Body @{ nom = "X"; login = ("x" + $stamp); motDePasse = "Test@2026"; role = "DG" }
Check "Le Service Financier ne peut PAS creer d'utilisateur (403)" ($rU2.Status -eq 403) (Short $rU2)

$rU3 = Api -Method POST -Path "/api/utilisateurs" -Token $csc -Body @{ nom = "X"; login = ("y" + $stamp); motDePasse = "Test@2026"; role = "DG" }
Check "Le Service Commercial ne peut PAS creer d'utilisateur (403)" ($rU3.Status -eq 403) (Short $rU3)

$rOk = Login $testLogin $testMdp
Check "Le nouvel utilisateur peut se connecter" (IsOk $rOk) (Short $rOk)

$bad1 = Login $testLogin "MauvaisMdp1"
Check "Mauvais mot de passe refuse (4xx, pas de 500) - tentative 1" (Is4xx $bad1) (Short $bad1)

if ($TEST_VERROUILLAGE) {
    $bad2 = Login $testLogin "MauvaisMdp2"
    Check "Mauvais mot de passe refuse - tentative 2" (Is4xx $bad2) (Short $bad2)
    $bad3 = Login $testLogin "MauvaisMdp3"
    Check "Mauvais mot de passe refuse - tentative 3" (Is4xx $bad3) (Short $bad3)

    $locked = Login $testLogin $testMdp
    Check "Apres 3 echecs, meme le BON mot de passe est refuse : compte verrouille (HTTP 423)" ($locked.Status -eq 423) (Short $locked)

    if ($null -ne $userId) {
        $unlock = Api -Method PUT -Path ("/api/utilisateurs/" + $userId + "/deverrouiller") -Token $dg
        Check "Le DG deverrouille le compte (HTTP 2xx)" (IsOk $unlock) (Short $unlock)
        $again = Login $testLogin $testMdp
        Check "Apres deverrouillage, la connexion refonctionne" (IsOk $again) (Short $again)
    }

    $unlockSfc = Api -Method PUT -Path ("/api/utilisateurs/" + $userId + "/deverrouiller") -Token $sfc
    Check "Le Service Financier ne peut PAS deverrouiller un compte (403)" ($unlockSfc.Status -eq 403) (Short $unlockSfc)
}
else {
    Write-Host "[SKIP] Test de verrouillage desactive (TEST_VERROUILLAGE = false)" -ForegroundColor Yellow
}

# ---------------------------------------------------------------------
Section "3. Exercice, nomenclature et lignes budgetaires"
# ---------------------------------------------------------------------
$rEx = Api -Method POST -Path "/api/exercices" -Token $sfc -Body @{ annee = $annee }
Check ("Creation de l'exercice " + $annee + " (HTTP 2xx)") (IsOk $rEx) (Short $rEx)
$exId = $rEx.Data.numExercice
if ($null -eq $exId) { Abort "Impossible de continuer sans exercice (verifie POST /api/exercices)." }

$rT = Api -Method POST -Path "/api/titres" -Token $sfc -Body @{ code = "T1"; libelle = "Titre de test" }
Check "Creation du Titre" (IsOk $rT) (Short $rT)
$tId = $rT.Data.id
if ($null -eq $tId) { Abort "Impossible de continuer sans Titre." }

$rC = Api -Method POST -Path ("/api/titres/" + $tId + "/chapitres") -Token $sfc -Body @{ code = "C1"; libelle = "Chapitre de test" }
Check "Creation du Chapitre (directement sous le Titre)" (IsOk $rC) (Short $rC)
$cId = $rC.Data.id
if ($null -eq $cId) { Abort "Impossible de continuer sans Chapitre." }

$rA = Api -Method POST -Path ("/api/titres/chapitres/" + $cId + "/articles") -Token $sfc -Body @{ code = "A1"; libelle = "Article de test" }
Check "Creation de l'Article" (IsOk $rA) (Short $rA)
$aId = $rA.Data.id
if ($null -eq $aId) { Abort "Impossible de continuer sans Article." }

$rP = Api -Method POST -Path ("/api/titres/articles/" + $aId + "/paragraphes") -Token $sfc -Body @{ code = "P1"; libelle = "Paragraphe de test" }
Check "Creation du Paragraphe" (IsOk $rP) (Short $rP)
$paraId = $rP.Data.id
if ($null -eq $paraId) { Abort "Impossible de continuer sans Paragraphe." }

$rTs = Api -Method GET -Path "/api/titres" -Token $sfc
Check "Liste des titres (HTTP 200, non vide)" ((IsOk $rTs) -and (@($rTs.Data).Count -ge 1)) (Short $rTs)

$ligPath = "/api/lignes-budgetaires/paragraphe/" + $paraId + "/exercice/" + $exId
$rLA = Api -Method POST -Path $ligPath -Token $sfc -Body @{ libelle = "Ligne A depenses"; montantPrevisionnel = 1000000 }
Check "Creation de la ligne budgetaire A (1 000 000)" (IsOk $rLA) (Short $rLA)
$lA = $rLA.Data.id
if ($null -eq $lA) { Abort "Impossible de continuer sans ligne budgetaire A." }
Check "Ligne A : codeComplet = T1.C1.A1.P1 (nomenclature sans Section)" ($rLA.Data.codeComplet -eq "T1.C1.A1.P1") (Short $rLA)
Check "Ligne A : montantConsomme = 0" ((D $rLA.Data.montantConsomme) -eq 0) (Short $rLA)
Check "Ligne A : montantDisponible = 1 000 000" ((D $rLA.Data.montantDisponible) -eq 1000000) (Short $rLA)

$rLB = Api -Method POST -Path $ligPath -Token $sfc -Body @{ libelle = "Ligne B formation"; montantPrevisionnel = 500000 }
Check "Creation de la ligne budgetaire B (500 000)" (IsOk $rLB) (Short $rLB)
$lB = $rLB.Data.id

$rLR = Api -Method POST -Path $ligPath -Token $sfc -Body @{ libelle = "Ligne R recettes"; montantPrevisionnel = 5000000; sens = "RECETTE" }
Check "Creation de la ligne budgetaire R recettes (5 000 000)" (IsOk $rLR) (Short $rLR)
$lR = $rLR.Data.id
if ($null -eq $lB -or $null -eq $lR) { Abort "Impossible de continuer sans lignes B et R." }

$rNeg = Api -Method POST -Path $ligPath -Token $sfc -Body @{ libelle = "Ligne invalide"; montantPrevisionnel = -5 }
Check "Montant previsionnel negatif refuse (400)" ($rNeg.Status -eq 400) (Short $rNeg)

$rNoP = Api -Method POST -Path ("/api/lignes-budgetaires/paragraphe/99999999/exercice/" + $exId) -Token $sfc -Body @{ libelle = "X"; montantPrevisionnel = 10 }
Check "Paragraphe inexistant : erreur propre (404)" ($rNoP.Status -eq 404) (Short $rNoP)

$rLst = Api -Method GET -Path ("/api/lignes-budgetaires/exercice/" + $exId) -Token $sfc
Check "Liste des lignes de l'exercice : 3 lignes" ((IsOk $rLst) -and (@($rLst.Data).Count -eq 3)) (Short $rLst)

# ---------------------------------------------------------------------
Section "3b. Validation de l'exercice (obligatoire avant toute execution)"
# ---------------------------------------------------------------------
$rExSub = Api -Method PUT -Path ("/api/exercices/" + $exId + "/soumettre") -Token $sfc
Check "Soumission de l'exercice (statut SOUMIS)" ((IsOk $rExSub) -and ($rExSub.Data.statut -eq "SOUMIS")) (Short $rExSub)

$rExVal = Api -Method PUT -Path ("/api/exercices/" + $exId + "/valider") -Token $dg
Check "Le DG valide l'exercice (statut VALIDE)" ((IsOk $rExVal) -and ($rExVal.Data.statut -eq "VALIDE")) (Short $rExVal)

$rLigApres = Api -Method POST -Path $ligPath -Token $sfc -Body @{ libelle = "Ligne tardive"; montantPrevisionnel = 10 }
Check "Ajout d'une ligne sur un exercice VALIDE refuse (400)" ($rLigApres.Status -eq 400) (Short $rLigApres)

# ---------------------------------------------------------------------
Section "4. Tiers (RG16 : un tiers peut etre creancier ET debiteur)"
# ---------------------------------------------------------------------
$rTc = Api -Method POST -Path "/api/tiers" -Token $sfc -Body @{ raisonSocialeOuNom = "Fournisseur test"; contact = "70000000"; adresse = "Ouaga"; compteBancaire = "BF0001"; role = "CREANCIER" }
Check "Creation d'un tiers CREANCIER" (IsOk $rTc) (Short $rTc)
$tCred = $rTc.Data.id

$rTd = Api -Method POST -Path "/api/tiers" -Token $sfc -Body @{ raisonSocialeOuNom = "Client test"; contact = "70000001"; adresse = "Ouaga"; compteBancaire = "BF0002"; role = "DEBITEUR" }
Check "Creation d'un tiers DEBITEUR" (IsOk $rTd) (Short $rTd)
$tDeb = $rTd.Data.id

$rTl = Api -Method POST -Path "/api/tiers" -Token $sfc -Body @{ raisonSocialeOuNom = "Partenaire test"; role = "LES_DEUX" }
Check "Creation d'un tiers LES_DEUX (RG16)" (IsOk $rTl) (Short $rTl)

if ($null -eq $tCred -or $null -eq $tDeb) { Abort "Impossible de continuer sans tiers." }

$rTf = Api -Method GET -Path "/api/tiers?role=CREANCIER" -Token $sfc
Check "Filtre ?role=CREANCIER renvoie bien le creancier cree" ((IsOk $rTf) -and (@($rTf.Data | Where-Object { $_.id -eq $tCred }).Count -eq 1)) (Short $rTf)

$rTb = Api -Method POST -Path "/api/tiers" -Token $sfc -Body @{ raisonSocialeOuNom = ""; role = "CREANCIER" }
Check "Tiers sans nom refuse (400)" ($rTb.Status -eq 400) (Short $rTb)

# ---------------------------------------------------------------------
Section "5. Engagement, liquidation, mandat, signature, annulation"
# ---------------------------------------------------------------------
$rE1 = Api -Method POST -Path "/api/engagements" -Token $sfc -Body @{ ligneBudgetaireId = $lA; tiersId = $tCred; montant = 200000; montantEngage = 200000 }
Check "Engagement de 200 000 sur la ligne A (HTTP 2xx)" (IsOk $rE1) (Short $rE1)
$e1 = $rE1.Data.id
if ($null -eq $e1) { Abort "Impossible de continuer sans engagement (voir le detail du FAIL ci-dessus)." }
Check "Engagement : statut ENGAGE" ($rE1.Data.statut -eq "ENGAGE") (Short $rE1)

$rLA1 = Api -Method GET -Path ("/api/lignes-budgetaires/" + $lA) -Token $sfc
Check "Ligne A apres engagement : consomme = 200 000" ((D $rLA1.Data.montantConsomme) -eq 200000) (Short $rLA1)
Check "Ligne A apres engagement : disponible = 800 000" ((D $rLA1.Data.montantDisponible) -eq 800000) (Short $rLA1)

$rEx1 = Api -Method POST -Path "/api/engagements" -Token $sfc -Body @{ ligneBudgetaireId = $lA; tiersId = $tCred; montant = 999999999; montantEngage = 999999999 }
Check "RG6 : credit insuffisant refuse (400)" ($rEx1.Status -eq 400) (Short $rEx1)
Check "RG6 : le message parle du credit" (Has $rEx1 "insuffisant") (Short $rEx1)

$rExR = Api -Method POST -Path "/api/engagements" -Token $sfc -Body @{ ligneBudgetaireId = $lR; tiersId = $tCred; montant = 100 }
Check "Engagement sur une ligne de RECETTE refuse (400)" ($rExR.Status -eq 400) (Short $rExR)

$rLqSup = Api -Method POST -Path "/api/liquidations" -Token $sfc -Body @{ engagementId = $e1; montantLiquide = 999999999 }
Check "Liquidation superieure a l'engagement refusee (400)" ($rLqSup.Status -eq 400) (Short $rLqSup)

$rEx2 = Api -Method POST -Path "/api/engagements" -Token $sfc -Body @{ ligneBudgetaireId = $lA; tiersId = $tCred; montant = -5; montantEngage = -5 }
Check "Engagement a montant negatif refuse (400)" ($rEx2.Status -eq 400) (Short $rEx2)

$rEx3 = Api -Method POST -Path "/api/engagements" -Token $sfc -Body @{ tiersId = $tCred; montant = 100; montantEngage = 100 }
Check "Engagement sans ligne budgetaire refuse (400)" ($rEx3.Status -eq 400) (Short $rEx3)

$rLq = Api -Method POST -Path "/api/liquidations" -Token $sfc -Body @{ engagementId = $e1; montantLiquide = 190000 }
Check "Liquidation de 190 000 (HTTP 2xx)" (IsOk $rLq) (Short $rLq)
$lq1 = $rLq.Data.id
if ($null -eq $lq1) { Abort "Impossible de continuer sans liquidation." }
Check "Liquidation : le reliquat degage est de 10 000 (200 000 engages - 190 000 liquides)" ((D $rLq.Data.montantDegage) -eq 10000) (Short $rLq)
$rLA2 = Api -Method GET -Path ("/api/lignes-budgetaires/" + $lA) -Token $sfc
Check "Degagement : consomme ligne A = 190 000 (le reliquat est restitue)" ((D $rLA2.Data.montantConsomme) -eq 190000) (Short $rLA2)
Check "Degagement : disponible ligne A = 810 000" ((D $rLA2.Data.montantDisponible) -eq 810000) (Short $rLA2)

$rLq2 = Api -Method POST -Path "/api/liquidations" -Token $sfc -Body @{ engagementId = $e1; montantLiquide = 190000 }
Check "Double liquidation du meme engagement refusee (400)" ($rLq2.Status -eq 400) (Short $rLq2)

$rLqBad = Api -Method POST -Path "/api/liquidations" -Token $sfc -Body @{ engagementId = $e1 }
Check "Liquidation sans montant refusee (400)" ($rLqBad.Status -eq 400) (Short $rLqBad)

$rM1 = Api -Method POST -Path ("/api/mandats/emettre/" + $lq1) -Token $sfc
Check "Emission du mandat (HTTP 2xx)" (IsOk $rM1) (Short $rM1)
$m1 = $rM1.Data.id
if ($null -eq $m1) { Abort "Impossible de continuer sans mandat." }
Check "Mandat : statut EMIS et montant 190 000" (($rM1.Data.statut -eq "EMIS") -and ((D $rM1.Data.montant) -eq 190000)) (Short $rM1)

$rAtt = Api -Method GET -Path "/api/mandats/en-attente" -Token $dg
Check "Le mandat figure dans la liste des mandats a signer" ((IsOk $rAtt) -and (@($rAtt.Data | Where-Object { $_.id -eq $m1 }).Count -eq 1)) (Short $rAtt)

$rSg1 = Api -Method PUT -Path ("/api/mandats/" + $m1 + "/signer") -Token $sfc
Check "Le Service Financier ne peut PAS signer (403)" ($rSg1.Status -eq 403) (Short $rSg1)

$rSg2 = Api -Method PUT -Path ("/api/mandats/" + $m1 + "/signer") -Token $csc
Check "Le Service Commercial ne peut PAS signer (403)" ($rSg2.Status -eq 403) (Short $rSg2)

$rSg3 = Api -Method PUT -Path ("/api/mandats/" + $m1 + "/signer") -Token $dg
Check "Le DG signe le mandat (HTTP 2xx)" (IsOk $rSg3) (Short $rSg3)
Check "Mandat signe : statut SIGNE" ($rSg3.Data.statut -eq "SIGNE") (Short $rSg3)
Check "Mandat signe : signataire = $LOGIN_DG" ($rSg3.Data.signataire.login -eq $LOGIN_DG)
Check "Mandat signe : aucun mot de passe dans la reponse" (-not (Has $rSg3 "motDePasse")) (Short $rSg3)

$rSg4 = Api -Method PUT -Path ("/api/mandats/" + $m1 + "/signer") -Token $dg
Check "Double signature refusee (400)" ($rSg4.Status -eq 400) (Short $rSg4)

# Second mandat (non signe) pour tester les bordereaux
$rE2 = Api -Method POST -Path "/api/engagements" -Token $sfc -Body @{ ligneBudgetaireId = $lA; tiersId = $tCred; montant = 100000; montantEngage = 100000 }
$e2 = $rE2.Data.id
$rLq3 = Api -Method POST -Path "/api/liquidations" -Token $sfc -Body @{ engagementId = $e2; montantLiquide = 100000 }
$lq2 = $rLq3.Data.id
$rM2 = Api -Method POST -Path ("/api/mandats/emettre/" + $lq2) -Token $sfc
$m2 = $rM2.Data.id
Check "Second mandat (non signe) prepare" (($null -ne $m2) -and ($rM2.Data.statut -eq "EMIS")) ((Short $rE2) + " | " + (Short $rLq3) + " | " + (Short $rM2))

if ($null -ne $m2) {
    $rB1 = Api -Method POST -Path "/api/bordereaux-mandats" -Token $sfc -Body @{ mandatIds = @($m2) }
    Check "Bordereau avec un mandat NON signe refuse (400)" ($rB1.Status -eq 400) (Short $rB1)
}
$rB2 = Api -Method POST -Path "/api/bordereaux-mandats" -Token $sfc -Body @{ mandatIds = @($m1) }
Check "Bordereau avec un mandat signe accepte (HTTP 2xx)" (IsOk $rB2) (Short $rB2)

# Annulation du mandat 1 : le credit doit etre restitue (RG10)
$rAvant = Api -Method GET -Path ("/api/lignes-budgetaires/" + $lA) -Token $sfc
$consoAvant = D $rAvant.Data.montantConsomme
$rAn = Api -Method POST -Path ("/api/mandats/" + $m1 + "/annuler") -Token $sfc -Body @{ motif = "Erreur de saisie (test)" }
Check "Annulation du mandat signe (HTTP 2xx)" (IsOk $rAn) (Short $rAn)
$rApres = Api -Method GET -Path ("/api/lignes-budgetaires/" + $lA) -Token $sfc
$consoApres = D $rApres.Data.montantConsomme
Check ("RG10 : le credit est restitue (consomme " + $consoAvant + " -> " + $consoApres + ", attendu -190000)") (($consoAvant - $consoApres) -eq 190000) (Short $rApres)

$rAn2 = Api -Method POST -Path ("/api/mandats/" + $m1 + "/annuler") -Token $sfc -Body @{ motif = "Deuxieme annulation" }
Check "Double annulation du meme mandat refusee (400)" ($rAn2.Status -eq 400) (Short $rAn2)

# ---------------------------------------------------------------------
Section "6. Cycle de vie d'un exercice (soumission, rejet, validation, cloture)"
# ---------------------------------------------------------------------
$annee2 = $annee + 1
$rEx2c = Api -Method POST -Path "/api/exercices" -Token $sfc -Body @{ annee = $annee2 }
Check "Creation d'un 2e exercice (statut EN_PREPARATION)" ((IsOk $rEx2c) -and ($rEx2c.Data.statut -eq "EN_PREPARATION")) (Short $rEx2c)
$ex2 = $rEx2c.Data.numExercice
if ($null -eq $ex2) { Abort "Impossible de continuer sans 2e exercice." }

$rExDup = Api -Method POST -Path "/api/exercices" -Token $sfc -Body @{ annee = $annee2 }
Check "Deux exercices pour la meme annee refuses (400)" ($rExDup.Status -eq 400) (Short $rExDup)

$rExBad = Api -Method POST -Path "/api/exercices" -Token $sfc -Body @{ annee = 1500 }
Check "Annee invalide refusee (400)" ($rExBad.Status -eq 400) (Short $rExBad)

$rExCsc = Api -Method POST -Path "/api/exercices" -Token $csc -Body @{ annee = ($annee + 2) }
Check "Le Commercial ne peut PAS creer d'exercice (403)" ($rExCsc.Status -eq 403) (Short $rExCsc)

$rSubVide = Api -Method PUT -Path ("/api/exercices/" + $ex2 + "/soumettre") -Token $sfc
Check "Soumettre un budget sans ligne est refuse (400)" ($rSubVide.Status -eq 400) (Short $rSubVide)

$lig2Path = "/api/lignes-budgetaires/paragraphe/" + $paraId + "/exercice/" + $ex2
$rL2 = Api -Method POST -Path $lig2Path -Token $sfc -Body @{ libelle = "Ligne exercice 2"; montantPrevisionnel = 100000 }
Check "Creation d'une ligne sur le 2e exercice" (IsOk $rL2) (Short $rL2)
$l2 = $rL2.Data.id

$rEng2 = Api -Method POST -Path "/api/engagements" -Token $sfc -Body @{ ligneBudgetaireId = $l2; tiersId = $tCred; montant = 1000 }
Check "Engagement refuse tant que l'exercice n'est pas VALIDE (400)" ($rEng2.Status -eq 400) (Short $rEng2)

$rValNon = Api -Method PUT -Path ("/api/exercices/" + $ex2 + "/valider") -Token $dg
Check "Valider un exercice non soumis est refuse (400)" ($rValNon.Status -eq 400) (Short $rValNon)

$rSub = Api -Method PUT -Path ("/api/exercices/" + $ex2 + "/soumettre") -Token $sfc
Check "Soumission (statut SOUMIS)" ((IsOk $rSub) -and ($rSub.Data.statut -eq "SOUMIS")) (Short $rSub)

$rL2b = Api -Method POST -Path $lig2Path -Token $sfc -Body @{ libelle = "Ligne apres soumission"; montantPrevisionnel = 10 }
Check "Ajout de ligne refuse pendant que l'exercice est SOUMIS (400)" ($rL2b.Status -eq 400) (Short $rL2b)

$rVal1 = Api -Method PUT -Path ("/api/exercices/" + $ex2 + "/valider") -Token $sfc
Check "Le Service Financier ne peut PAS valider (403)" ($rVal1.Status -eq 403) (Short $rVal1)

$rRej1 = Api -Method PUT -Path ("/api/exercices/" + $ex2 + "/rejeter") -Token $sfc -Body @{ motif = "test" }
Check "Le Service Financier ne peut PAS rejeter (403)" ($rRej1.Status -eq 403) (Short $rRej1)

$rRejSans = Api -Method PUT -Path ("/api/exercices/" + $ex2 + "/rejeter") -Token $dg -Body @{ motif = "" }
Check "Rejet sans motif refuse (400)" ($rRejSans.Status -eq 400) (Short $rRejSans)

$rRej2 = Api -Method PUT -Path ("/api/exercices/" + $ex2 + "/rejeter") -Token $dg -Body @{ motif = "Credits de formation sous-estimes" }
Check "Le DG rejette avec motif (statut REJETE)" ((IsOk $rRej2) -and ($rRej2.Data.statut -eq "REJETE")) (Short $rRej2)
Check "Le motif de rejet est conserve" ($rRej2.Data.motifRejet -eq "Credits de formation sous-estimes") (Short $rRej2)

$rL2c = Api -Method POST -Path $lig2Path -Token $sfc -Body @{ libelle = "Ligne de correction"; montantPrevisionnel = 50000 }
Check "Apres un rejet, on peut corriger (ajout de ligne accepte)" (IsOk $rL2c) (Short $rL2c)

$rSub2 = Api -Method PUT -Path ("/api/exercices/" + $ex2 + "/soumettre") -Token $sfc
Check "Re-soumission apres rejet" ((IsOk $rSub2) -and ($rSub2.Data.statut -eq "SOUMIS")) (Short $rSub2)

$rVal2 = Api -Method PUT -Path ("/api/exercices/" + $ex2 + "/valider") -Token $dg
Check "Le DG valide (statut VALIDE)" ((IsOk $rVal2) -and ($rVal2.Data.statut -eq "VALIDE")) (Short $rVal2)
Check "Validateur correct, sans mot de passe expose" (($rVal2.Data.validateur.login -eq $LOGIN_DG) -and (-not (Has $rVal2 "motDePasse"))) (Short $rVal2)

$rClo1 = Api -Method PUT -Path ("/api/exercices/" + $ex2 + "/cloturer") -Token $sfc
Check "Le Service Financier ne peut PAS cloturer (403)" ($rClo1.Status -eq 403) (Short $rClo1)

$rClo2 = Api -Method PUT -Path ("/api/exercices/" + $ex2 + "/cloturer") -Token $dg
Check "Le DG cloture l'exercice (statut CLOTURE)" ((IsOk $rClo2) -and ($rClo2.Data.statut -eq "CLOTURE")) (Short $rClo2)

$rClo3 = Api -Method PUT -Path ("/api/exercices/" + $ex2 + "/cloturer") -Token $dg
Check "Double cloture refusee (400)" ($rClo3.Status -eq 400) (Short $rClo3)

$rExs = Api -Method GET -Path "/api/exercices" -Token $sfc
$exTrouve = $null
if (IsOk $rExs) { $exTrouve = @($rExs.Data | Where-Object { [string]$_.numExercice -eq [string]$exId })[0] }
Check "L'exercice principal est bien VALIDE dans la liste" (($null -ne $exTrouve) -and ($exTrouve.statut -eq "VALIDE")) ("statut lu = [" + $exTrouve.statut + "] pour exId = " + $exId)

# ---------------------------------------------------------------------
Section "7. Budget modificatif (reaffectation entre lignes)"
# ---------------------------------------------------------------------
$bm1Body = @{
    exerciceId = $exId
    motif      = "Reaffectation materiel vers formation (test)"
    impacts    = @(
        @{ ligneBudgetaireId = $lA; montant = 100000; sens = "DIMINUTION" },
        @{ ligneBudgetaireId = $lB; montant = 100000; sens = "AUGMENTATION" }
    )
}
$rBM1 = Api -Method POST -Path "/api/budgets-modificatifs" -Token $sfc -Body $bm1Body
Check "Creation du budget modificatif (HTTP 2xx)" (IsOk $rBM1) (Short $rBM1)
$bm1 = $rBM1.Data.id
if ($null -eq $bm1) { Abort "Impossible de continuer sans budget modificatif." }
Check "Budget modificatif : statut SOUMIS et 2 impacts" (($rBM1.Data.statut -eq "SOUMIS") -and (@($rBM1.Data.impacts).Count -eq 2)) (Short $rBM1)

$rBMv0 = Api -Method PUT -Path ("/api/budgets-modificatifs/" + $bm1 + "/valider") -Token $sfc
Check "Le Service Financier ne peut PAS valider un budget modificatif (403)" ($rBMv0.Status -eq 403) (Short $rBMv0)

$rBMv1 = Api -Method PUT -Path ("/api/budgets-modificatifs/" + $bm1 + "/valider") -Token $dg
Check "Le DG valide (statut VALIDE)" ((IsOk $rBMv1) -and ($rBMv1.Data.statut -eq "VALIDE")) (Short $rBMv1)

$rA2 = Api -Method GET -Path ("/api/lignes-budgetaires/" + $lA) -Token $sfc
$rB2b = Api -Method GET -Path ("/api/lignes-budgetaires/" + $lB) -Token $sfc
Check "Ligne A : previsionnel 1 000 000 -> 900 000" ((D $rA2.Data.montantPrevisionnel) -eq 900000) (Short $rA2)
Check "Ligne B : previsionnel 500 000 -> 600 000" ((D $rB2b.Data.montantPrevisionnel) -eq 600000) (Short $rB2b)

# Atomicite : un 2e impact invalide doit annuler aussi le 1er (@Transactional)
$bm2Body = @{
    exerciceId = $exId
    motif      = "Test atomicite"
    impacts    = @(
        @{ ligneBudgetaireId = $lA; montant = 50000; sens = "AUGMENTATION" },
        @{ ligneBudgetaireId = $lB; montant = 99999999; sens = "DIMINUTION" }
    )
}
$rBM2 = Api -Method POST -Path "/api/budgets-modificatifs" -Token $sfc -Body $bm2Body
$bm2 = $rBM2.Data.id
if ($null -ne $bm2) {
    $rBMv2 = Api -Method PUT -Path ("/api/budgets-modificatifs/" + $bm2 + "/valider") -Token $dg
    Check "Validation d'un ajustement qui rendrait une ligne negative refusee (400)" ($rBMv2.Status -eq 400) (Short $rBMv2)
    $rA3 = Api -Method GET -Path ("/api/lignes-budgetaires/" + $lA) -Token $sfc
    Check "Atomicite : la ligne A est restee a 900 000 (rollback du 1er impact)" ((D $rA3.Data.montantPrevisionnel) -eq 900000) (Short $rA3)
}
else {
    Check "Creation du budget modificatif de test d'atomicite" $false (Short $rBM2)
}

$rBM3 = Api -Method POST -Path "/api/budgets-modificatifs" -Token $sfc -Body @{ exerciceId = $exId; motif = "A rejeter"; impacts = @( @{ ligneBudgetaireId = $lB; montant = 1000; sens = "AUGMENTATION" } ) }
$bm3 = $rBM3.Data.id
if ($null -ne $bm3) {
    $rBMr = Api -Method PUT -Path ("/api/budgets-modificatifs/" + $bm3 + "/rejeter") -Token $dg -Body @{ motif = "Non justifie" }
    Check "Le DG rejette un budget modificatif (statut REJETE)" ((IsOk $rBMr) -and ($rBMr.Data.statut -eq "REJETE")) (Short $rBMr)
}

# ---------------------------------------------------------------------
Section "8. Titres de recette (Commercial edite, Financier enregistre)"
# ---------------------------------------------------------------------
$rT1 = Api -Method POST -Path "/api/titres-recette" -Token $csc -Body @{ ligneBudgetaireId = $lR; tiersId = $tDeb; montantInitial = 4200000 }
Check "Le Commercial edite un titre de 4 200 000 (HTTP 2xx)" (IsOk $rT1) (Short $rT1)
$t1 = $rT1.Data.id
if ($null -eq $t1) { Abort "Impossible de continuer sans titre de recette." }
Check "Titre : statut EDITE" ($rT1.Data.statut -eq "EDITE") (Short $rT1)
Check "Titre : numero au format TR-AAAA-NNNN" (([string]$rT1.Data.numTitre) -match '^TR-\d{4}-\d{4}$') (Short $rT1)
Check "Titre : aucun mot de passe dans la reponse (champ editeur)" (-not (Has $rT1 "motDePasse")) (Short $rT1)

$rT1b = Api -Method POST -Path "/api/titres-recette" -Token $sfc -Body @{ ligneBudgetaireId = $lR; tiersId = $tDeb; montantInitial = 1000 }
Check "Le Service Financier ne peut PAS editer un titre (403)" ($rT1b.Status -eq 403) (Short $rT1b)

$rT1c = Api -Method POST -Path "/api/titres-recette" -Token $dg -Body @{ ligneBudgetaireId = $lR; tiersId = $tDeb; montantInitial = 1000 }
Check "Le DG ne peut PAS editer un titre (403)" ($rT1c.Status -eq 403) (Short $rT1c)

$rT1s = Api -Method POST -Path "/api/titres-recette" -Token $csc -Body @{ ligneBudgetaireId = $lA; tiersId = $tDeb; montantInitial = 1000 }
Check "Titre de recette sur une ligne de DEPENSE refuse (400)" ($rT1s.Status -eq 400) (Short $rT1s)

$rT1d = Api -Method POST -Path "/api/titres-recette" -Token $csc -Body @{ ligneBudgetaireId = $lR; tiersId = $tDeb; montantInitial = -1 }
Check "Titre a montant negatif refuse (400)" ($rT1d.Status -eq 400) (Short $rT1d)

$rEn0 = Api -Method PUT -Path ("/api/titres-recette/" + $t1 + "/enregistrer") -Token $csc
Check "Le Commercial ne peut PAS enregistrer (403)" ($rEn0.Status -eq 403) (Short $rEn0)

$rEn1 = Api -Method PUT -Path ("/api/titres-recette/" + $t1 + "/enregistrer") -Token $sfc
Check "Le Service Financier enregistre (statut ENREGISTRE)" ((IsOk $rEn1) -and ($rEn1.Data.statut -eq "ENREGISTRE")) (Short $rEn1)

$rEn2 = Api -Method PUT -Path ("/api/titres-recette/" + $t1 + "/enregistrer") -Token $sfc
Check "Double enregistrement refuse (400)" ($rEn2.Status -eq 400) (Short $rEn2)

$rTg = Api -Method GET -Path ("/api/titres-recette/" + $t1) -Token $sfc
Check "GET /api/titres-recette/{id} existe (voir correctif n2 du guide)" ((IsOk $rTg) -and ($rTg.Data.statut -eq "ENREGISTRE")) (Short $rTg)

# ---------------------------------------------------------------------
Section "9. Recouvrement et encaissements (RG12)"
# ---------------------------------------------------------------------
$rEc0 = Api -Method POST -Path "/api/encaissements" -Token $csc -Body @{ titreId = $t1; montant = 1000; modePaiement = "VIREMENT"; libelle = "x" }
Check "Le Commercial ne peut PAS encaisser (403)" ($rEc0.Status -eq 403) (Short $rEc0)

$rEc1 = Api -Method POST -Path "/api/encaissements" -Token $sfc -Body @{ titreId = $t1; montant = 2000000; modePaiement = "VIREMENT"; libelle = "Acompte" }
Check "Encaissement partiel de 2 000 000 (HTTP 2xx)" (IsOk $rEc1) (Short $rEc1)

$rTp = Api -Method GET -Path ("/api/titres-recette/" + $t1) -Token $sfc
Check "Titre : statut PARTIELLEMENT_RECOUVRE" ($rTp.Data.statut -eq "PARTIELLEMENT_RECOUVRE") (Short $rTp)
Check "Titre : solde restant = 2 200 000" ((D $rTp.Data.soldeRestant) -eq 2200000) (Short $rTp)

$rEc2 = Api -Method POST -Path "/api/encaissements" -Token $sfc -Body @{ titreId = $t1; montant = 3000000; modePaiement = "CHEQUE"; libelle = "Trop" }
Check "RG12 : encaissement superieur au solde refuse (400)" ($rEc2.Status -eq 400) (Short $rEc2)

$rEc3 = Api -Method POST -Path "/api/encaissements" -Token $sfc -Body @{ titreId = $t1; montant = 1000 }
Check "Encaissement sans mode de paiement refuse (400)" ($rEc3.Status -eq 400) (Short $rEc3)

$rEc4 = Api -Method POST -Path "/api/encaissements" -Token $sfc -Body @{ titreId = $t1; montant = 2200000; modePaiement = "CHEQUE"; libelle = "Solde" }
Check "Encaissement du solde (HTTP 2xx)" (IsOk $rEc4) (Short $rEc4)

$rTs2 = Api -Method GET -Path ("/api/titres-recette/" + $t1) -Token $sfc
Check "Titre : statut SOLDE, solde restant 0" (($rTs2.Data.statut -eq "SOLDE") -and ((D $rTs2.Data.soldeRestant) -eq 0)) (Short $rTs2)

$rEc5 = Api -Method POST -Path "/api/encaissements" -Token $sfc -Body @{ titreId = $t1; montant = 1; modePaiement = "ESPECES"; libelle = "Apres solde" }
Check "RG12 : aucun encaissement possible sur un titre solde (400)" ($rEc5.Status -eq 400) (Short $rEc5)

# ---------------------------------------------------------------------
Section "10. Reduction et annulation de titre (RG13)"
# ---------------------------------------------------------------------
$rT2 = Api -Method POST -Path "/api/titres-recette" -Token $csc -Body @{ ligneBudgetaireId = $lR; tiersId = $tDeb; montantInitial = 4200000 }
$t2 = $rT2.Data.id
$null = Api -Method PUT -Path ("/api/titres-recette/" + $t2 + "/enregistrer") -Token $sfc

$rRd0 = Api -Method POST -Path ("/api/titres-recette/" + $t2 + "/reduire") -Token $csc -Body @{ montantReduction = 100; motif = "x" }
Check "Le Commercial ne peut PAS reduire un titre (403)" ($rRd0.Status -eq 403) (Short $rRd0)

$rRd1 = Api -Method POST -Path ("/api/titres-recette/" + $t2 + "/reduire") -Token $sfc -Body @{ montantReduction = 500000; motif = "Avoir commercial (test)" }
Check "Reduction de 500 000 (HTTP 2xx)" (IsOk $rRd1) (Short $rRd1)
$rTr = Api -Method GET -Path ("/api/titres-recette/" + $t2) -Token $sfc
Check "Titre reduit : montant initial 3 700 000, statut REDUIT" (((D $rTr.Data.montantInitial) -eq 3700000) -and ($rTr.Data.statut -eq "REDUIT")) (Short $rTr)

$rRd2 = Api -Method POST -Path ("/api/titres-recette/" + $t2 + "/reduire") -Token $sfc -Body @{ montantReduction = 99999999; motif = "Trop" }
Check "RG13 : reduction superieure au solde refusee (400)" ($rRd2.Status -eq 400) (Short $rRd2)

$rT3 = Api -Method POST -Path "/api/titres-recette" -Token $csc -Body @{ ligneBudgetaireId = $lR; tiersId = $tDeb; montantInitial = 800000 }
$t3 = $rT3.Data.id
$rAnn1 = Api -Method POST -Path ("/api/titres-recette/" + $t3 + "/annuler") -Token $sfc -Body @{ motif = "Erreur client (test)" }
Check "Annulation d'un titre intact (HTTP 2xx)" (IsOk $rAnn1) (Short $rAnn1)
$rTa = Api -Method GET -Path ("/api/titres-recette/" + $t3) -Token $sfc
Check "Titre annule : statut ANNULE" ($rTa.Data.statut -eq "ANNULE") (Short $rTa)

$rAnn2 = Api -Method POST -Path ("/api/titres-recette/" + $t3 + "/annuler") -Token $sfc -Body @{ motif = "Deuxieme fois" }
Check "Double annulation refusee (400, pas de 500) - voir correctif n3 du guide" ($rAnn2.Status -eq 400) (Short $rAnn2)

$rEcAn = Api -Method POST -Path "/api/encaissements" -Token $sfc -Body @{ titreId = $t3; montant = 100; modePaiement = "ESPECES"; libelle = "x" }
Check "Aucun encaissement possible sur un titre annule (400)" ($rEcAn.Status -eq 400) (Short $rEcAn)

$rT4 = Api -Method POST -Path "/api/titres-recette" -Token $csc -Body @{ ligneBudgetaireId = $lR; tiersId = $tDeb; montantInitial = 1500000 }
$t4 = $rT4.Data.id
$null = Api -Method PUT -Path ("/api/titres-recette/" + $t4 + "/enregistrer") -Token $sfc
$null = Api -Method POST -Path "/api/encaissements" -Token $sfc -Body @{ titreId = $t4; montant = 500000; modePaiement = "VIREMENT"; libelle = "Acompte" }
$rAnn3 = Api -Method POST -Path ("/api/titres-recette/" + $t4 + "/annuler") -Token $sfc -Body @{ motif = "Test" }
Check "Annuler un titre deja partiellement recouvre est refuse (400) : il faut une reduction" ($rAnn3.Status -eq 400) (Short $rAnn3)

# ---------------------------------------------------------------------
Section "11. Bordereaux de titres de recette"
# ---------------------------------------------------------------------
$rBt1 = Api -Method POST -Path "/api/bordereaux-titres-recette" -Token $sfc -Body @{ titreIds = @($t1, $t2) }
Check "Bordereau de titres enregistres (HTTP 2xx)" (IsOk $rBt1) (Short $rBt1)

$rT5 = Api -Method POST -Path "/api/titres-recette" -Token $csc -Body @{ ligneBudgetaireId = $lR; tiersId = $tDeb; montantInitial = 300000 }
$t5 = $rT5.Data.id
if ($null -ne $t5) {
    $rBt2 = Api -Method POST -Path "/api/bordereaux-titres-recette" -Token $sfc -Body @{ titreIds = @($t5) }
    Check "Bordereau avec un titre non enregistre refuse (400)" ($rBt2.Status -eq 400) (Short $rBt2)
}

# ---------------------------------------------------------------------
Section "12. Documents de reporting"
# ---------------------------------------------------------------------
$rRep = Api -Method GET -Path ("/api/documents/etat-execution-depenses/" + $exId) -Token $sfc
Check "Etat d'execution des depenses (HTTP 200, 3 lignes)" ((IsOk $rRep) -and (@($rRep.Data).Count -eq 3)) (Short $rRep)
$repA = @($rRep.Data | Where-Object { $_.libelleLigne -eq "Ligne A depenses" })[0]
if ($null -ne $repA) {
    Check "Etat d'execution : disponible = previsionnel - consomme (ligne A)" ((D $repA.montantDisponible) -eq ((D $repA.montantPrevisionnel) - (D $repA.montantConsomme))) (Short $rRep)
    Check "Etat d'execution : un taux d'execution est calcule" ($null -ne $repA.tauxExecution) (Short $rRep)
}
else {
    Check "Etat d'execution : la ligne A est presente" $false (Short $rRep)
}

# ---------------------------------------------------------------------
Section "12b. Droits d'acces de la chaine de depense"
# ---------------------------------------------------------------------
$rDa1 = Api -Method POST -Path "/api/engagements" -Token $csc -Body @{ ligneBudgetaireId = $lA; tiersId = $tCred; montant = 10 }
Check "Le Commercial ne peut PAS engager une depense (403)" ($rDa1.Status -eq 403) (Short $rDa1)
$rDa2 = Api -Method POST -Path "/api/tiers" -Token $csc -Body @{ raisonSocialeOuNom = "X"; role = "CREANCIER" }
Check "Le Commercial ne peut PAS creer un tiers (403)" ($rDa2.Status -eq 403) (Short $rDa2)
$rDa3 = Api -Method POST -Path ("/api/titres/" + $tId + "/chapitres") -Token $dg -Body @{ code = "CX"; libelle = "X" }
Check "Le DG ne peut PAS modifier la nomenclature (403)" ($rDa3.Status -eq 403) (Short $rDa3)

# ---------------------------------------------------------------------
Section "13. CORS (Angular sur le port 4200) et Swagger"
# ---------------------------------------------------------------------
try {
    $pre = Invoke-WebRequest -Uri ($BASE + "/api/auth/login") -Method OPTIONS -UseBasicParsing -Headers @{
        "Origin" = "http://localhost:4200"
        "Access-Control-Request-Method" = "POST"
        "Access-Control-Request-Headers" = "content-type,authorization"
    }
    $allow = (@($pre.Headers["Access-Control-Allow-Origin"]) -join "")
    Check "CORS : http://localhost:4200 est autorise" ($allow -eq "http://localhost:4200") ("Access-Control-Allow-Origin = [" + $allow + "]")
}
catch {
    Check "CORS : requete preflight OPTIONS" $false $_.Exception.Message
}

$rSw = Api -Method GET -Path "/swagger-ui/index.html"
Check "Swagger UI accessible (HTTP 200) - voir correctif n1 du guide" ($rSw.Status -eq 200) (Short $rSw)
$rDoc = Api -Method GET -Path "/v3/api-docs"
Check "Documentation OpenAPI /v3/api-docs accessible (HTTP 200)" ($rDoc.Status -eq 200) (Short $rDoc)

Write-Host ""
Write-Host ("Donnees de test creees : exercice " + $annee + " (id " + $exId + "), utilisateur " + $testLogin) -ForegroundColor DarkGray
Summary