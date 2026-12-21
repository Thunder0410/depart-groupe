#!/usr/bin/env python3
"""Modèles des e-mails d'authentification Supabase en FR, NL, EN, DE.

`python3 supabase/emails/fabriquer.py` écrit un fichier .html par modèle et `sujets.txt` dans ce dossier.
Chaque e-mail n'affiche que la langue du membre : user_metadata.lang ({{ .Data.lang }}), que le site tient égale
à la langue choisie (sports/live.js, mailLang). Langue inconnue : les quatre langues, l'une sous l'autre.
On n'insère jamais le prénom ni un autre champ libre du membre (quelqu'un pourrait s'inscrire avec l'adresse
d'une autre personne et un « prénom » piégé) : seulement la langue, comparée à des valeurs fixes.
Aucune image ni ressource externe (pas de pixel de suivi).
"""
import os

HERE = os.path.dirname(os.path.abspath(__file__))
LANGS = ["fr", "nl", "en", "de"]
CONTACT = "contact@sportsgroup.be"

FOOT = {
    "fr": "SportsGroup met des sportifs en relation pour partir en groupe. E-mail automatique, merci de ne pas y répondre. Contact : " + CONTACT,
    "nl": "SportsGroup brengt sporters met elkaar in contact om in groep te vertrekken. Automatische e-mail, gelieve niet te antwoorden. Contact: " + CONTACT,
    "en": "SportsGroup connects people who want to head out in a group. Automatic email, please do not reply. Contact: " + CONTACT,
    "de": "SportsGroup bringt Sportler zusammen, um in der Gruppe loszuziehen. Automatische E-Mail, bitte nicht antworten. Kontakt: " + CONTACT,
}
COPY = {
    "fr": "Le bouton ne marche pas ? Copie ce lien dans ton navigateur :",
    "nl": "Werkt de knop niet? Kopieer deze link in je browser:",
    "en": "Button not working? Copy this link into your browser:",
    "de": "Die Schaltfläche funktioniert nicht? Kopiere diesen Link in deinen Browser:",
}

