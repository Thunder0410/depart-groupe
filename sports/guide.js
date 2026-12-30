/* ---------- Mode d'emploi intégré et finitions du test entre amis ----------
   Injecté par sports/build.py après sports/accueil.js (et avant SG_FLAGS_INSTALL).
   • Mode d'emploi : un panneau court qui explique chaque écran et ses boutons, ouvert depuis le menu ☰,
     l'accueil (« Mode d'emploi ») et à côté de « Revoir l'intro ». Écrit en vocabulaire vélo : SPORT_FIX
     (sports/layer.js) l'adapte au padel ; les lignes propres au padel sont marquées p:1, celles du vélo v:1.
     Aucune donnée enregistrée, aucune clé de stockage.
   • Finitions relevées pendant la revue du 2 décembre 2026 (outils/test-mode-test/e2e-revue.js) :
     présentation sans fonctions éteintes, « 1 créneau coché », carte d'avis qui ne suit plus d'une page à l'autre,
     pas de mention de Plus quand Plus est éteint. */
var SG_GUIDE = {
  fr:{btn:"Mode d'emploi", t:"Mode d'emploi", close:"Fermer",
      lead:"SportsGroup forme des groupes pour partir ensemble. Voici chaque écran et ses boutons, en bref.",
      s:[
    {h:"🏠 Accueil : « Quand veux-tu rouler ? »", i:[
      ["Tes sorties prévues", "Dès que tu as rejoint ou lancé un groupe, ou répondu « Je participe » ou « Peut-être » à un RDV habituel, l'accueil commence par ces sorties, en cartes, de la plus proche à la plus lointaine. Juste en dessous : « Ajouter une sortie »."],
      ["Le jour, l'heure, d'où tu pars et ton allure", "Décris la sortie que tu as en tête.", "v"],
      ["Le jour, les créneaux et les clubs", "Coche un ou plusieurs créneaux de 1 h 30 (09h00 – 10h30 … 21h00 – 22h30) et un ou plusieurs clubs (tes derniers clubs sont en tête, la recherche trouve un club par son nom ou sa commune), puis ton niveau.", "p"],
      ["Créer ma partie directement", "Tu as déjà des partenaires ou un terrain ? Publie ta partie sans passer par la recherche.", "p"],
      ["Voir mes propositions", "Le site te montre, dans une seule liste, les groupes en formation, les RDV habituels et les sorties de club qui collent, du plus adapté au moins adapté. Le pourcentage dit à quel point ça colle."],
      ["Lance ton propre groupe", "N'apparaît que si rien ne colle : tu crées le groupe et les autres le trouvent à leur tour."],
      ["📅 Ma semaine · 📍 RDV habituels", "Deux autres façons de trouver du monde (voir plus bas)."]]},
    {h:"👥 Fiche d'un groupe", i:[
      ["Rejoindre le groupe", "Tu fais partie du groupe : le point de rendez-vous précis et la discussion s'ouvrent."],
      ["Peut-être", "Tu montres ton intérêt sans t'engager."],
      ["Je ne viens plus", "Tu te retires. Préviens le groupe dans la discussion si c'est proche du départ."],
      ["Google Agenda · Apple, Outlook (.ics)", "Ajoute la sortie à ton agenda."],
      ["★ · ⊘ · ⚑ à côté d'un membre", "★ favori : ses groupes passent en tête de tes propositions. ⊘ éviter : vous ne vous retrouvez plus dans les mêmes groupes, sans qu'il le sache. ⚑ signaler : prévient l'équipe de modération."],
      ["Infos pratiques", "Messages au groupe pour la logistique du jour. Boutons rapides : « 5 min de retard », « Je confirme », « J'annule ». Les autres membres reçoivent une notification (réglable dans Mon profil)."],
      ["Si tu as lancé le groupe", "« Modifier le groupe » (jour, heure, lieu et allure jusqu'à 24 h avant le départ ; les membres sont prévenus), « Annuler la sortie » ou « Me retirer du groupe » : un autre membre peut alors reprendre le rôle de chef de file."]]},
    {h:"➕ Rouler : lancer mon groupe", i:[
      ["Le bouton +", "Il ouvre une petite fenêtre avec deux choix : rejoindre un groupe qui part déjà, ou créer le tien."],
      ["Le formulaire", "Cinq champs déjà remplis au mieux : jour, heure, lieu de départ (cherche une adresse ou un lieu public, dans tous les pays), allure et nombre de places, puis « Publier ». Le reste (durée, nom, parcours…) est sous « Plus d'options ».", "v"],
      ["Le formulaire", "Jour, un ou plusieurs créneaux possibles, le club (son adresse est reprise toute seule) et le niveau, puis « Proposer la partie ». Une partie dure toujours 1 h 30 et se joue à 4.", "p"],
      ["Déjà partants avec toi", "Coche jusqu'à 2 amis (vous vous êtes mis en favori ★ tous les deux) qui t'ont déjà dit oui : ils sont inscrits et prévenus, et peuvent se retirer en un clic. Celui qui rejoint voit avec qui il va jouer et leur fiche officielle s'ils l'ont donnée.", "p"],
      ["Fixer le créneau", "Si tu as proposé plusieurs créneaux : sur la page de la partie, « Fixer 18h00 » dès que vous êtes 4 et que le terrain est réservé. Les joueurs voient la nouvelle heure.", "p"],
      ["Réserver le terrain", "Toujours auprès du club (site, téléphone ou système du club). SportsGroup ne réserve et ne fait rien payer.", "p"],
      ["Refaire ma dernière sortie", "Remplit le formulaire avec ta sortie précédente : il ne reste qu'à choisir le jour. La discussion de la sortie précédente continue : ceux qui y étaient la retrouvent au-dessus des nouveaux messages."],
      ["Photo d'étiquette", "Dans « Plus d'options », mets ta propre photo (logo, paysage, maillot…) sur ton groupe : elle s'affiche devant son nom dans les listes, et ton groupe habituel se reconnaît d'un coup d'œil. Facultative ; tu la changes ou la retires depuis la page du groupe."]]},
    {h:"📅 Ma semaine", i:[
      ["Matin · Midi · Après-midi · Soir", "Coche les moments où tu es libre cette semaine. Rien n'est publié à ton nom."],
      ["📌 Prévu", "Tes sorties de ce jour-là (groupes et RDV habituels) s'affichent en tête du jour, et 📌 marque leur créneau."],
      ["Sous réserve de météo", "Pour ne compter que s'il fait beau.", "v"],
      ["Je roule avec eux", "Dès que 3 personnes sont libres au même moment près de chez toi, le site propose le groupe : un appui et tu en fais partie."],
      ["Padel", "Le site forme des parties de 4 joueurs de niveau proche. La réservation du terrain se fait comme d'habitude, auprès du club.", "p"]]},
    {h:"📍 RDV habituels", i:[
      ["Les rendez-vous connus du coin", "Des rendez-vous réguliers sans organisateur. Lis d'abord les conseils de prudence, puis « J'ai compris, afficher les RDV »."],
      ["Trouver les bons RDV", "Dis quel jour, vers quelle heure, d'où et à quelle allure : les RDV qui collent passent en premier, et chaque RDV dit ce qui s'écarte de ta recherche."],
      ["Je participe · Peut-être · Je ne viens pas", "Ta réponse vaut pour la prochaine date seulement, écrite sous la carte (par exemple « dimanche 6 décembre à 09:00 ») ; la sortie s'ajoute alors à tes sorties prévues sur l'accueil. La jauge montre combien de personnes viennent. Au-delà de 30, tu peux encore répondre « Je participe », après un avertissement."]]},
    {h:"🗓 Mes sorties", i:[
      ["Tes sorties", "À venir et passées, avec un lien pour les mettre toutes dans ton agenda (.ics)."],
      ["Ma vitesse cible", "L'allure affichée dans les groupes, pour que chacun sache à quoi s'attendre.", "v"],
      ["Après une sortie", "« RAS » ou « Signaler » pour chaque membre. C'est anonyme et ça ne compte que si au moins deux personnes signalent la même chose."]]},
    {h:"⭐ Mes amis (favoris et évités)", i:[
      ["Ajouter un favori", "Touche ★ à côté d'un prénom : dans la liste d'un groupe, ou après une sortie sur l'écran d'avis. Pas besoin d'avoir déjà roulé ensemble."],
      ["Tes listes", "Visibles par toi seul : personne n'est prévenu quand tu l'ajoutes ou le retires."],
      ["Mon agenda partagé", "Tes amis (favoris réciproques) peuvent voir tes disponibilités si tu le veux. Réglage par défaut : personne."]]},
    {h:"☰ Menu, cloche et ton initiale", i:[
      ["☰ Menu", "Langue, sport (vélo ou padel), les pages et ce mode d'emploi."],
      ["🔔 Cloche", "Ce qui a changé dans tes groupes."],
      ["Ton initiale (en haut à droite) · Mon profil", "Photo, « Comment me reconnaître » (seuls les membres de tes sorties le voient), mot de passe, double authentification, exporter mes données, supprimer mon compte, se déconnecter."]]},
    {h:"🔑 Se connecter", i:[
      ["Compte obligatoire", "Sans être connecté, le site montre seulement l'écran « Connecte-toi » (avec la présentation et les pages légales) : rien ne s'enregistre sans compte."],
      ["Adresse e-mail et mot de passe", "Ceux choisis à l'inscription."],
      ["Code à 6 chiffres", "Seulement si tu as activé la double authentification : après le mot de passe, tape le code affiché pour SportsGroup dans ton appli d'authentification."],
      ["Mot de passe oublié", "Un lien arrive par e-mail. Ouvre-le sur le même appareil et dans le même navigateur, dans l'heure. Pas d'e-mail ? Regarde dans les indésirables."]]},
    {h:"✅ Bon à savoir", i:[
      ["Réservé aux 18 ans et plus", "Ton e-mail n'est jamais montré aux autres membres."],
      ["Chacun roule sous sa propre responsabilité", "SportsGroup met les sportifs en relation, il n'organise pas les sorties. Code de la route, casque et prudence : ce n'est jamais une course."],
      ["Un souci ?", "Bouton ⚑ « Signaler » sur la fiche d'un membre ou dans un groupe : choisis l'élément (photo, prénom, « Comment me reconnaître », message…) et le motif. Tu es prévenu sur ton accueil quand l'équipe l'a examiné. Ou la page Contact en bas du site."],
      ["Une décision de l'équipe te concerne ?", "Elle s'affiche sur ton accueil avec le motif. Tu peux la contester une fois avec « Contester » : une personne de l'équipe te répond au même endroit."]]}]},
  nl:{btn:"Handleiding", t:"Handleiding", close:"Sluiten",
      lead:"SportsGroup vormt groepen om samen te vertrekken. Hier elk scherm en zijn knoppen, in het kort.",
      s:[
    {h:"🏠 Home: « Wanneer wil je fietsen? »", i:[
      ["Je geplande ritten", "Zodra je bij een groep bent of er een startte, of « Ik doe mee » of « Misschien » antwoordde op een vaste afspraak, begint de home met die ritten, als kaarten, de dichtstbije eerst. Net eronder: « Een rit toevoegen »."],
      ["De dag, het uur, je vertrekpunt en je tempo", "Beschrijf de rit die je in gedachten hebt.", "v"],
      ["De dag, de tijdsloten en de clubs", "Vink één of meer tijdsloten van 1 u 30 aan (09u00 – 10u30 … 21u00 – 22u30) en één of meer clubs (je laatste clubs staan bovenaan, zoeken kan op naam of gemeente), dan je niveau.", "p"],
      ["Mijn match meteen aanmaken", "Heb je al partners of een terrein? Plaats je match zonder eerst te zoeken.", "p"],
      ["Toon mijn voorstellen", "De site toont in één lijst de groepen in vorming, de vaste afspraken en de clubritten die passen, van best tot minst passend. Het percentage zegt hoe goed het past."],
      ["Start je eigen groep", "Verschijnt alleen als niets past: jij maakt de groep, de anderen vinden hem op hun beurt."],
      ["📅 Mijn week · 📍 Vaste afspraken", "Twee andere manieren om mensen te vinden (zie verder)."]]},
    {h:"👥 Fiche van een groep", i:[
      ["Meerijden", "Je hoort bij de groep: het precieze afspraakpunt en het gesprek gaan open."],
      ["Misschien", "Je toont interesse zonder je te verbinden."],
      ["Ik kom niet meer", "Je trekt je terug. Verwittig de groep in het gesprek als het vertrek dichtbij is."],
      ["Google Agenda · Apple, Outlook (.ics)", "Zet de rit in je agenda."],
      ["★ · ⊘ · ⚑ naast een lid", "★ favoriet: zijn groepen komen bovenaan je voorstellen. ⊘ vermijden: jullie komen niet meer in dezelfde groepen, zonder dat hij het weet. ⚑ melden: verwittigt het moderatieteam."],
      ["Praktische info", "Berichten aan de groep voor de logistiek van de dag. Snelknoppen: « 5 min te laat », « Ik bevestig », « Ik zeg af ». De andere leden krijgen een melding (instelbaar in Mijn profiel)."],
      ["Als jij de groep startte", "« Groep aanpassen » (dag, uur, plek en tempo tot 24 u voor het vertrek; de leden worden verwittigd), « Rit annuleren » of je terugtrekken: een ander lid kan dan de rol van kopman overnemen."]]},
    {h:"➕ Rijden: mijn groep starten", i:[
      ["De knop +", "Die opent een klein venster met twee keuzes: aansluiten bij een groep die al vertrekt, of je eigen groep maken."],
      ["Het formulier", "Vijf velden, al zo goed mogelijk ingevuld: dag, uur, vertrekplaats (zoek een adres of openbare plek, in elk land), tempo en aantal plaatsen, dan « Publiceren ». De rest (duur, naam, route…) staat onder « Meer opties ».", "v"],
      ["Het formulier", "Dag, één of meer mogelijke tijdsloten, de club (het adres wordt automatisch ingevuld) en het niveau. Een match duurt altijd 1 u 30 en wordt met 4 gespeeld.", "p"],
      ["Al partant met jou", "Vink tot 2 vrienden aan (jullie hebben elkaar allebei als favoriet ★) die al ja zeiden: ze worden ingeschreven en verwittigd, en kunnen zich met één klik terugtrekken. Wie aansluit, ziet met wie hij speelt.", "p"],
      ["Het tijdslot vastleggen", "Heb je meerdere tijdsloten voorgesteld: op de pagina van de match « 18u00 vastleggen » zodra jullie met 4 zijn en het terrein gereserveerd is.", "p"],
      ["Het terrein reserveren", "Altijd bij de club (site, telefoon of systeem van de club). SportsGroup reserveert niets en laat niets betalen.", "p"],
      ["Mijn laatste rit opnieuw", "Vult het formulier in met je vorige rit: je kiest alleen nog de dag. Het gesprek van de vorige rit loopt verder: wie erbij was, vindt het boven de nieuwe berichten."],
      ["Groepsfoto", "Zet in « Meer opties » je eigen foto (logo, landschap, shirt…) op je groep: ze staat voor de naam in de lijsten, zodat je vaste groep meteen herkenbaar is. Optioneel; je wijzigt of verwijdert ze op de pagina van de groep."]]},
    {h:"📅 Mijn week", i:[
      ["Ochtend · Middag · Namiddag · Avond", "Vink de momenten aan waarop je deze week vrij bent. Er wordt niets op jouw naam gepubliceerd."],
      ["📌 Gepland", "Je ritten van die dag (groepen en vaste afspraken) staan bovenaan de dag, en 📌 markeert hun tijdslot."],
      ["Onder voorbehoud van het weer", "Telt alleen mee bij mooi weer.", "v"],
      ["Ik rijd mee", "Zodra 3 mensen op hetzelfde moment vrij zijn in je buurt, stelt de site de groep voor: één tik en je bent erbij."],
      ["Padel", "De site vormt matchen van 4 spelers van een gelijkaardig niveau. Het terrein reserveer je zoals gewoonlijk bij de club.", "p"]]},
    {h:"📍 Vaste afspraken", i:[
      ["Gekende afspraken in de buurt", "Regelmatige afspraken zonder organisator. Lees eerst de veiligheidstips, dan « Begrepen, toon de afspraken »."],
      ["De juiste afspraken vinden", "Zeg welke dag, rond hoe laat, van waar en aan welk tempo: de afspraken die passen staan bovenaan, en elke afspraak zegt wat afwijkt van je zoekopdracht."],
      ["Ik doe mee · Misschien · Ik kom niet", "Je antwoord geldt alleen voor de volgende datum, die onder de kaart staat (bijvoorbeeld « zondag 6 december om 09:00 »); de rit komt dan bij je geplande ritten op de home. De meter toont hoeveel mensen komen. Boven 30 kun je nog « Ik doe mee » antwoorden, na een waarschuwing."]]},
    {h:"🗓 Mijn ritten", i:[
      ["Je ritten", "Komende en voorbije, met een link om ze allemaal in je agenda te zetten (.ics)."],
      ["Mijn doelsnelheid", "Het tempo dat in de groepen getoond wordt, zodat iedereen weet wat te verwachten.", "v"],
      ["Na een rit", "« Oké » of « Melden » voor elk lid. Anoniem, en het telt pas als minstens twee mensen hetzelfde melden."]]},
    {h:"⭐ Mijn vrienden (favorieten en vermeden)", i:[
      ["Je lijsten", "Alleen zichtbaar voor jou: niemand wordt verwittigd als je hem toevoegt of verwijdert."],
      ["Een favoriet toevoegen", "Tik op ★ naast een voornaam: in de lijst van een groep, of na een rit op het beoordelingsscherm. Je hoeft nog niet samen gereden te hebben."],
      ["Mijn gedeelde agenda", "Je vrienden (wederzijdse favorieten) kunnen je beschikbaarheid zien als je dat wilt. Standaard: niemand."]]},
    {h:"☰ Menu, bel en je initiaal", i:[
      ["☰ Menu", "Taal, sport (fietsen of padel), de pagina's en deze handleiding."],
      ["🔔 Bel", "Wat er veranderd is in je groepen."],
      ["Je initiaal (rechtsboven) · Mijn profiel", "Foto, « Hoe herken je mij » (alleen de leden van je ritten zien het), wachtwoord, tweestapsverificatie, mijn gegevens exporteren, mijn account verwijderen, afmelden."]]},
    {h:"🔑 Aanmelden", i:[
      ["Account verplicht", "Zonder in te loggen toont de site alleen het scherm « Log in » (met de uitleg en de juridische pagina's): zonder account wordt niets bewaard."],
      ["E-mailadres en wachtwoord", "Die je koos bij de inschrijving."],
      ["Code van 6 cijfers", "Alleen als je tweestapsverificatie hebt aangezet: na het wachtwoord typ je de code voor SportsGroup uit je authenticatie-app."],
      ["Wachtwoord vergeten", "Je krijgt een link per e-mail. Open hem op hetzelfde toestel en in dezelfde browser, binnen het uur. Geen e-mail? Kijk bij ongewenste berichten."]]},
    {h:"✅ Goed om te weten", i:[
      ["Alleen voor 18 jaar en ouder", "Je e-mailadres wordt nooit aan andere leden getoond."],
      ["Iedereen rijdt op eigen verantwoordelijkheid", "SportsGroup brengt sporters in contact, het organiseert de ritten niet. Verkeersregels, helm en voorzichtigheid: het is nooit een wedstrijd."],
      ["Een probleem?", "Knop ⚑ « Melden » op de fiche van een lid of in een groep: kies het onderdeel (foto, voornaam, « Hoe herken je me », bericht…) en de reden. Op je startpagina zie je wanneer het team het bekeken heeft. Of de pagina Contact onderaan de site."],
      ["Een beslissing van het team over jou?", "Ze verschijnt op je startpagina met de reden. Je kunt ze één keer betwisten met « Betwisten »: iemand van het team antwoordt je op dezelfde plek."]]}]},
  en:{btn:"How it works", t:"How it works", close:"Close",
      lead:"SportsGroup forms groups so you can head out together. Here is each screen and its buttons, in short.",
      s:[
    {h:"🏠 Home: \"When do you want to ride?\"", i:[
      ["Your planned rides", "Once you've joined or started a group, or answered \"I'm in\" or \"Maybe\" to a regular meet-up, the home page starts with those rides as cards, soonest first. Just below: \"Add a ride\"."],
      ["The day, the time, where you start from and your pace", "Describe the ride you have in mind.", "v"],
      ["The day, the time slots and the clubs", "Tick one or more 1 h 30 slots (09h00 – 10h30 … 21h00 – 22h30) and one or more clubs (your recent clubs come first; search by name or town), then your level.", "p"],
      ["Create my match directly", "Already have partners or a court? Post your match without searching first.", "p"],
      ["See my suggestions", "The site shows, in one list, the groups forming, the regular meet-ups and the club rides that fit, best match first. The percentage says how well it fits."],
      ["Start your own group", "Only appears when nothing fits: you create the group and others find it in turn."],
      ["📅 My week · 📍 Regular meet-ups", "Two more ways to find people (see below)."]]},
    {h:"👥 A group's page", i:[
      ["Join the group", "You're in: the exact meeting point and the chat open up."],
      ["Maybe", "You show interest without committing."],
      ["I can't come any more", "You drop out. Tell the group in the chat if the start is close."],
      ["Google Calendar · Apple, Outlook (.ics)", "Add the ride to your calendar."],
      ["★ · ⊘ · ⚑ next to a member", "★ favourite: their groups come first in your suggestions. ⊘ avoid: you won't end up in the same groups, without them knowing. ⚑ flag: alerts the moderation team."],
      ["Practical info", "Messages to the group for the day's logistics. Quick buttons: \"5 min late\", \"I confirm\", \"I'm out\". The other members get a notification (adjustable in My profile)."],
      ["If you started the group", "\"Edit the group\" (day, time, place and pace up to 24 h before the start; members are told), \"Cancel the ride\" or step down: another member can then take over as ride leader."]]},
    {h:"➕ Ride: start my group", i:[
      ["The + button", "It opens a small window with two choices: join a group that's already going, or create your own."],
      ["The form", "Five fields, filled in for you where possible: day, time, starting point (search for an address or public place, in any country), pace and number of places, then \"Publish\". Everything else (duration, name, route…) is under \"More options\".", "v"],
      ["The form", "Day, one or more possible slots, the club (its address is filled in for you) and the level. A match always lasts 1 h 30 and is played by 4.", "p"],
      ["Already in with you", "Tick up to 2 friends (you've both added each other as favourites ★) who already said yes: they are signed up and told, and can drop out in one click. Whoever joins sees who they'll play with.", "p"],
      ["Set the slot", "If you offered several slots: on the match page, \"Set 18h00\" once you're 4 and the court is booked.", "p"],
      ["Book the court", "Always with the club (website, phone or the club's own system). SportsGroup books nothing and charges nothing.", "p"],
      ["Redo my last ride", "Fills the form with your previous ride: you only pick the day. The previous ride's conversation carries on: those who were there find it above the new messages."],
      ["Group label photo", "Under « More options », put your own photo (logo, landscape, jersey…) on your group: it shows in front of its name in lists, so your regular group stands out at a glance. Optional; change or remove it from the group's page."]]},
    {h:"📅 My week", i:[
      ["Morning · Midday · Afternoon · Evening", "Tick the times you're free this week. Nothing is published under your name."],
      ["📌 Planned", "Your rides on that day (groups and regular meet-ups) show at the top of the day, and 📌 marks their slot."],
      ["Weather permitting", "Only counts if the weather is good.", "v"],
      ["Ride with them", "As soon as 3 people are free at the same time near you, the site suggests the group: one tap and you're in."],
      ["Padel", "The site forms matches of 4 players of a similar level. You book the court as usual, with the club.", "p"]]},
    {h:"📍 Regular meet-ups", i:[
      ["Well-known local meet-ups", "Regular meet-ups with no organiser. Read the safety tips first, then \"Got it, show the meetups\"."],
      ["Find the right meet-ups", "Say which day, around what time, where from and at what pace: the meet-ups that fit come first, and each one shows what differs from your search."],
      ["I'm in · Maybe · Can't make it", "Your answer is only for the next date, written under the card (for example \"Sunday 6 December at 09:00\"); the ride then appears in your planned rides on the home page. The gauge shows how many people are coming. Above 30, you can still answer “I'm in”, after a warning."]]},
    {h:"🗓 My rides", i:[
      ["Your rides", "Upcoming and past, with a link to add them all to your calendar (.ics)."],
      ["My target speed", "The pace shown in groups, so everyone knows what to expect.", "v"],
      ["After a ride", "\"All good\" or \"Flag\" for each member. It's anonymous and only counts if at least two people flag the same thing."]]},
    {h:"⭐ My friends (favourites and avoided)", i:[
      ["Your lists", "Only you see them: nobody is told when you add or remove them."],
      ["Add a favourite", "Tap ★ next to a name: in a group's list, or after a ride on the review screen. You don't need to have ridden together."],
      ["My shared calendar", "Your friends (mutual favourites) can see your availability if you want. Default: nobody."]]},
    {h:"☰ Menu, bell and your initial", i:[
      ["☰ Menu", "Language, sport (cycling or padel), the pages and this guide."],
      ["🔔 Bell", "What changed in your groups."],
      ["Your initial (top right) · My profile", "Photo, \"How to recognise me\" (only members of your rides see it), password, two-factor authentication, export my data, delete my account, log out."]]},
    {h:"🔑 Logging in", i:[
      ["Account required", "If you're not logged in, the site only shows the \"Log in\" screen (with the tour and the legal pages): nothing is saved without an account."],
      ["Email address and password", "The ones you chose when signing up."],
      ["6-digit code", "Only if you turned on two-factor authentication: after the password, type the code shown for SportsGroup in your authenticator app."],
      ["Forgot your password", "A link arrives by email. Open it on the same device and in the same browser, within the hour. No email? Check your spam."]]},
    {h:"✅ Good to know", i:[
      ["For people aged 18 and over", "Your email is never shown to other members."],
      ["Everyone rides at their own risk", "SportsGroup puts people in touch; it doesn't organise the rides. Highway code, helmet and care: it's never a race."],
      ["A problem?", "The ⚑ \"Report\" button on a member's page or in a group: choose the part (photo, first name, \"How to recognise me\", message…) and the reason. Your home page tells you when the team has reviewed it. Or the Contact page at the bottom of the site."],
      ["A team decision about you?", "It appears on your home page with the reason. You can appeal it once with \"Appeal\": a person from the team replies in the same place."]]}]},
  de:{btn:"Anleitung", t:"Anleitung", close:"Schließen",
      lead:"SportsGroup bildet Gruppen, damit ihr zusammen startet. Hier jeder Bildschirm und seine Knöpfe, kurz erklärt.",
      s:[
    {h:"🏠 Start: „Wann willst du fahren?“", i:[
      ["Deine geplanten Ausfahrten", "Sobald du einer Gruppe beigetreten bist oder eine gestartet hast, oder bei einem festen Treff „Ich bin dabei“ oder „Vielleicht“ geantwortet hast, beginnt die Startseite mit diesen Ausfahrten als Karten, die nächste zuerst. Direkt darunter: „Ausfahrt hinzufügen“."],
      ["Der Tag, die Uhrzeit, dein Startort und dein Tempo", "Beschreibe die Ausfahrt, die du im Kopf hast.", "v"],
      ["Der Tag, die Zeitfenster und die Clubs", "Kreuze ein oder mehrere Zeitfenster von 1 Std. 30 an (09h00 – 10h30 … 21h00 – 22h30) und einen oder mehrere Clubs (deine letzten Clubs stehen oben, Suche nach Name oder Gemeinde), dann deine Stufe.", "p"],
      ["Mein Spiel direkt erstellen", "Schon Partner oder einen Platz? Veröffentliche dein Spiel, ohne zuerst zu suchen.", "p"],
      ["Meine Vorschläge anzeigen", "Die Seite zeigt in einer einzigen Liste die Gruppen, die sich bilden, die festen Treffs und die Clubausfahrten, die passen, am besten passend zuerst. Der Prozentsatz sagt, wie gut es passt."],
      ["Eigene Gruppe starten", "Erscheint nur, wenn nichts passt: Du legst die Gruppe an, die anderen finden sie dann."],
      ["📅 Meine Woche · 📍 Feste Treffs", "Zwei weitere Wege, Leute zu finden (siehe unten)."]]},
    {h:"👥 Seite einer Gruppe", i:[
      ["Mitfahren", "Du gehörst zur Gruppe: der genaue Treffpunkt und der Chat werden sichtbar."],
      ["Vielleicht", "Du zeigst Interesse, ohne dich festzulegen."],
      ["Ich komme nicht mehr", "Du trittst zurück. Sag der Gruppe im Chat Bescheid, wenn der Start nah ist."],
      ["Google Kalender · Apple, Outlook (.ics)", "Trag die Ausfahrt in deinen Kalender ein."],
      ["★ · ⊘ · ⚑ neben einem Mitglied", "★ Favorit: seine Gruppen stehen oben in deinen Vorschlägen. ⊘ meiden: ihr landet nicht mehr in denselben Gruppen, ohne dass er es erfährt. ⚑ melden: benachrichtigt das Moderationsteam."],
      ["Praktische Infos", "Nachrichten an die Gruppe für die Organisation des Tages. Schnellknöpfe: „5 Min. später“, „Ich bestätige“, „Ich sage ab“. Die anderen Mitglieder bekommen eine Benachrichtigung (einstellbar in Mein Profil)."],
      ["Wenn du die Gruppe gestartet hast", "„Gruppe bearbeiten“ (Tag, Uhrzeit, Ort und Tempo bis 24 Std. vor dem Start; die Mitglieder werden benachrichtigt), „Ausfahrt absagen“ oder zurücktreten: ein anderes Mitglied kann dann die Rolle des Gruppenleiters übernehmen."]]},
    {h:"➕ Fahren: meine Gruppe starten", i:[
      ["Der Knopf +", "Er öffnet ein kleines Fenster mit zwei Möglichkeiten: einer Gruppe beitreten, die schon fährt, oder deine eigene erstellen."],
      ["Das Formular", "Fünf Felder, schon so weit wie möglich ausgefüllt: Tag, Uhrzeit, Startort (such eine Adresse oder einen öffentlichen Ort, in jedem Land), Tempo und Anzahl der Plätze, dann „Veröffentlichen“. Der Rest (Dauer, Name, Strecke…) steht unter „Mehr Optionen“.", "v"],
      ["Das Formular", "Tag, ein oder mehrere mögliche Zeitfenster, der Club (seine Adresse wird automatisch übernommen) und die Stufe. Ein Spiel dauert immer 1 Std. 30 und wird zu viert gespielt.", "p"],
      ["Schon mit dir dabei", "Kreuze bis zu 2 Freunde an (ihr habt euch gegenseitig als Favorit ★ markiert), die schon zugesagt haben: Sie werden eingetragen und benachrichtigt und können sich mit einem Klick zurückziehen. Wer beitritt, sieht, mit wem er spielt.", "p"],
      ["Zeitfenster festlegen", "Wenn du mehrere Zeitfenster angeboten hast: auf der Seite des Spiels „18h00 festlegen“, sobald ihr zu viert seid und der Platz gebucht ist.", "p"],
      ["Platz buchen", "Immer beim Club (Website, Telefon oder System des Clubs). SportsGroup bucht nichts und kassiert nichts.", "p"],
      ["Meine letzte Ausfahrt wiederholen", "Füllt das Formular mit deiner vorigen Ausfahrt: du wählst nur noch den Tag. Das Gespräch der vorigen Ausfahrt geht weiter: Wer dabei war, findet es über den neuen Nachrichten."],
      ["Gruppenfoto", "Setze unter « Mehr Optionen » dein eigenes Foto (Logo, Landschaft, Trikot…) auf deine Gruppe: Es erscheint in Listen vor ihrem Namen, damit deine feste Gruppe auf einen Blick zu erkennen ist. Freiwillig; du änderst oder entfernst es auf der Seite der Gruppe."]]},
    {h:"📅 Meine Woche", i:[
      ["Morgen · Mittag · Nachmittag · Abend", "Hake die Zeiten an, an denen du diese Woche frei bist. Nichts wird unter deinem Namen veröffentlicht."],
      ["📌 Geplant", "Deine Ausfahrten an diesem Tag (Gruppen und feste Treffs) stehen oben im Tag, und 📌 markiert ihr Zeitfenster."],
      ["Wetterabhängig", "Zählt nur bei schönem Wetter.", "v"],
      ["Mit ihnen fahren", "Sobald 3 Personen in deiner Nähe zur gleichen Zeit frei sind, schlägt die Seite die Gruppe vor: ein Tipp und du bist dabei."],
      ["Padel", "Die Seite bildet Spiele mit 4 Spielern ähnlichen Niveaus. Den Platz reservierst du wie gewohnt beim Verein.", "p"]]},
    {h:"📍 Feste Treffs", i:[
      ["Bekannte Treffs in der Gegend", "Regelmäßige Treffs ohne Veranstalter. Lies zuerst die Sicherheitstipps, dann „Verstanden, Treffs anzeigen“."],
      ["Die passenden Treffs finden", "Sag welcher Tag, ungefähr wann, von wo und in welchem Tempo: Die passenden Treffs stehen oben, und jeder Treff zeigt, was von deiner Suche abweicht."],
      ["Ich bin dabei · Vielleicht · Ich komme nicht", "Deine Antwort gilt nur für den nächsten Termin, der unter der Karte steht (zum Beispiel „Sonntag, 6. Dezember um 09:00“); die Ausfahrt erscheint dann bei deinen geplanten Ausfahrten auf der Startseite. Die Anzeige zeigt, wie viele kommen. Über 30 kannst du nach einem Warnhinweis trotzdem „Ich bin dabei“ antworten."]]},
    {h:"🗓 Meine Ausfahrten", i:[
      ["Deine Ausfahrten", "Kommende und vergangene, mit einem Link, um alle in deinen Kalender zu übernehmen (.ics)."],
      ["Mein Zieltempo", "Das Tempo, das in den Gruppen angezeigt wird, damit jeder weiß, was ihn erwartet.", "v"],
      ["Nach einer Ausfahrt", "„Alles gut“ oder „Melden“ für jedes Mitglied. Anonym, und es zählt nur, wenn mindestens zwei Personen dasselbe melden."]]},
    {h:"⭐ Meine Freunde (Favoriten und Gemiedene)", i:[
      ["Deine Listen", "Nur für dich sichtbar: niemand wird benachrichtigt, wenn du ihn hinzufügst oder entfernst."],
      ["Einen Favoriten hinzufügen", "Tippe auf ★ neben einem Vornamen: in der Liste einer Gruppe oder nach einer Ausfahrt auf dem Bewertungsbildschirm. Ihr müsst noch nicht zusammen gefahren sein."],
      ["Mein geteilter Kalender", "Deine Freunde (gegenseitige Favoriten) können deine Verfügbarkeiten sehen, wenn du willst. Standard: niemand."]]},
    {h:"☰ Menü, Glocke und dein Anfangsbuchstabe", i:[
      ["☰ Menü", "Sprache, Sportart (Rad oder Padel), die Seiten und diese Anleitung."],
      ["🔔 Glocke", "Was sich in deinen Gruppen geändert hat."],
      ["Dein Anfangsbuchstabe (oben rechts) · Mein Profil", "Foto, „Woran man mich erkennt“ (nur Mitglieder deiner Ausfahrten sehen es), Passwort, Zwei-Faktor-Authentifizierung, meine Daten exportieren, mein Konto löschen, abmelden."]]},
    {h:"🔑 Anmelden", i:[
      ["Konto erforderlich", "Ohne Anmeldung zeigt die Seite nur den Bildschirm „Anmelden“ (mit der Einführung und den rechtlichen Seiten): Ohne Konto wird nichts gespeichert."],
      ["E-Mail-Adresse und Passwort", "Die du bei der Registrierung gewählt hast."],
      ["6-stelliger Code", "Nur wenn du die Zwei-Faktor-Authentifizierung aktiviert hast: nach dem Passwort den Code für SportsGroup aus deiner Authenticator-App eingeben."],
      ["Passwort vergessen", "Ein Link kommt per E-Mail. Öffne ihn auf demselben Gerät und im selben Browser, innerhalb einer Stunde. Keine E-Mail? Schau im Spam-Ordner nach."]]},
    {h:"✅ Gut zu wissen", i:[
      ["Nur ab 18 Jahren", "Deine E-Mail-Adresse wird anderen Mitgliedern nie gezeigt."],
      ["Jeder fährt auf eigene Verantwortung", "SportsGroup bringt Sportler zusammen, organisiert die Ausfahrten aber nicht. Verkehrsregeln, Helm und Vorsicht: es ist nie ein Rennen."],
      ["Ein Problem?", "Der Knopf ⚑ „Melden“ auf der Seite eines Mitglieds oder in einer Gruppe: Wähle den Teil (Foto, Vorname, „Woran man mich erkennt“, Nachricht…) und den Grund. Auf deiner Startseite siehst du, wann das Team sie geprüft hat. Oder die Seite Kontakt unten auf der Website."],
      ["Eine Entscheidung des Teams betrifft dich?", "Sie erscheint auf deiner Startseite mit dem Grund. Du kannst ihr einmal mit „Widersprechen“ widersprechen: Eine Person aus dem Team antwortet dir an derselben Stelle."]]}]}
};
function SG_GUIDE_TX(){ return SG_GUIDE[typeof LANG !== "undefined" ? LANG : "fr"] || SG_GUIDE.fr; }
function SG_GUIDE_HTML(){
  var G = SG_GUIDE_TX(), padel = SPORT_KEY === "padel";
  return '<div class="sg-gd-card" role="document"><div class="sg-gd-head"><h2 id="sg-gd-t">📖 ' + esc(G.t) + '</h2><button type="button" class="sg-gd-x" data-gd-close aria-label="' + esc(G.close) + '">×</button></div>' +
    '<p class="muted">' + esc(G.lead) + "</p>" +
    G.s.map(function(sec, n){
      var items = sec.i.filter(function(it){ return !it[2] || (it[2] === "p") === padel; });
      return "<details" + (n === 0 ? " open" : "") + '><summary>' + esc(sec.h) + "</summary><dl>" +
        items.map(function(it){ return "<dt>" + esc(it[0]) + "</dt><dd>" + esc(it[1]) + "</dd>"; }).join("") + "</dl></details>";
    }).join("") +
    '<button type="button" class="btn btn-main" data-gd-close>' + esc(G.close) + "</button></div>";
}
var SG_GUIDE_BACK = null;
function SG_GUIDE_OPEN(){
  var box = document.getElementById("sg-guide");
  if (!box) {
    box = document.createElement("div"); box.id = "sg-guide"; box.className = "sg-gd"; box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true"); box.setAttribute("aria-labelledby", "sg-gd-t");
    document.body.appendChild(box);
    box.addEventListener("click", function(e){ if (e.target === box || (e.target.closest && e.target.closest("[data-gd-close]"))) SG_GUIDE_CLOSE(); });
    document.addEventListener("keydown", function(e){ if (e.key === "Escape" && !box.hidden) SG_GUIDE_CLOSE(); });
  }
  SG_GUIDE_BACK = document.activeElement;
  box.innerHTML = SG_GUIDE_HTML(); box.hidden = false;
  document.documentElement.classList.add("sg-gd-open");
  var x = box.querySelector(".sg-gd-x"); if (x) x.focus();
}
function SG_GUIDE_CLOSE(){
  var box = document.getElementById("sg-guide"); if (!box || box.hidden) return;
  box.hidden = true; document.documentElement.classList.remove("sg-gd-open");
  if (SG_GUIDE_BACK && SG_GUIDE_BACK.isConnected && SG_GUIDE_BACK.focus) SG_GUIDE_BACK.focus();
}
/* Points d'entrée : menu ☰, accueil, à côté de « Revoir l'intro » */
function SG_GUIDE_WIRE(){
  var G = SG_GUIDE_TX();
  var card = document.querySelector("#sgm-sheet .sgm-card");
  if (card) {
    var b = card.querySelector("[data-gd-open]");
    if (!b) { b = document.createElement("button"); b.type = "button"; b.className = "sgm-guide"; b.setAttribute("data-gd-open", ""); b.setAttribute("data-close-menu", "");
      var h = card.querySelector(".sgm-h"); if (h) h.after(b); else card.prepend(b); }
    b.textContent = "📖 " + G.btn;
  }
  var alt = document.querySelector("#main .sg-hq-alt");
  if (alt && !alt.querySelector("[data-gd-open]")) alt.insertAdjacentHTML("beforeend", '<button type="button" class="sg-hq-guide" data-gd-open>📖 ' + esc(G.btn) + "</button>");
  document.querySelectorAll("#main [data-intro]").forEach(function(r){
    var n = r.nextElementSibling; if (n && n.hasAttribute("data-gd-open")) return;
    r.insertAdjacentHTML("afterend", '<button type="button" class="back" data-gd-open>📖 ' + esc(G.btn) + "</button>");
  });
}
document.addEventListener("click", function(e){ var t = e.target.closest && e.target.closest("[data-gd-open]"); if (t) { e.preventDefault(); SG_GUIDE_OPEN(); } });

