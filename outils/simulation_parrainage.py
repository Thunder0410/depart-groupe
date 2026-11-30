#!/usr/bin/env python3
"""Simulation du parrainage récompensé par l'offre Plus (SportsGroup).

Modèle « agent par agent », mois par mois, sur 24 mois, répété 400 fois
avec des hypothèses tirées au hasard dans des fourchettes (Monte-Carlo).
Chaque tirage est rejoué à l'identique pour chaque variante, pour comparer
à conditions égales.

Variantes :
  V0  actuel     : +3 de confiance seulement
  V1  proposé    : parrain +1 mois de Plus quand le filleul a fait 3 sorties
                   sans signalement, filleul +1 semaine en plus de l'essai, sans plafond
  V2  plafonné   : comme V1, mais au plus 6 mois offerts par parrain et par an
  V3  conversion : parrain +1 mois seulement si le filleul s'abonne à Plus
                   (filleul +1 semaine aussi)

Hypothèses (fourchettes tirées au hasard à chaque essai), d'après des repères publics :
  - passage gratuit -> payant des applis freemium : 2 à 5 % des inscrits
    (Kumar, « Making freemium work », HBR 2014)
  - essai sans carte bancaire : 10 à 25 % d'abonnés à la fin de l'essai
  - les clients parrainés restent plus longtemps (environ 18 % de départs en moins)
    (Schmitt, Skiera & Van den Bulte, Journal of Marketing 2011)
  - une récompense augmente l'envie de parrainer (Ryu & Feick, Journal of
    Marketing 2007) ; Dropbox : +60 % d'inscriptions avec un parrainage
    récompensé des deux côtés. On retient ici +30 à +100 % d'invitations pour
    une récompense sûre au parrain, +5 à +25 % pour une récompense incertaine
    (liée à l'abonnement du filleul).
  - une semaine de plus pour le filleul, qui a déjà 1 mois d'essai : effet faible
    (0 à +10 % d'invitations acceptées).
Les chiffres absolus dépendent de la taille de départ ; c'est l'écart entre
variantes qui compte.
"""
import numpy as np

PRIX = 3.99
MOIS = 24
ESSAIS = 400

VARIANTES = {
    "V0 actuel (confiance seule)": dict(kind="none"),
    "V1 proposé, sans plafond": dict(kind="valid", cap=None),
    "V2 proposé, plafond 6 mois/an": dict(kind="valid", cap=6),
    "V3 mois offert si le filleul s'abonne": dict(kind="conv", cap=6),
}


def tirer_hypotheses(rng):
    return dict(
        depart=2000, organiques=400,              # inscrits au départ, nouveaux par mois sans parrainage
        lam=rng.uniform(0.02, 0.08),              # invitations envoyées par membre et par mois (moyenne)
        acc=rng.uniform(0.15, 0.35),              # part des invitations qui donnent une inscription
        q_essai=rng.uniform(0.25, 0.45),          # part des nouveaux qui lancent l'essai d'1 mois
        p_essai=rng.uniform(0.10, 0.25),          # part des essais qui s'abonnent
        h_libre=rng.uniform(0.002, 0.005),        # passage spontané gratuit -> Plus, par mois
        c_libre=rng.uniform(0.05, 0.10),          # départ du site (gratuits), par mois
        c_plus=rng.uniform(0.04, 0.08),           # résiliation Plus, par mois
        fid_parraine=rng.uniform(0.75, 0.90),     # multiplicateur de départs pour un parrainé
        valid=rng.uniform(0.40, 0.70),            # filleuls qui font 3 sorties sans signalement
        m_inv_sur=rng.uniform(1.30, 2.00),        # hausse des invitations, récompense sûre
        m_inv_cond=rng.uniform(1.05, 1.25),       # hausse des invitations, récompense incertaine
        m_acc=rng.uniform(1.00, 1.10),            # hausse des acceptations (semaine en plus)
        m_essai2=rng.uniform(0.4, 0.8),           # un 2e essai convertit moins que le 1er
    )