# nom du fichier : (nom du modèle dans Supabase, textes par langue)
T = {
 "1-confirmer-inscription": ("Confirm signup", {
  "fr": dict(subj="Confirme ton adresse e-mail", h="Confirme ton adresse e-mail",
             p=["Merci pour ton inscription sur SportsGroup. Appuie sur le bouton pour confirmer ton adresse et activer ton compte."],
             btn="Confirmer mon adresse", ign="Tu n'as pas créé de compte sur SportsGroup ? Ignore cet e-mail : rien ne sera activé."),
  "nl": dict(subj="Bevestig je e-mailadres", h="Bevestig je e-mailadres",
             p=["Bedankt voor je inschrijving bij SportsGroup. Klik op de knop om je adres te bevestigen en je account te activeren."],
             btn="Mijn adres bevestigen", ign="Heb je geen account aangemaakt bij SportsGroup? Negeer dan deze e-mail: er wordt niets geactiveerd."),
  "en": dict(subj="Confirm your email address", h="Confirm your email address",
             p=["Thanks for signing up to SportsGroup. Tap the button to confirm your address and activate your account."],
             btn="Confirm my address", ign="Didn't create a SportsGroup account? Ignore this email: nothing will be activated."),
  "de": dict(subj="Bestätige deine E-Mail-Adresse", h="Bestätige deine E-Mail-Adresse",
             p=["Danke für deine Anmeldung bei SportsGroup. Tippe auf die Schaltfläche, um deine Adresse zu bestätigen und dein Konto zu aktivieren."],
             btn="Adresse bestätigen", ign="Du hast kein Konto bei SportsGroup erstellt? Ignoriere diese E-Mail: Es wird nichts aktiviert."),
 }),
 "2-inviter": ("Invite user", {
  "fr": dict(subj="Invitation à rejoindre SportsGroup", h="Invitation à rejoindre SportsGroup",
             p=["Tu es invité·e à créer ton compte sur SportsGroup, le site qui forme des groupes pour faire du sport ensemble près de chez toi. Appuie sur le bouton pour accepter et choisir ton mot de passe.",
                "SportsGroup est réservé aux personnes de 18 ans et plus."],
             btn="Accepter l'invitation", ign="Pas intéressé·e ? Ignore cet e-mail : aucun compte ne sera activé."),
  "nl": dict(subj="Uitnodiging voor SportsGroup", h="Uitnodiging voor SportsGroup",
             p=["Je bent uitgenodigd om een account aan te maken bij SportsGroup, de site die groepen vormt om samen te sporten bij jou in de buurt. Klik op de knop om te aanvaarden en je wachtwoord te kiezen.",
                "SportsGroup is voorbehouden aan personen van 18 jaar en ouder."],
             btn="Uitnodiging aanvaarden", ign="Geen interesse? Negeer deze e-mail: er wordt geen account geactiveerd."),
  "en": dict(subj="Invitation to join SportsGroup", h="Invitation to join SportsGroup",
             p=["You're invited to create your account on SportsGroup, the site that forms groups to do sport together near you. Tap the button to accept and choose your password.",
                "SportsGroup is for people aged 18 and over."],
             btn="Accept the invitation", ign="Not interested? Ignore this email: no account will be activated."),
  "de": dict(subj="Einladung zu SportsGroup", h="Einladung zu SportsGroup",
             p=["Du bist eingeladen, dein Konto bei SportsGroup zu erstellen, der Website, die Gruppen bildet, um in deiner Nähe gemeinsam Sport zu treiben. Tippe auf die Schaltfläche, um anzunehmen und dein Passwort zu wählen.",
                "SportsGroup ist Personen ab 18 Jahren vorbehalten."],
             btn="Einladung annehmen", ign="Kein Interesse? Ignoriere diese E-Mail: Es wird kein Konto aktiviert."),
 }),
 "3-lien-de-connexion": ("Magic Link", {
  "fr": dict(subj="Ton lien de connexion", h="Connexion à SportsGroup",
             p=["Appuie sur le bouton pour te connecter à ton compte SportsGroup. Le lien ne sert qu'une fois et expire bientôt."],
             btn="Me connecter", ign="Tu n'as rien demandé ? Ignore cet e-mail : personne ne peut se connecter sans ce lien."),
  "nl": dict(subj="Je inloglink", h="Inloggen bij SportsGroup",
             p=["Klik op de knop om in te loggen op je SportsGroup-account. De link werkt maar één keer en verloopt snel."],
             btn="Inloggen", ign="Heb je niets gevraagd? Negeer deze e-mail: niemand kan inloggen zonder deze link."),
  "en": dict(subj="Your sign-in link", h="Sign in to SportsGroup",
             p=["Tap the button to sign in to your SportsGroup account. The link works only once and expires soon."],
             btn="Sign in", ign="Didn't ask for this? Ignore this email: nobody can sign in without this link."),
  "de": dict(subj="Dein Anmeldelink", h="Bei SportsGroup anmelden",
             p=["Tippe auf die Schaltfläche, um dich bei deinem SportsGroup-Konto anzumelden. Der Link gilt nur einmal und läuft bald ab."],
             btn="Anmelden", ign="Du hast nichts verlangt? Ignoriere diese E-Mail: Ohne diesen Link kann sich niemand anmelden."),
 }),
 "4-changer-adresse": ("Change Email Address", {
  "fr": dict(subj="Confirme ta nouvelle adresse e-mail", h="Changement d'adresse e-mail",
             p=["Tu as demandé à remplacer l'adresse de ton compte SportsGroup : {{ .Email }} devient {{ .NewEmail }}. Appuie sur le bouton pour confirmer."],
             btn="Confirmer le changement", ign="Tu n'as rien demandé ? Ignore cet e-mail : l'adresse ne change pas. Par prudence, change ton mot de passe."),
  "nl": dict(subj="Bevestig je nieuwe e-mailadres", h="Wijziging van e-mailadres",
             p=["Je hebt gevraagd om het adres van je SportsGroup-account te vervangen: {{ .Email }} wordt {{ .NewEmail }}. Klik op de knop om te bevestigen."],
             btn="Wijziging bevestigen", ign="Heb je niets gevraagd? Negeer deze e-mail: het adres verandert niet. Wijzig voor de zekerheid je wachtwoord."),
  "en": dict(subj="Confirm your new email address", h="Email address change",
             p=["You asked to replace the address of your SportsGroup account: {{ .Email }} becomes {{ .NewEmail }}. Tap the button to confirm."],
             btn="Confirm the change", ign="Didn't ask for this? Ignore this email: the address won't change. To be safe, change your password."),
  "de": dict(subj="Bestätige deine neue E-Mail-Adresse", h="Änderung der E-Mail-Adresse",
             p=["Du hast verlangt, die Adresse deines SportsGroup-Kontos zu ändern: {{ .Email }} wird zu {{ .NewEmail }}. Tippe auf die Schaltfläche, um zu bestätigen."],
             btn="Änderung bestätigen", ign="Du hast nichts verlangt? Ignoriere diese E-Mail: Die Adresse ändert sich nicht. Ändere sicherheitshalber dein Passwort."),
 }),
 "5-mot-de-passe-oublie": ("Reset Password", {
  "fr": dict(subj="Choisis un nouveau mot de passe", h="Mot de passe oublié",
             p=["Tu as demandé à changer le mot de passe de ton compte SportsGroup. Appuie sur le bouton pour en choisir un nouveau. Le lien ne sert qu'une fois et expire bientôt.",
                "Si la double authentification est active, ton code à 6 chiffres te sera demandé."],
             btn="Choisir un nouveau mot de passe", ign="Tu n'as rien demandé ? Ignore cet e-mail : ton mot de passe actuel reste valable."),
  "nl": dict(subj="Kies een nieuw wachtwoord", h="Wachtwoord vergeten",
             p=["Je hebt gevraagd om het wachtwoord van je SportsGroup-account te wijzigen. Klik op de knop om een nieuw wachtwoord te kiezen. De link werkt maar één keer en verloopt snel.",
                "Als tweestapsverificatie actief is, wordt je code van 6 cijfers gevraagd."],
             btn="Nieuw wachtwoord kiezen", ign="Heb je niets gevraagd? Negeer deze e-mail: je huidige wachtwoord blijft geldig."),
  "en": dict(subj="Choose a new password", h="Forgot your password?",
             p=["You asked to change the password of your SportsGroup account. Tap the button to choose a new one. The link works only once and expires soon.",
                "If two-step verification is on, you'll be asked for your 6-digit code."],
             btn="Choose a new password", ign="Didn't ask for this? Ignore this email: your current password still works."),
  "de": dict(subj="Wähle ein neues Passwort", h="Passwort vergessen",
             p=["Du hast verlangt, das Passwort deines SportsGroup-Kontos zu ändern. Tippe auf die Schaltfläche, um ein neues zu wählen. Der Link gilt nur einmal und läuft bald ab.",
                "Wenn die Zwei-Faktor-Authentifizierung aktiv ist, wirst du nach deinem 6-stelligen Code gefragt."],
             btn="Neues Passwort wählen", ign="Du hast nichts verlangt? Ignoriere diese E-Mail: Dein aktuelles Passwort bleibt gültig."),
 }),
 "6-code-de-confirmation": ("Reauthentication", {
  "fr": dict(subj="Ton code de confirmation", h="Code de confirmation",
             p=["Pour confirmer cette action sur ton compte SportsGroup, saisis ce code :"], code=True,
             ign="Ne le donne à personne. Tu n'as rien demandé ? Ignore cet e-mail et change ton mot de passe."),
  "nl": dict(subj="Je bevestigingscode", h="Bevestigingscode",
             p=["Voer deze code in om deze actie op je SportsGroup-account te bevestigen:"], code=True,
             ign="Geef hem aan niemand. Heb je niets gevraagd? Negeer deze e-mail en wijzig je wachtwoord."),
  "en": dict(subj="Your confirmation code", h="Confirmation code",
             p=["To confirm this action on your SportsGroup account, enter this code:"], code=True,
             ign="Don't share it with anyone. Didn't ask for this? Ignore this email and change your password."),
  "de": dict(subj="Dein Bestätigungscode", h="Bestätigungscode",
             p=["Um diese Aktion in deinem SportsGroup-Konto zu bestätigen, gib diesen Code ein:"], code=True,
             ign="Gib ihn niemandem weiter. Du hast nichts verlangt? Ignoriere diese E-Mail und ändere dein Passwort."),
 }),
}