/* ---------- Finitions ---------- */
(function(){
  /* « 1 créneau coché » (et non « 1 créneaux ») */
  var SLOTS = {fr:function(n){ return n + (n > 1 ? " créneaux cochés" : " créneau coché"); }, nl:function(n){ return n + (n === 1 ? " tijdslot aangevinkt" : " tijdsloten aangevinkt"); },
    en:function(n){ return n + (n === 1 ? " slot ticked" : " slots ticked"); }, de:function(n){ return n + (n === 1 ? " Zeitfenster angehakt" : " Zeitfenster angehakt"); }};
  Object.keys(SLOTS).forEach(function(l){ if (I18N[l]) I18N[l].mySlotsCount = SLOTS[l]; });
  /* Présentation : pendant le test, ne pas annoncer la note de confiance ni les défis (fonctions éteintes) */
  var IN3 = {fr:["Roule en confiance","Mets en favori ceux avec qui tu aimes rouler, évite discrètement les autres. Après chaque sortie, tu peux signaler un souci, anonymement."],
    nl:["Rij met vertrouwen","Zet wie je graag meeneemt bij je favorieten en vermijd anderen discreet. Na elke rit kun je anoniem een probleem melden."],
    en:["Ride with confidence","Favourite the people you like riding with, quietly avoid others. After each ride you can flag a problem, anonymously."],
    de:["Fahr mit Vertrauen","Markiere Leute, mit denen du gern fährst, als Favoriten und meide andere diskret. Nach jeder Ausfahrt kannst du anonym ein Problem melden."]};
  var IN4 = {fr:["Ta semaine et les RDV du coin","Coche tes moments libres dans « Ma semaine » : dès que 3 personnes sont dispos ensemble, le site propose un groupe. Et retrouve les départs habituels du coin."],
    nl:["Je week en de afspraken in de buurt","Vink je vrije momenten aan in « Mijn week »: zodra 3 mensen samen beschikbaar zijn, stelt de site een groep voor. En vind de vaste vertrekken in de buurt."],
    en:["Your week and local meet-ups","Tick your free times in \"My week\": as soon as 3 people are free together, the site suggests a group. And find the regular local departures."],
    de:["Deine Woche und die Treffs in der Nähe","Hake deine freien Zeiten in „Meine Woche“ an: sobald 3 Personen gleichzeitig frei sind, schlägt die Seite eine Gruppe vor. Und finde die festen Starts in der Gegend."]};
  Object.keys(IN3).forEach(function(l){ var t = I18N[l]; if (!t || !t.intro || t.intro.length < 4) return;
    t.intro = t.intro.slice();
    if (!SG_ON("confiance")) t.intro[2] = IN3[l];
    if (!SG_ON("competition")) t.intro[3] = IN4[l]; });
  /* Plus éteint : pas de « Alertes illimitées avec Plus » */
  if (!SG_ON("plus")) Object.keys(I18N).forEach(function(l){ if (I18N[l].alertUnl) I18N[l].alertUnl = ""; });
})();
/* La carte « qu'en penses-tu ? » parle de l'écran où elle est apparue : elle ne suit pas sur la page suivante */
window.addEventListener("hashchange", function(){ var c = document.getElementById("sg-fr"); if (c) c.remove(); });

var _renderGuide = render;
render = function(){ _renderGuide.apply(this, arguments); try { SG_GUIDE_WIRE(); } catch(e) { console.warn("SportsGroup guide", e); } };