def simuler(H, var, seed):
    rng = np.random.default_rng(seed)
    N = 200_000
    actif = np.zeros(N, bool); paye = np.zeros(N, bool); essai = np.zeros(N, np.int8)
    deja_essai = np.zeros(N, bool); parraine = np.zeros(N, bool)
    parrain = np.full(N, -1); a_valider = np.zeros(N, bool); credit = np.zeros(N, np.int16)
    offerts_an = np.zeros(N, np.int16); credit_compte = np.zeros(N, bool)
    propension = rng.lognormal(-1.125, 1.5, N)   # moyenne 1 : quelques gros parrains, beaucoup de petits
    n = 0
    kind, cap = var["kind"], var.get("cap")
    m_inv = {"none": 1.0, "valid": H["m_inv_sur"], "conv": H["m_inv_cond"]}[kind]
    m_acc = 1.0 if kind == "none" else H["m_acc"]
    recette = 0.0; offerts = 0; perdus = 0.0; filleuls = 0

    def inscrire(k, sponsors=None):
        nonlocal n
        idx = np.arange(n, n + k); n += k
        actif[idx] = True
        lance = rng.random(k) < H["q_essai"]
        essai[idx[lance]] = 1; deja_essai[idx[lance]] = True
        if sponsors is not None:
            parraine[idx] = True; parrain[idx] = sponsors; a_valider[idx] = True
        return idx

    def offrir(sponsors):
        nonlocal offerts
        for s in sponsors:
            if not actif[s]:
                continue
            if cap is not None and offerts_an[s] >= cap:
                continue
            credit[s] += 1; offerts_an[s] += 1; offerts += 1

    inscrire(H["depart"])
    for t in range(MOIS):
        if t % 12 == 0:
            offerts_an[:n] = 0
        A = np.flatnonzero(actif[:n])
        # 1. invitations
        inv = rng.poisson(H["lam"] * m_inv * propension[A])
        ok = rng.binomial(inv, min(1.0, H["acc"] * m_acc))
        sponsors = np.repeat(A, ok)
        nouveaux = inscrire(len(sponsors), sponsors) if len(sponsors) else np.array([], int)
        filleuls += len(sponsors)
        inscrire(H["organiques"])
        # 2. validation des filleuls du mois précédent (3 sorties sans signalement)
        cand = np.flatnonzero(a_valider[:n]); cand = cand[~np.isin(cand, nouveaux)]
        a_valider[cand] = False
        valides = cand[(rng.random(len(cand)) < H["valid"]) & actif[cand]]
        if kind == "valid":
            offrir(parrain[valides])
        # 3. facturation et crédits (mois offerts)
        A = np.flatnonzero(actif[:n])
        payants = A[paye[A]]
        sur_credit = payants[credit[payants] > 0]
        perdus += len(sur_credit) * PRIX
        credit[sur_credit] -= 1
        recette += (len(payants) - len(sur_credit)) * PRIX
        # gratuits avec crédit : ils profitent de Plus (comme un essai)
        libres_credit = A[(~paye[A]) & (credit[A] > 0) & (essai[A] == 0)]
        credit[libres_credit] -= 1; credit_compte[libres_credit] = True
        fin_credit = libres_credit[credit[libres_credit] == 0]
        # 4. fin des essais et passages à Plus
        en_essai = A[essai[A] == 1]
        essai[en_essai] = 0
        p = np.full(len(en_essai), H["p_essai"])
        p[parraine[en_essai]] *= m_acc  # semaine en plus : léger effet
        conv = en_essai[rng.random(len(en_essai)) < p]
        p2 = H["p_essai"] * np.where(deja_essai[fin_credit], H["m_essai2"], 1.0)
        conv2 = fin_credit[rng.random(len(fin_credit)) < p2]
        deja_essai[fin_credit] = True
        libres = A[(~paye[A]) & (essai[A] == 0) & (credit[A] == 0)]
        conv3 = libres[rng.random(len(libres)) < H["h_libre"]]
        nouv_payants = np.concatenate([conv, conv2, conv3])
        paye[nouv_payants] = True
        if kind == "conv":
            sp = parrain[nouv_payants]; sp = sp[sp >= 0]
            offrir(sp)
            parrain[nouv_payants] = -1  # une seule récompense par filleul
        # 5. départs
        A = np.flatnonzero(actif[:n])
        fid = np.where(parraine[A], H["fid_parraine"], 1.0)
        pc = np.where(paye[A], H["c_plus"] * np.where(credit[A] > 0, 0.5, 1.0), 0.0) * fid
        resil = A[rng.random(len(A)) < pc]
        paye[resil] = False
        part = A[(~paye[A]) & (rng.random(len(A)) < H["c_libre"] * fid)]
        actif[part] = False; credit[part] = 0
    A = np.flatnonzero(actif[:n])
    return dict(abonnes=int(paye[A].sum()), membres=len(A), recette=recette,
                offerts=offerts, perdus=perdus, filleuls=filleuls)


def main(pessimiste=False):
    rng = np.random.default_rng(2026)
    noms = list(VARIANTES)
    res = {k: [] for k in noms}
    for e in range(ESSAIS):
        H = tirer_hypotheses(rng)
        if pessimiste:  # la récompense ne fait envoyer aucune invitation en plus
            H["m_inv_sur"] = H["m_inv_cond"] = H["m_acc"] = 1.0
        seed = int(rng.integers(1 << 31))
        for k in noms:
            res[k].append(simuler(H, VARIANTES[k], seed))
    base = res[noms[0]]
    if pessimiste:
        print("=== Scénario pessimiste : la récompense ne crée aucune invitation en plus ===")
    print(f"{ESSAIS} essais, {MOIS} mois. Médiane [fourchette 10 %–90 %]\n")
    for k in noms:
        r = res[k]
        ab = np.array([x["abonnes"] for x in r]); rec = np.array([x["recette"] for x in r])
        d_ab = np.array([x["abonnes"] / b["abonnes"] - 1 for x, b in zip(r, base)]) * 100
        d_rec = np.array([x["recette"] / b["recette"] - 1 for x, b in zip(r, base)]) * 100
        off = np.array([x["offerts"] for x in r]); per = np.array([x["perdus"] for x in r])
        fil = np.array([x["filleuls"] for x in r])
        q = lambda a: f"{np.median(a):,.0f} [{np.percentile(a,10):,.0f}–{np.percentile(a,90):,.0f}]"
        qp = lambda a: f"{np.median(a):+.1f} % [{np.percentile(a,10):+.1f}–{np.percentile(a,90):+.1f}]"
        print(k)
        print("  abonnés Plus au bout de 24 mois :", q(ab), " écart vs actuel :", qp(d_ab))
        print("  recette cumulée (€)            :", q(rec), " écart vs actuel :", qp(d_rec))
        print("  filleuls inscrits              :", q(fil))
        print("  mois de Plus offerts           :", q(off), " dont manque à gagner (€) :", q(per))
        print("  essais où la variante gagne des abonnés :", f"{(d_ab > 0).mean()*100:.0f} %")
        print()


if __name__ == "__main__":
    import sys
    main(pessimiste="--pessimiste" in sys.argv)