# Langue du membre : vide si absente ou si user_metadata est vide (aucune erreur de modèle)
LANG_VAR = '{{ $l := "" }}{{ with .Data }}{{ with .lang }}{{ $l = printf "%v" . }}{{ end }}{{ end }}'
# Lien du bouton : il pointe vers sportsgroup.be (même domaine que l'expéditeur) et non vers xxxx.supabase.co.
# Hotmail/Outlook se méfie d'un e-mail dont les liens mènent à un autre domaine que l'expéditeur, et ses robots
# qui ouvrent les liens à l'avance (« Liens fiables ») consommaient le lien à usage unique. Le jeton est mis après
# « # » (jamais envoyé au serveur, ni dans les journaux de GitHub Pages) ; c'est le site (sports/live.js, sgTokenLink)
# qui le vérifie en JavaScript, ce que les robots ne font pas. Le lien marche aussi dans un autre navigateur.
LINK_TYPE = {"1-confirmer-inscription": "email", "2-inviter": "invite", "3-lien-de-connexion": "email",
             "4-changer-adresse": "email_change", "5-mot-de-passe-oublie": "recovery"}
LINK = '{{ if .RedirectTo }}{{ .RedirectTo }}{{ else }}{{ .SiteURL }}{{ end }}#sg_th={{ .TokenHash }}&sg_tt=%s'
INK, MINT, BG = "#123b43", "#72d6b0", "#eef3f2"
P = 'style="margin:0 0 14px;font-size:15px;line-height:1.55;color:#1d2b2e"'


def block(lang, t, url=""):
    out = ['<div lang="%s">' % lang, '<h1 style="margin:0 0 14px;font-size:21px;line-height:1.3;color:%s">%s</h1>' % (INK, t["h"])]
    out += ['<p %s>%s</p>' % (P, x) for x in t["p"]]
    if t.get("code"):
        out.append('<p style="margin:6px 0 18px;font-size:30px;letter-spacing:6px;font-weight:bold;color:%s;font-family:Consolas,Menlo,monospace">{{ .Token }}</p>' % INK)
    else:
        out.append('<p style="margin:22px 0"><a href="%s" style="display:inline-block;background:%s;color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 22px;border-radius:8px">%s</a></p>' % (url, INK, t["btn"]))
        out.append('<p style="margin:0 0 4px;font-size:13px;color:#4a5a5d">%s</p>' % COPY[lang])
        out.append('<p style="margin:0 0 18px;font-size:13px;word-break:break-all"><a href="%s" style="color:%s">%s</a></p>' % (url, INK, url))
    out.append('<p style="margin:0 0 6px;font-size:13px;line-height:1.5;color:#4a5a5d">%s</p>' % t["ign"])
    out.append('<p style="margin:18px 0 0;padding-top:12px;border-top:1px solid #dfe7e6;font-size:12px;line-height:1.5;color:#6b7a7d">%s</p>' % FOOT[lang])
    out.append('</div>')
    return "\n".join(out)


def page(texts, url=""):
    sep = '\n<hr style="border:0;border-top:2px solid %s;margin:28px 0">\n' % MINT
    branches = "".join('{{ %s eq $l "%s" }}\n%s\n' % ("if" if i == 0 else "else if", l, block(l, texts[l], url)) for i, l in enumerate(LANGS))
    every = sep.join(block(l, texts[l], url) for l in LANGS)
    return LANG_VAR + ('<!doctype html>\n<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>\n'
            '<body style="margin:0;padding:24px 12px;background:%s;font-family:Arial,Helvetica,sans-serif">\n'
            '<div style="max-width:560px;margin:0 auto;background:#ffffff;border-radius:12px;padding:28px 24px;border-top:6px solid %s">\n'
            '<p style="margin:0 0 18px;font-size:13px;font-weight:bold;letter-spacing:1px;color:%s">SPORTSGROUP</p>\n'
            '%s{{ else }}\n%s\n{{ end }}\n</div>\n</body></html>\n') % (BG, MINT, INK, branches, every)


def subject(texts):
    s = LANG_VAR
    tag = lambda x: x if "SportsGroup" in x else x + " – SportsGroup"
    for i, l in enumerate(LANGS):
        s += '{{ %s eq $l "%s" }}%s' % ("if" if i == 0 else "else if", l, tag(texts[l]["subj"]))
    return s + '{{ else }}%s{{ end }}' % tag(texts["fr"]["subj"] + " · " + texts["nl"]["subj"])


def main():
    lines = ["Sujets à coller dans Supabase (Authentication → Emails → Templates → champ « Subject »).", ""]
    for name, (sb_name, texts) in T.items():
        with open(os.path.join(HERE, name + ".html"), "w", encoding="utf-8") as f:
            f.write(page(texts, LINK % LINK_TYPE[name] if name in LINK_TYPE else ""))
        lines += ["%s  (%s.html)" % (sb_name, name), subject(texts), ""]
    with open(os.path.join(HERE, "sujets.txt"), "w", encoding="utf-8") as f:
        f.write("\n".join(lines))
    print("%d modèles écrits dans %s" % (len(T), HERE))


if __name__ == "__main__":
    main()
