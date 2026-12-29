// ===== Sélecteur de langue : Français, Anglais (traduction soignée) + Toutes les langues =====
// Aucun appel externe n'est fait tant que le visiteur reste en FR ou en EN (Loi 25).
(function () {
  var CLE_LANGUE = "allo-langue";
  var LANGUES_AUTRES = [
    ["es", "Español"],
    ["ar", "العربية"],
    ["zh-CN", "中文 (简体)"],
    ["zh-TW", "中文 (繁體)"],
    ["pt", "Português"],
    ["it", "Italiano"],
    ["de", "Deutsch"],
    ["hi", "हिन्दी"],
    ["pa", "ਪੰਜਾਬੀ"],
    ["ur", "اردو"],
    ["bn", "বাংলা"],
    ["ta", "தமிழ்"],
    ["ru", "Русский"],
    ["uk", "Українська"],
    ["pl", "Polski"],
    ["ro", "Română"],
    ["nl", "Nederlands"],
    ["tr", "Türkçe"],
    ["fa", "فارسی"],
    ["ja", "日本語"],
    ["ko", "한국어"],
    ["vi", "Tiếng Việt"],
    ["tl", "Tagalog"],
    ["ht", "Kreyòl ayisyen"],
    ["el", "Ελληνικά"],
    ["sv", "Svenska"]
  ];

  // Dictionnaire exact FR -> EN pour toutes les pages publiques et l'espace client
  var EN = {
    // Navigation & commun
    "Ouvrir le menu": "Open menu",
    "Toutes les langues": "All languages",
    "Accueil": "Home",
    "Solution": "Solution",
    "Vidéos": "Videos",
    "Forfaits": "Pricing",
    "FAQ": "FAQ",
    "Contact": "Contact",
    "Espace client": "Client Portal",
    "Essai gratuit": "Free Trial",
    "Commencer gratuitement": "Start for free",
    "Places gratuites complètes ce mois-ci": "Free spots are full this month",
    "Voir les forfaits payants, sans engagement en mensuel": "See paid plans, no commitment on monthly",
    "Inscription sans carte, avec un courriel vérifié": "Sign up without a card, with a verified email",
    "Un numéro canadien pour votre entreprise": "A Canadian number for your business",
    "Messages seulement : nom, numéro et raison de l'appel": "Messages only: name, number and reason for the call",
    "3 appels de 3 min 20 s chacun en français (10 min au total)": "3 calls of 3 min 20 s each in French (10 min total)",
    "3 appels gratuits de 3 min 20 s chacun (10 min au total)": "3 free calls of 3 min 20 s each (10 min total)",
    "Chaque message par courriel et dans l'espace client": "Every message by email and in your client area",
    "Messages supprimés après 30 jours": "Messages deleted after 30 days",
    "Pas de rendez-vous, pas de réponses aux questions, pas d'anglais": "No appointments, no answers to questions, no English",
    "Choisir Solo": "Choose Solo",
    "Choisir Essentiel": "Choose Essential",
    "Choisir Pro": "Choose Pro",
    "Choisir Premium": "Choose Premium",
    "Sans engagement en mensuel · annulable en un clic": "No commitment on monthly · cancel in one click",
    "Prix de lancement. Commencez gratuitement, sans carte. Forfaits payants : paiement dès le premier jour, sans engagement en mensuel, annulables en un clic, installation incluse.": "Launch pricing. Start free, no card. Paid plans: billed from day one, no commitment on monthly, cancel in one click, setup included.",
    "2 mois offerts": "2 months free",
    "Aujourd'hui": "Today",
    "Le jour même": "Same day",
    "En tout temps": "Any time",
    "Vous recevez votre numéro et votre réceptionniste répond à vos clients.": "You get your number and your receptionist answers your customers.",
    "Vous annulez en un clic depuis votre espace client.": "Cancel in one click from your client area.",
    "Payez en toute sécurité": "Pay securely",
    "Comment fonctionne le forfait Gratuit ?": "How does the Free plan work?",
    "Votre abonnement est actif. En mensuel, il est sans engagement ; vous le gérez ou l'annulez en un clic depuis votre espace client.": "Your subscription is active. On monthly there is no commitment; manage or cancel it in one click from your client area.",
    "Produit": "Product",
    "Aide": "Help",
    "Confidentialité": "Privacy",
    "Gérer les témoins": "Manage cookies",
    "Conditions d'utilisation": "Terms of Service",
    "Politique de confidentialité": "Privacy Policy",
    "© 2026 Alloreception.ca — Canada ·": "© 2026 Alloreception.ca — Canada ·",
    "Alloreception.ca, Ottawa-Gatineau ·": "Alloreception.ca, Ottawa-Gatineau ·",

    // Bandeau témoins
    "Témoins (cookies)": "Cookies",
    "Le site fonctionne sans témoins. Vous pouvez en accepter deux, séparément.": "This site works without cookies. You can opt in to two, separately.",
    "Statistiques (GoatCounter)": "Analytics (GoatCounter)",
    "Compter les visites pour améliorer le site. Aucune publicité.": "Count visits to improve the site. No advertising.",
    "Publicité (Meta)": "Advertising (Meta)",
    "Le pixel Meta mesure nos annonces Facebook et Instagram et peut vous les montrer à nouveau.": "The Meta Pixel measures our Facebook and Instagram ads and may show them to you again.",
    "Tout refuser": "Decline all",
    "Enregistrer mes choix": "Save my choices",
    "Tout accepter": "Accept all",
    "Ce site n'utilise que ce qui est nécessaire à son fonctionnement. Avec votre accord, nous pourrions mesurer les visites de façon anonyme pour améliorer le site.": "This site only uses cookies essential to its operation. With your consent, we may measure visits anonymously to improve the site.",
    "En savoir plus": "Learn more",
    "Refuser": "Decline",
    "Accepter": "Accept",
    "Gratuit (3 appels de 3 min 20 s, sans carte)": "Free (3 calls of 3 min 20 s, no card)",
    "Solo (mensuel)": "Solo (monthly)",
    "Solo (annuel)": "Solo (annual)",
    "🎄 Temps des Fêtes · Réponse 24/7": "🎄 Holiday Season · Answering 24/7",

    // Menu déroulant (script.js)
    "Présentation": "Overview",
    "Votre réceptionniste virtuelle 24/7": "Your 24/7 virtual receptionist",
    "Comparatif des coûts": "Cost comparison",
    "Une fraction du coût d'un poste": "A fraction of the cost of a hire",
    "Prête en 3 étapes": "Ready in 3 steps",
    "Mise en route en 5 minutes sans technicien": "Up and running in 5 minutes, no technician",
    "Calculateur d'appels manqués": "Missed call calculator",
    "Estimer ce que vous coûtent vos absences": "Estimate what missed calls cost you",
    "Simulateur d'accueil": "Greeting simulator",
    "Écouter votre propre message d'accueil": "Preview your own greeting",
    "Ottawa-Gatineau & Loi 25": "Ottawa-Gatineau & Law 25",
    "Notre mission et protection de vos données": "Our mission and how we protect your data",
    "Avant / Après": "Before / After",
    "Boîte vocale vs réponse immédiate 24/7": "Voicemail vs. instant answers 24/7",
    "Vidéo de présentation": "Overview video",
    "Ce qui est inclus": "What's included",
    "Agenda, rappels SMS, avis Google & Loi 25": "Calendar, SMS reminders, Google reviews & Law 25",
    "Démarrer en 3 étapes": "Get started in 3 steps",
    "Activation rapide sans matériel": "Quick activation, no equipment",
    "Fonctionnement en images": "How it works in pictures",
    "Le parcours d'un appel en 4 étapes": "A call from start to finish in 4 steps",
    "Métiers": "Industries",
    "Garages mécaniques": "Auto repair shops",
    "Rendez-vous, devis et urgences auto": "Appointments, quotes and car emergencies",
    "Cliniques & santé": "Clinics & health care",
    "Accueil patients et rappels anti-absence": "Patient reception and no-show reminders",
    "Plombiers & chantiers": "Plumbers & job sites",
    "Triage d'urgences et prise de messages": "Emergency triage and message taking",
    "Portail Agences": "Agency Portal",
    "Partenaires & marque blanche dès 0 $": "Partners & white label from $0",
    "Les 5 forfaits": "The 5 plans",
    "Gratuit 0 $, Solo 33 $, Essentiel 89 $, Pro 199 $, Premium 399 $": "Free $0, Solo $33, Essential $89, Pro $199, Premium $399",
    "Forfait Gratuit (0 $)": "Free plan ($0)",
    "3 appels gratuits de 3 min 20 s, sans carte": "3 free calls of 3 min 20 s, no card",
    "Options & minutes": "Add-ons & minutes",
    "Dépassement, packs de minutes et partenaires": "Overage, minute packs and partners",
    "Tableau comparatif": "Comparison table",
    "Comparer toutes les fonctions en détail": "Compare every feature in detail",
    "Installation par forfait": "Setup by plan",
    "Guides pas à pas et vidéos": "Step-by-step guides and videos",
    "Questions facturation": "Billing questions",
    "Annulation, changement et dépassement": "Cancelling, switching and overage",
    "Renvoi d'appel": "Call forwarding",
    "Gardez votre numéro actuel en 5 minutes": "Keep your current number in 5 minutes",
    "Ressources": "Resources",
    "Questions fréquentes (FAQ)": "Frequently asked questions (FAQ)",
    "Réponses claires sur nos forfaits et le service": "Clear answers about our plans and service",
    "Sécurité & Loi 25": "Security & Law 25",
    "Données hébergées à Montréal, zéro audio par défaut": "Data hosted in Montréal, no audio by default",
    "Contact & équipe Ottawa": "Contact & Ottawa team",
    "Parler directement à notre équipe": "Talk directly to our team",
    "Mon espace client": "My client portal",
    "Appels, agenda, carnet clients et factures": "Calls, calendar, client list and invoices",
    "Mes réglages & installation": "My settings & setup",
    "Horaires, consignes, Google Agenda et numéro": "Hours, instructions, Google Calendar and number",
    "Accès sécurisé par lien ou mot de passe": "Secure access by link or password",
    "Fermer le menu": "Close menu",

    // Pied de page et bandeau des témoins
    "Agences": "Agencies",
    "En images": "In pictures",
    "App Android (APK)": "Android app (APK)",
    "Réseaux": "Social",
    "ALLO RÉCEPTION, entreprise individuelle enregistrée en Ontario, BIN 1001814814, Ottawa (Ontario)": "ALLO RÉCEPTION, sole proprietorship registered in Ontario, BIN 1001814814, Ottawa, Ontario",
    "Le site fonctionne sans témoins. Vous choisissez si on peut compter les visites et mesurer nos annonces.": "This site works without cookies. You choose whether we can count visits and measure our ads.",
    "Choisir": "Choose",

    // Accueil : haut de page
    "Réceptionniste virtuelle 24/7 à Ottawa-Gatineau | Allo Réception": "24/7 Virtual Receptionist in Ottawa-Gatineau | Allo Réception",
    "Accueil téléphonique 24/7 · Ottawa, Gatineau et partout au Canada": "24/7 phone answering · Ottawa, Gatineau and across Canada",
    "On répond à vos clients": "We answer your customers",
    "Adapter l'exemple à votre métier": "Adapt the example to your industry",
    "Coiffure & Spa": "Hair & Spa",
    "Clinique": "Clinic",
    "Plombier": "Plumber",
    "À Ottawa, Gatineau et partout au Canada, votre ligne reste ouverte 24 h/24, vos rendez-vous se prennent seuls et vous gardez vos soirées.": "In Ottawa, Gatineau and across Canada, your line stays open 24/7, your appointments book themselves and you keep your evenings.",
    "Offre de lancement :": "Launch offer:",
    "6 appels bonus de 2 min pour les 10 premiers clients, jusqu'au 28 février 2027, en échange de vos réponses à 3 questions.": "6 bonus calls of 2 min for the first 10 customers, until February 28, 2027, in exchange for your answers to 3 questions.",
    "En profiter": "Claim the offer",
    "3 appels gratuits de 3 min 20 s, sans carte · Vous gardez votre numéro · Données hébergées à Montréal (Loi 25 · chiffrement ML-KEM / AES-256)": "3 free calls of 3 min 20 s, no card · You keep your number · Data hosted in Montréal (Law 25 · ML-KEM / AES-256 encryption)",
    "Accueil téléphonique · Français": "Phone answering · Bilingual",
    "Réponse immédiate · Prise de rendez-vous": "Instant answer · Appointment booking",
    "🎧 Écoutez Allo en action (1 clic · ~50 s par métier · EN puis FR)": "🎧 Hear Allo in action (1 click · ~50 s per industry · EN then FR)",
    "▶ Clinique": "▶ Clinic",
    "▶ Plombier": "▶ Plumber",
    "Pendant que vous êtes sous une voiture, vos rendez-vous de pneus et d'entretien se réservent seuls 24/7.": "While you're under a car, your tire and maintenance appointments book themselves 24/7.",
    "Accueil téléphonique · Garage": "Phone answering · Garage",
    "Pneus, vidange, urgence mécanique · FR & EN": "Tires, oil changes, breakdowns · FR & EN",
    "Pendant que vous coiffez ou soignez une cliente, vos coupes et colorations se réservent avec acompte par SMS.": "While you're with a client, your cuts and colours get booked, with a deposit by SMS.",
    "Accueil téléphonique · Salon & Spa": "Phone answering · Salon & Spa",
    "Coupes, colorations, rappels SMS · FR & EN": "Cuts, colours, SMS reminders · FR & EN",
    "Vos patients réservent leurs consultations sans attente, avec rappel la veille et confidentialité Loi 25.": "Your patients book their visits without waiting, with a day-before reminder and Law 25 privacy.",
    "Accueil téléphonique · Clinique": "Phone answering · Clinic",
    "Consultations, suivis, multi-praticiens · FR & EN": "Visits, follow-ups, multiple practitioners · FR & EN",
    "Sur le chantier ou la nuit : chaque urgence de fuite vous alerte immédiatement par SMS prioritaire.": "On the job or at night: every leak emergency alerts you right away by priority SMS.",
    "Accueil téléphonique · Plomberie": "Phone answering · Plumbing",
    "Urgences SMS, soumissions, agenda · FR & EN": "SMS emergencies, quotes, calendar · FR & EN",
    "✨ Bonne année": "✨ Happy New Year",
    "🎄 Temps des Fêtes": "🎄 Holiday Season",
    "❤️ Joyeuse Saint-Valentin": "❤️ Happy Valentine's Day",
    "☘️ Joyeuse Saint-Patrick": "☘️ Happy St. Patrick's Day",
    "🌷 Joyeuses Pâques": "🌷 Happy Easter",
    "🍁 Fête du Canada & Saint-Jean": "🍁 Canada Day & Saint-Jean",
    "🍂 Joyeuse Action de grâce": "🍂 Happy Thanksgiving",
    "🎃 Joyeux Halloween · Aucun appel manqué": "🎃 Happy Halloween · Zero missed calls",

    // Accueil : photos du bureau (texte et descriptions d'images)
    "Réceptionniste virtuelle souriante au bureau avec casque": "Smiling virtual receptionist at a desk with a headset",
    "Réceptionniste virtuelle canadienne au bureau avec casque sans fil": "Canadian virtual receptionist at a desk with a wireless headset",
    "Réceptionniste virtuelle souriante accueillant les clients au bureau": "Smiling virtual receptionist welcoming customers at the office",
    "Réceptionniste virtuel canadien souriant au bureau avec casque sans fil": "Smiling Canadian virtual receptionist at a desk with a wireless headset",
    "Réceptionniste virtuelle métisse souriante au bureau avec casque": "Smiling mixed-race virtual receptionist at a desk with a headset",
    "Réceptionniste virtuelle souriante au bureau répondant aux appels 24/7 pour les PME d'Ottawa et Gatineau": "Smiling virtual receptionist at a desk answering calls 24/7 for Ottawa and Gatineau small businesses",
    "Accueil chaleureux · Bureau d'Ottawa": "Warm welcome · Ottawa office",
    "Une voix calme et souriante à chaque sonnerie.": "A calm, smiling voice at every ring.",
    "Accueil bilingue sans attente ni boîte vocale, pendant que vous restez concentré sur votre métier.": "Bilingual answering with no waiting and no voicemail, while you stay focused on your work.",
    "Voir comment ça fonctionne": "See how it works",

    // Accueil : coûts, illustrations, points forts
    "Graphique comparatif · Budget mensuel pour ne rater aucun appel": "Comparison chart · Monthly budget to never miss a call",
    "Un accueil 24 h/24 pour une fraction du coût d'un poste": "24/7 answering for a fraction of the cost of a hire",
    "Jusqu'à 99 % d'économie": "Save up to 99%",
    "3 000 $ et plus / mois": "$3,000+ / month",
    "Alloreception.ca Solo": "Alloreception.ca Solo",
    "Calcul : forfait Solo à 33 $/mois comparé au coût d'une réceptionniste à temps plein, estimé à 3 000 $/mois ou plus. Économie d'environ 99 %.": "Calculation: Solo plan at $33/month compared with the cost of a full-time receptionist, estimated at $3,000/month or more. Savings of about 99%.",
    "Moins cher qu'une seule journée de réception par mois": "Costs less than a single day of reception work per month",
    ", 24 h/24.": ", 24/7.",
    "Le quotidien en un coup d'œil": "Your day at a glance",
    "Pourquoi vos appels vous échappent": "Why calls slip through",
    "AVANT · BOÎTE VOCALE": "BEFORE · VOICEMAIL",
    "3 appels manqués": "3 missed calls",
    "Mains prises · Soir · Samedi": "Hands full · Evening · Saturday",
    "Client parti ailleurs": "Customer lost",
    "AVEC ALLORECEPTION.CA": "WITH ALLORECEPTION.CA",
    "Réponse en < 2 s": "Answers in < 2 s",
    "FR + EN · 24 h/24 · 7 j/7": "FR + EN · 24/7",
    "RDV confirmé": "Booking confirmed",
    "1. APPEL": "1. CALL",
    "Sans attente": "No waiting",
    "2. AGENDA": "2. CALENDAR",
    "Jeu 9 h 30": "Thu 9:30",
    "3. SUIVI": "3. FOLLOW-UP",
    "SMS + Mail": "SMS + Email",
    "Résumé clair": "Clear summary",
    "Fini la boîte vocale": "No more voicemail",
    "Mains prises, soir ou fin de semaine : chaque appel est pris sur-le-champ.": "Hands full, evenings or weekends: every call is answered on the spot.",
    "Tout est réglé automatiquement": "Everything is handled automatically",
    "Rendez-vous réservé, SMS envoyé au client et résumé reçu par courriel.": "Appointment booked, SMS sent to the customer and summary in your inbox.",
    "Mise en route": "Getting started",
    "Points forts Alloreception.ca": "Alloreception.ca highlights",
    "Temps de réponse": "Response time",
    "< 2 secondes, 24/7": "< 2 seconds, 24/7",
    "Plusieurs appels en même temps (dès Essentiel), auto-guérison 24/7 et mémoire client omnicanale (appels + SMS).": "Several calls at once (from Essential), 24/7 self-healing and omnichannel customer memory (calls + SMS).",
    "Québec & Canada": "Quebec & Canada",
    "Bilingue QC & EN": "Bilingual QC & EN",
    "Expressions d'ici comprises naturellement, bascule fluide français ↔ anglais.": "Understands local expressions naturally and switches smoothly between French ↔ English.",
    "Loi 25": "Law 25",
    "Hébergé à Montréal": "Hosted in Montréal",
    "Base de données au Canada, zéro enregistrement audio par défaut.": "Database in Canada, no audio recording by default.",
    "Rentabilité": "Return on investment",
    "Dès 0 $ · 33 $/mois": "From $0 · $33/mo",
    "1 seul rendez-vous sauvé paie déjà tout le mois — sans engagement.": "Just 1 saved appointment pays for the whole month — no commitment.",

    // Accueil : simulateur
    "Essai instantané · 10 secondes": "Instant trial · 10 seconds",
    "Écoutez l'accueil de votre propre entreprise": "Hear your own business's greeting",
    "Entrez le nom de votre commerce : écoutez tout de suite comment votre réceptionniste virtuelle accueillera vos clients en français canadien ou en anglais.": "Enter your business name and hear right away how your virtual receptionist will greet your customers in Canadian French or English.",
    "Nom de votre entreprise": "Your business name",
    "Ex. : Garage Tremblay ou Salon Éclat": "E.g. Tremblay Garage or Éclat Salon",
    "Votre secteur": "Your industry",
    "Garage / Mécanique": "Garage / Auto repair",
    "Salon de coiffure / Beauté": "Hair salon / Beauty",
    "Clinique / Santé / Dentaire": "Clinic / Health / Dental",
    "Plomberie / Chauffage / Artisan": "Plumbing / Heating / Trades",
    "Cabinet / Commerce / PME": "Office / Retail / Small business",
    "Voir mon accueil (FR)": "Preview in French (FR)",
    "Activer gratuitement →": "Activate for free →",
    "APERÇU DE VOTRE RÉCEPTIONNISTE VIRTUELLE": "PREVIEW OF YOUR VIRTUAL RECEPTIONIST",

    // Accueil : mission, équipe, données, fin de page
    "Fait à Ottawa et Gatineau": "Made in Ottawa and Gatineau",
    "Construit ici pour vous rendre vos soirées": "Built here to give you back your evenings",
    "Le mot du fondateur": "A word from the founder",
    "Allo Réception est une petite entreprise d'Ottawa qui accompagne les PME d'Ottawa, de Gatineau et de partout au Canada. Vous pouvez tout faire vous-même en ligne, et si vous préférez, je remplis votre fiche avec vous et on fait un appel test ensemble. Vous gardez mon courriel direct pour la suite.": "Allo Réception is a small Ottawa company that supports small businesses in Ottawa, Gatineau and across Canada. You can do everything yourself online, and if you prefer, I'll fill in your profile with you and we'll make a test call together. You keep my direct email for whatever comes next.",
    "Mon but est simple : que vos clients aient toujours une réponse, et que vous puissiez enfin fermer le téléphone le soir.": "My goal is simple: your customers always get an answer, and you can finally turn off your phone in the evening.",
    "Fondateur et PDG": "Founder and CEO",
    "ALLO RÉCEPTION · Ottawa–Gatineau (Ontario / Québec)": "ALLO RÉCEPTION · Ottawa–Gatineau (Ontario / Quebec)",
    "Une équipe à Ottawa et Gatineau, si besoin": "A team in Ottawa and Gatineau, if you need it",
    "Soirées et fins de semaine libres": "Free evenings and weekends",
    "Posez le téléphone après 18 h, on s'occupe de vos clients.": "Put the phone down after 6 PM, we'll take care of your customers.",
    "Tarif solidaire OSBL": "Non-profit rate",
    "Conditions adaptées pour les organismes communautaires canadiens.": "Adapted terms for Canadian community organizations.",
    "Notre équipe": "Our team",
    "Cofondatrice et responsable du marketing, des finances et de l'administration": "Co-founder and Head of Marketing, Finance and Administration",
    "Cofondateur et directeur de produit": "Co-founder and Director of Product",
    "Cofondateur et directeur des outils internes et de la qualité": "Co-founder and Director of Internal Tools and Quality",
    "Vos données": "Your data",
    "Ce qu'on fait de vos données, sans détour": "What we do with your data, plainly",
    "Base de données à Montréal": "Database in Montréal",
    "Votre fiche, vos appels et vos résumés sont stockés au Canada, à Montréal.": "Your profile, calls and summaries are stored in Canada, in Montréal.",
    "Certains traitements hors Canada": "Some processing outside Canada",
    "La voix, les SMS et l'IA passent par des fournisseurs, surtout aux États-Unis.": "Voice, SMS and AI go through providers, mostly in the United States.",
    "Voir la liste complète": "See the full list",
    "Pas d'audio par défaut": "No audio by default",
    "On garde la transcription 12 mois, puis on l'efface. L'enregistrement audio est une option du forfait Premium.": "We keep the transcript for 12 months, then delete it. Audio recording is an option on the Premium plan.",
    "Ce que disent nos clients": "What our customers say",
    "Prêt à ne plus perdre un seul client ?": "Ready to stop losing customers?",
    "Parler à notre équipe": "Talk to our team",
    "Accès rapide mobile": "Mobile quick access",
    "Gratuit · 3 appels gratuits": "Free · 3 free calls",

    // Forfaits : grille
    "Forfaits & Tarifs dès 33 $/mois + Gratuit | Allo Réception": "Plans & Pricing from $33/month + Free | Allo Réception",
    "Gratuit": "Free",
    "Pour ne plus perdre un message.": "Never lose a message again.",
    "Sans carte bancaire": "No credit card",
    "3 appels gratuits": "3 free calls",
    "de 3 min 20 s chacun (10 min au total)": "of 3 min 20 s each (10 min total)",
    "Inscription avec un courriel vérifié": "Sign up with a verified email",
    "6 appels bonus de 2 min pour les 10 premiers clients, jusqu'au 28 février 2027": "6 bonus calls of 2 min for the first 10 customers, until February 28, 2027",
    "Chaque message par courriel et dans l'espace client (gardé 30 jours)": "Every message by email and in your client portal (kept 30 days)",
    "Pas de rendez-vous ni de réponses aux questions": "No appointments and no answers to questions",
    "Réponse aux appels 24/7 (français canadien/": "24/7 call answering (Canadian/",
    "québécois & anglais)": "Quebec French & English)",
    "Mémoire client inter-appels et résumé par courriel": "Customer memory between calls and email summary",
    "Triage d'urgence avec alerte SMS prioritaire": "Emergency triage with priority SMS alert",
    "Import rapide de documents (PDF, brochure, tarifs)": "Quick document import (PDF, brochure, price list)",
    "Webhook CRM & comptabilité (HubSpot, QuickBooks, Zapier, Make, Slack)": "CRM & accounting webhook (HubSpot, QuickBooks, Zapier, Make, Slack)",
    "Plusieurs appels en même temps, 24/7 (auto-guérison intégrée)": "Several calls at once, 24/7 (built-in self-healing)",
    "Allo Agenda, Carnet Clients & facturation PDF/SMS en 1 clic": "Allo Calendar, Client List & 1-click PDF/SMS invoicing",
    "Mémoire client inter-appels, résumé et analyse de satisfaction": "Customer memory between calls, summary and satisfaction analysis",
    "Triage d'urgence avec alerte SMS prioritaire au propriétaire": "Emergency triage with priority SMS alert to the owner",
    "Webhook CRM & comptabilité (Plannit, Jobber, ProgressionLive, QuickBooks, Zapier)": "CRM & accounting webhook (Plannit, Jobber, ProgressionLive, QuickBooks, Zapier)",
    "Recommandé": "Recommended",
    "Rendez-vous Google Agenda, Outlook/": "Appointments in Google Calendar, Outlook/",
    "Calendly + liste d'attente intelligente": "Calendly + smart waitlist",
    "Rappels anti-no-show auto (24 h & 2 h · répondre 1/2 par SMS) & collecte d'avis Google auto": "Automatic no-show reminders (24 h & 2 h · reply 1/2 by SMS) & automatic Google review requests",
    "Devis photo par MMS, acompte Stripe 1 clic et signature électronique dès l'appel": "Photo quotes by MMS, 1-click Stripe deposit and e-signature right from the call",
    "Transfert des urgences et saisie du nom par texto en cours d'appel": "Emergency transfer and name entry by text during the call",
    "Voix signature exclusive sur mesure (consentement Loi 25)": "Exclusive custom signature voice (Law 25 consent)",
    "Alloreception.ca grandira avec ses prestataires :": "Alloreception.ca grows with the businesses it serves:",
    "vos retours d'expérience guident directement l'évolution de la plateforme pour mieux vous servir. · Français et anglais sur tous les forfaits payants · Gardez votre numéro actuel · Plusieurs appels en même temps dès Essentiel · Parrainage : 100 min offertes chacun · Base de données hébergée à Montréal · Prix en dollars canadiens, taxes en sus.": "your feedback directly guides how the platform evolves to serve you better. · French and English on all paid plans · Keep your current number · Several calls at once from Essential · Referrals: 100 free min each · Database hosted in Montréal · Prices in Canadian dollars, taxes extra.",
    "Un avis sur nos tarifs ? Votez en 30 s →": "Thoughts on our pricing? Vote in 30 s →",

    // Forfaits : options
    "Mensuel · 0,35 $/min": "Monthly · $0.35/min",
    "Annuel · 100 min pour 35 $": "Annual · 100 min for $35",
    "Sans expiration": "Never expires",
    "Détails": "Details",
    "plafond de sécurité à +300 min avec alerte par courriel et SMS.": "safety cap at +300 min with email and SMS alerts.",
    "alerte à 80 % · packs prépayés valides sans limite de temps.": "alert at 80% · prepaid packs with no time limit.",
    "Google Agenda": "Google Calendar",
    "Sur devis": "Custom quote",
    "Messageries 24/7": "24/7 messaging",
    "Demander l'activation →": "Request activation →",
    "Présence en ligne": "Online presence",
    "Site vitrine": "Business website",
    "Fiche Google": "Google Business Profile",
    "Visibilité locale": "Local visibility",
    "Demander un devis →": "Request a quote →",
    "Partenaires": "Partners",
    "Multi-sites & Agences": "Multi-location & Agencies",
    "Succursales": "Branches",
    "Revendeurs & agences": "Resellers & agencies",
    "Tarifs volume CAD": "Volume pricing in CAD",
    "Programme partenaires →": "Partner program →",

    // Forfaits : tableaux comparatifs
    "1 500": "1,500",
    "Service bilingue français-anglais (expressions québécoises et canadiennes)": "Bilingual French-English service (Quebec and Canadian expressions)",
    "Fil client omnicanal unifié (mémoire appels + SMS)": "Unified omnichannel customer thread (call + SMS memory)",
    "Import rapide de documents (PDF, brochure), site web & consignes en langage naturel": "Quick import of documents (PDF, brochure), website & plain-language instructions",
    "Bouton d'appel direct, bulle web flottante (Appel + SMS) & code QR imprimable": "Direct call button, floating web bubble (Call + SMS) & printable QR code",
    "Auto-guérison 24/7 et bascules de secours automatiques": "24/7 self-healing and automatic failover",
    "Agenda natif Allo Réception, Carnet Clients (Mini-CRM) & facturation 1 clic dès la fin du RDV": "Built-in Allo Réception calendar, Client List (mini-CRM) & 1-click invoicing right after the appointment",
    "Prise de rendez-vous Google Agenda (multi-employés) + lien Outlook / Calendly / Jane App par SMS": "Google Calendar booking (multiple employees) + Outlook / Calendly / Jane App link by SMS",
    "Confirmation par SMS, rappel la veille & appels sortants vocaux de confirmation": "SMS confirmation, day-before reminder & outbound voice confirmation calls",
    "Envoi de lien de signature électronique / devis par SMS après appel": "E-signature / quote link sent by SMS after the call",
    "Envoi de lien d'acompte / paiement Stripe par SMS après rendez-vous": "Stripe deposit / payment link sent by SMS after booking",
    "Liste d'attente intelligente & relance proactive des clients inactifs par SMS": "Smart waitlist & proactive SMS follow-up with inactive customers",
    "Suivi d'avis client automatique par SMS après un appel positif": "Automatic review request by SMS after a positive call",
    "Urgences transférées tout de suite à la bonne personne": "Emergencies transferred right away to the right person",
    "Connecteurs CRM & logiciels métiers canadiens (Plannit, Jobber, ProgressionLive, ServiceTitan, Square, Jane App, HubSpot, QuickBooks, Zapier, Make)": "CRM connectors & Canadian industry software (Plannit, Jobber, ProgressionLive, ServiceTitan, Square, Jane App, HubSpot, QuickBooks, Zapier, Make)",
    "Voix signature exclusive sur mesure pour votre marque (Loi 25)": "Exclusive custom signature voice for your brand (Law 25)",
    "WhatsApp Business & Messenger (réponses automatiques sur votre Page / numéro)": "WhatsApp Business & Messenger (automatic replies on your Page / number)",
    "Sur mesure": "Custom",
    "Pourquoi choisir Alloreception.ca plutôt qu'un outil américain ou un CRM lourd ?": "Why choose Alloreception.ca over an American tool or a heavy CRM?",
    "Critère clé pour une PME au Canada": "Key criteria for a small business in Canada",
    "Outils US génériques": "Generic US tools",
    "Suites CRM / chantier": "CRM / job-site suites",
    "Prix transparents en $ CAD (sans contrat annuel forcé)": "Transparent pricing in CAD (no forced annual contract)",
    "✓ Dès 0 $ puis 33 $/mois": "✓ From $0, then $33/mo",
    "Souvent en $ USD": "Often in USD",
    "99 $ à 250 $+ / mois": "$99 to $250+ / month",
    "Garder vos logiciels actuels (zéro migration forcée)": "Keep your current software (no forced migration)",
    "✓ En 5 minutes": "✓ In 5 minutes",
    "Partiel": "Partial",
    "✗ Migration obligatoire": "✗ Migration required",
    "Données au Canada (Montréal) & conformité Loi 25 native": "Data in Canada (Montréal) & built-in Law 25 compliance",
    "✓ Zéro audio par défaut": "✓ No audio by default",
    "✗ Serveurs US, audio par défaut": "✗ US servers, audio by default",
    "Variable": "Varies",
    "Vrai français québécois/canadien + bilingue FR/EN": "Real Quebec/Canadian French + bilingual FR/EN",
    "✓ Calibré pour ici": "✓ Tuned for here",
    "Français générique": "Generic French",
    "Plusieurs appels en même temps": "Several calls at once",
    "✓ Dès Essentiel": "✓ From Essential",
    "Selon le fournisseur": "Depends on the provider",
    "Acompte Stripe, signature devis SMS, liste d'attente & relances": "Stripe deposit, SMS quote signing, waitlist & follow-ups",
    "✓ Tout inclus (Pro/Premium)": "✓ All included (Pro/Premium)",
    "✗ Non intégré": "✗ Not built in",
    "Options payantes": "Paid add-ons",
    "Accompagnement humain local (Ottawa) & installation incluse": "Local human support (Ottawa) & setup included",
    "✓ Inclus": "✓ Included",
    "Libre-service en anglais": "Self-service in English",
    "Frais d'installation": "Setup fees",

    // Forfaits : installation par forfait
    "Installation guidée pas à pas": "Step-by-step guided setup",
    "Comment se passe l'installation selon votre forfait ?": "How does setup work for your plan?",
    "À chaque clic, un guide intégré vous indique exactement l'étape suivante jusqu'à l'activation de votre numéro canadien.": "At every click, a built-in guide shows you exactly what comes next until your Canadian number is active.",
    "— 4 étapes (~3 minutes, sans carte bancaire)": "— 4 steps (~3 minutes, no credit card)",
    "Votre navigateur ne supporte pas la vidéo HTML5.": "Your browser does not support HTML5 video.",
    "Inscription (ici) :": "Sign-up (here):",
    "cliquez sur « Commencer gratuitement », entrez le nom de votre entreprise et votre courriel, puis cliquez sur « Recevoir mon lien par courriel ».": "click “Start for free”, enter your business name and email, then click “Email me my link”.",
    "Confirmation courriel :": "Email confirmation:",
    "ouvrez le lien reçu dans votre boîte (pensez aux indésirables) pour accéder à votre page d'installation.": "open the link sent to your inbox (check your spam folder) to reach your setup page.",
    "Infos & code SMS :": "Info & SMS code:",
    "choisissez un des 13 modèles métiers (ou remplissez vos horaires), choisissez votre mot de passe, puis confirmez votre numéro actuel avec un code à 6 chiffres (SMS ou appel).": "pick one of the 13 industry templates (or fill in your hours), choose your password, then confirm your current number with a 6-digit code (SMS or call).",
    "Votre numéro activé :": "Your number activated:",
    "cliquez sur « Enregistrer et activer ma réceptionniste » → votre numéro canadien est créé en ~10 secondes (3 appels de 3 min 20 s en français) et le guide de renvoi d'appel s'ouvre dans votre Espace client.": "click “Save & activate my receptionist” → your Canadian number is created in ~10 seconds (3 calls of 3 min 20 s in French) and the call forwarding guide opens in your Client Portal.",
    "Forfait Solo (33 $/mois)": "Solo plan ($33/month)",
    "— 4 étapes (~4 minutes, bilingue FR/EN)": "— 4 steps (~4 minutes, bilingual FR/EN)",
    "Paiement sécurisé :": "Secure payment:",
    "cliquez sur « Choisir Solo » (mensuel sans engagement ou annuel avec 2 mois offerts) et validez via Stripe.": "click “Choose Solo” (monthly with no commitment, or annual with 2 months free) and confirm through Stripe.",
    "Lien d'accès :": "Access link:",
    "ouvrez le lien reçu par courriel immédiatement après le paiement.": "open the link emailed to you right after payment.",
    "Configuration rapide :": "Quick configuration:",
    "cliquez sur 1 des 13 modèles métiers ou importez votre PDF / site web pour pré-remplir vos horaires, tarifs, consignes d'urgence SMS et Webhook CRM (Plannit, Jobber, HubSpot, QuickBooks…).": "click 1 of the 13 industry templates or import your PDF / website to pre-fill your hours, prices, SMS emergency instructions and CRM webhook (Plannit, Jobber, HubSpot, QuickBooks…).",
    "Mise en ligne :": "Going live:",
    "cliquez sur « Enregistrer et activer » → votre numéro canadien s'active aussitôt (75 min/mois, FR/EN 24/7) avec le guide de renvoi d'appel sur votre ligne actuelle.": "click “Save & activate” → your Canadian number goes live right away (75 min/month, FR/EN 24/7) with the call forwarding guide for your current line.",
    "Forfait Essentiel (89 $/mois)": "Essential plan ($89/month)",
    "— 4 étapes (~5 minutes, plusieurs appels en même temps)": "— 4 steps (~5 minutes, several calls at once)",
    "choisissez Essentiel (mensuel ou annuel) via Stripe.": "choose Essential (monthly or annual) through Stripe.",
    "cliquez sur le lien reçu par courriel pour ouvrir l'installation guidée.": "click the link emailed to you to open the guided setup.",
    "Personnalisation complète :": "Full customization:",
    "importez vos tarifs/PDF, activez les alertes SMS d'urgence vers le propriétaire, configurez votre Webhook CRM et ajoutez vos règles en langage naturel.": "import your price list/PDF, turn on emergency SMS alerts to the owner, set up your CRM webhook and add your rules in plain language.",
    "Activation immédiate :": "Immediate activation:",
    "cliquez sur « Enregistrer et activer » → votre numéro canadien est prêt (300 min/mois, plusieurs appels en même temps, mémoire client et analyse de satisfaction).": "click “Save & activate” → your Canadian number is ready (300 min/month, several calls at once, customer memory and satisfaction analysis).",
    "Forfait Pro (199 $/mois)": "Pro plan ($199/month)",
    "— 5 étapes (~6 minutes, Google Agenda + SMS + Stripe)": "— 5 steps (~6 minutes, Google Calendar + SMS + Stripe)",
    "choisissez Pro via Stripe et ouvrez le lien d'installation reçu par courriel.": "choose Pro through Stripe and open the setup link emailed to you.",
    "Profil métier :": "Industry profile:",
    "pré-remplissez vos horaires, tarifs et consignes en 1 clic (modèle métier ou PDF/site web).": "pre-fill your hours, prices and instructions in 1 click (industry template or PDF/website).",
    "Connexion Google Agenda :": "Google Calendar connection:",
    "cliquez sur « Connecter mon Google Agenda » (et ajoutez vos agendas multi-employés si vous avez une équipe).": "click “Connect my Google Calendar” (and add your employees' calendars if you have a team).",
    "Options conversion SMS :": "SMS conversion options:",
    "cochez les SMS de confirmation/rappel, collez votre lien d'acompte Stripe et votre lien de devis/signature électronique si souhaité, et activez le transfert d'urgence.": "check the confirmation/reminder SMS boxes, paste your Stripe deposit link and your quote/e-signature link if you want them, and turn on emergency transfer.",
    "Activation & renvoi d'appel :": "Activation & call forwarding:",
    "cliquez sur « Enregistrer et activer » → votre numéro canadien (700 min/mois) prend vos rendez-vous, gère la liste d'attente, les relances et les avis clients 24/7.": "click “Save & activate” → your Canadian number (700 min/month) books your appointments and handles the waitlist, follow-ups and customer reviews 24/7.",
    "Forfait Premium (399 $/mois)": "Premium plan ($399/month)",
    "— 5 étapes + accompagnement dédié depuis Ottawa": "— 5 steps + dedicated support from Ottawa",
    "Paiement sécurisé & accès :": "Secure payment & access:",
    "choisissez Premium via Stripe et ouvrez votre lien d'installation.": "choose Premium through Stripe and open your setup link.",
    "Configuration Pro complète :": "Full Pro configuration:",
    "horaires, tarifs, Google Agenda multi-employés, SMS, Stripe, devis et connecteurs CRM.": "hours, prices, multi-employee Google Calendar, SMS, Stripe, quotes and CRM connectors.",
    "Options Premium :": "Premium options:",
    "activez si désiré l'enregistrement audio (annonce Loi 25 automatique), le routage prioritaire par équipe et votre voix signature sur mesure.": "if you wish, turn on audio recording (automatic Law 25 notice), priority routing by team and your custom signature voice.",
    "Validation accompagnée :": "Guided validation:",
    "notre équipe basée à Ottawa vérifie avec vous vos règles et vos tests d'appels.": "our Ottawa-based team checks your rules and test calls with you.",
    "votre ligne (1 500 min/mois, meilleur tarif/minute) répond à tous vos appels et urgences 24/7.": "your line (1,500 min/month, best rate per minute) answers all your calls and emergencies 24/7.",

    // Forfaits : questions et fin de page
    "Votre réceptionniste prend vos 3 premiers appels de 3 min 20 s chacun (10 min au total, en français), sans carte bancaire.": "Your receptionist takes your first 3 calls of 3 min 20 s each (10 min total, in French), no credit card.",
    "Offre spéciale : 6 appels bonus de 2 min pour les 10 premiers clients, jusqu'au 28 février 2027 (après vos 3 premiers appels, en échange de vos réponses à 3 questions courtes, valables 15 jours maximum).": "Special offer: 6 bonus calls of 2 min for the first 10 customers, until February 28, 2027 (after your first 3 calls, in exchange for your answers to 3 short questions, valid for 15 days maximum).",
    "Quand vous êtes prêt, vous passez au forfait payant de votre choix : le paiement commence ce jour-là, sans engagement en mensuel.": "When you're ready, you move to the paid plan of your choice: billing starts that day, with no commitment on monthly plans.",
    "Un seul compte Gratuit par entreprise.": "Only one Free account per business.",
    "Un besoin particulier ou plusieurs succursales ?": "Special needs or multiple locations?",
    "Portail Agence & Marque Blanche": "Agency & White Label Portal",

    // Forfaits : fenêtre de paiement (paiement.js)
    "Étape 1 · Paiement sécurisé (ici)": "Step 1 · Secure payment (here)",
    "Étape 2 · Lien reçu par courriel": "Step 2 · Link sent by email",
    "Juste après le paiement, vous recevez un courriel pour accéder à votre page d'installation.": "Right after payment, you get an email with access to your setup page.",
    "Étape 3 · Infos (2 min) → Votre numéro activé": "Step 3 · Info (2 min) → Your number activated",
    "Vous remplissez vos horaires/services et votre numéro canadien s'active aussitôt. Annulable en 1 clic.": "You fill in your hours/services and your Canadian number goes live right away. Cancel in 1 click.",
    "✓ Sans engagement en mensuel · ✓ Annulable en un clic · ✓ Paiement sécurisé par Stripe": "✓ No commitment on monthly · ✓ Cancel in one click · ✓ Secure payment by Stripe",
    "Vous serez redirigé vers la page sécurisée de Stripe pour entrer votre carte. Le premier paiement est prélevé aujourd'hui.": "You will be redirected to Stripe's secure page to enter your card. The first payment is charged today.",
    "Paiement chiffré · Visa · Mastercard · Amex · Apple Pay · Google Pay": "Encrypted payment · Visa · Mastercard · Amex · Apple Pay · Google Pay",
    "Chargement du paiement sécurisé…": "Loading secure checkout…",

    // Forfaits : inscription gratuite (gratuit.js)
    "Forfait Gratuit · sans carte": "Free plan · no card",
    "Commencez gratuitement": "Start for free",
    "Maintenant :": "Now:",
    "entrez votre nom d'entreprise et votre courriel ci-dessous.": "enter your business name and email below.",
    "Étape 2 :": "Step 2:",
    "ouvrez le lien de confirmation envoyé dans votre boîte courriel.": "open the confirmation link sent to your inbox.",
    "Étape 3 :": "Step 3:",
    "remplissez vos horaires, choisissez votre mot de passe et confirmez votre numéro par SMS/appel.": "fill in your hours, choose your password and confirm your number by SMS/call.",
    "Étape 4 :": "Step 4:",
    "cliquez sur « Activer » → votre numéro canadien Allo Réception s'affiche immédiatement !": "click “Activate” → your Canadian Allo Réception number appears right away!",
    "6 appels bonus de 2 min": "6 bonus calls of 2 min",
    "pour les 10 premiers clients, jusqu'au 28 février 2027 : après vos 3 premiers appels, répondez à 3 questions courtes.": "for the first 10 customers, until February 28, 2027: after your first 3 calls, answer 3 short questions.",
    "Recevoir mon lien par courriel": "Email me my link",
    "Prochaine étape après ce clic : nous envoyons votre lien d'accès par courriel (pensez à vérifier vos indésirables).": "Next step after this click: we email you your access link (remember to check your spam folder).",
    "✓ C'est parti ! Vérifiez vos courriels": "✓ You're on your way! Check your email",
    "Lien envoyé à :": "Link sent to:",
    "Cliquez sur le lien reçu (pensez à vérifier vos courriels indésirables / spam) pour choisir votre mot de passe et obtenir votre numéro.": "Click the link you received (remember to check your junk / spam folder) to choose your password and get your number.",
    "Corriger mon courriel": "Fix my email",
    "Forfait Gratuit : 3 appels gratuits de 3 min 20 s chacun (10 minutes au total, sans renouvellement), en français.": "Free plan: 3 free calls of 3 min 20 s each (10 minutes total, no renewal), in French.",
    "6 appels bonus de 2 min pour les 10 premiers clients, jusqu'au 28 février 2027 (après vos 3 premiers appels, en échange de vos réponses à 3 questions courtes, valables 15 jours maximum).": "6 bonus calls of 2 min for the first 10 customers, until February 28, 2027 (after your first 3 calls, in exchange for your answers to 3 short questions, valid for 15 days maximum).",
    "Les messages sont supprimés après 30 jours. Le numéro est libéré 15 jours après l'utilisation des appels inclus, sauf si vous passez au payant (vous êtes averti 3 jours avant). Places limitées : 5 nouveaux comptes gratuits par mois.": "Messages are deleted after 30 days. The number is released 15 days after the included calls are used, unless you move to a paid plan (you are notified 3 days before). Limited spots: 5 new free accounts per month.",
    "Envoi du lien en cours…": "Sending your link…",
    "Veuillez compléter la vérification anti-robot avant d'envoyer.": "Please complete the anti-robot check before sending.",
    "La vérification anti-robot ne s'est pas chargée. Rechargez la page, puis réessayez.": "The anti-robot check did not load. Reload the page, then try again.",
    "L'inscription n'a pas pu être faite. Réessayez dans quelques minutes.": "Sign-up could not be completed. Please try again in a few minutes.",

    // Titres des pages
    "Alloreception.ca — Réceptionniste virtuelle partout au Canada": "Alloreception.ca — Virtual Receptionist Across Canada",
    "La solution — Alloreception.ca": "The Solution — Alloreception.ca",
    "Vidéos — Alloreception.ca": "Videos — Alloreception.ca",
    "Forfaits — Alloreception.ca": "Pricing — Alloreception.ca",
    "Questions fréquentes — Alloreception.ca": "FAQ — Alloreception.ca",
    "Contact — Alloreception.ca": "Contact — Alloreception.ca",
    "Merci ! — Alloreception.ca": "Thank You! — Alloreception.ca",
    "Connexion — Alloreception.ca": "Sign In — Alloreception.ca",
    "Installation — Alloreception.ca": "Setup — Alloreception.ca",
    "Mon espace — Alloreception.ca": "My Account — Alloreception.ca",
    "Conditions d'utilisation — Alloreception.ca": "Terms of Service — Alloreception.ca",
    "Politique de confidentialité — Alloreception.ca": "Privacy Policy — Alloreception.ca",

    // Page d'accueil (index.html)
    "Réceptionniste virtuelle · Partout au Canada": "Virtual Receptionist · Across Canada",
    "Ne perdez plus jamais": "Never miss",
    "un appel.": "a call again.",
    "Votre réceptionniste répond": "Your receptionist answers",
    "le soir": "in the evening",
    "Elle répond à vos clients 24 h sur 24, note leurs demandes de rendez-vous et vous envoie un résumé par courriel.": "She answers your customers 24/7, takes down appointment requests, and emails you a summary after every call.",
    "Français et anglais sur tous les forfaits payants · Gardez votre numéro actuel · Plusieurs appels en même temps · Base de données hébergée à Montréal · Prix en dollars canadiens, taxes en sus.": "French and English on all paid plans · Keep your current number · Several calls at the same time · Database hosted in Montréal · Prices in Canadian dollars, taxes extra.",
    "Tester la réceptionniste : +1 782 223-3839": "Test the receptionist live: +1 782 223-3839",
    "Voir une démo ▶": "Watch a demo ▶",
    "Exemple d'appel répondu par Alloreception.ca": "Sample call answered by Alloreception.ca",
    "Exemple d'appel": "Sample call",
    "En direct ·": "Live ·",
    "Allo · Français": "Allo · Bilingual",
    "Client": "Caller",
    "Bonjour, j'ai une crevaison. Vous êtes ouverts demain ?": "Hi, I have a flat tire. Are you open tomorrow?",
    "Oui, dès 8 h. Je note votre demande pour 8 h 30, le garage vous confirme rapidement.": "Yes, starting at 8 AM. I've noted your request for 8:30 AM—the shop will confirm shortly.",
    "Parfait, merci !": "Great, thank you!",
    "Résultat": "Result",
    "✓ Demande de RDV demain 8 h 30 notée · résumé envoyé par courriel": "✓ Appointment request for tomorrow 8:30 AM noted · summary emailed",
    "24 h/24": "24/7",
    "7 jours sur 7, fériés aussi": "7 days a week, holidays too",
    "FR + EN": "FR + EN",
    "Résumé": "Summary",
    "Après chaque appel": "After every call",
    "Pour qui": "Who it's for",
    "Garages": "Auto shops",
    "Mécanique": "Mechanics",
    "Pneus": "Tire shops",
    "Carrosserie": "Body shops",
    "Cliniques": "Clinics",
    "Dentistes": "Dentists",
    "Salons": "Salons",
    "Esthétique": "Aesthetics",
    "Plombiers": "Plumbers",
    "Électriciens": "Electricians",
    "Entrepreneurs": "Contractors",
    "PME": "Small Businesses",
    "Coût par mois · Ce que vous payez pour ne rater aucun appel": "Monthly cost · What you pay to never miss a call",
    "Réceptionniste à temps plein": "Full-time receptionist",
    "3 000 $ et plus (salaire)": "$3,000+ (salary)",
    "Alloreception.ca Premium": "Alloreception.ca Premium",
    "Alloreception.ca Pro": "Alloreception.ca Pro",
    "Alloreception.ca Essentiel": "Alloreception.ca Essential",
    "Jusqu'à 15 fois moins cher": "Up to 15x less expensive",
    "qu'une réceptionniste, et disponible la nuit et la fin de semaine.": "than a full-time receptionist, and available nights and weekends.",
    "Le problème": "The problem",
    "Vos problèmes, on les connaît": "We know your daily challenges",
    "Vous êtes sous une voiture quand le téléphone sonne.": "You're under a car when the phone rings.",
    "Le client tombe sur la boîte vocale… et appelle un autre garage.": "The caller hits voicemail… and calls another shop.",
    "Vos clients appellent le soir et la fin de semaine.": "Your customers call in the evening and on weekends.",
    "Une crevaison n'attend pas lundi matin.": "A flat tire doesn't wait until Monday morning.",
    "Vous êtes dérangé toute la journée.": "You get interrupted all day long.",
    "Chaque appel coupe votre travail.": "Every phone call breaks your focus.",
    "Vous perdez des clients anglophones.": "You lose English-speaking customers.",
    "Ou des francophones, selon qui répond.": "Or French-speaking ones, depending on who answers.",
    "Démonstration": "Live demo",
    "Chaque appel se termine avec le travail déjà fait.": "Every call ends with the work already done.",
    "Exemples d'appels": "Call examples",
    "Rendez-vous": "Appointments",
    "Heures et prix": "Hours & pricing",
    "En anglais": "In English",
    "Le soir": "Evening",
    "Exemple": "Example",
    "Appel entrant": "Incoming call",
    "En direct": "Live",
    "Fait automatiquement": "Done automatically",
    "Comment ça marche": "How it works",
    "Prêt en 3 étapes": "Ready in 3 steps",
    "On discute": "We chat",
    "Vous nous donnez vos heures, vos prix et vos services. 15 minutes suffisent.": "You share your hours, prices, and services. 15 minutes is all it takes.",
    "On configure": "We configure",
    "Nous préparons votre réceptionniste pour vous.": "We set up your virtual receptionist for you.",
    "Elle répond": "She answers",
    "Vous recevez un résumé de chaque appel.": "You receive a summary after every call.",
    "Calculateur": "Calculator",
    "Combien vous coûtent vos appels manqués ?": "How much are missed calls costing you?",
    "Appels manqués par semaine": "Missed calls per week",
    "Valeur moyenne d'un client ($)": "Average customer value ($)",
    "Hypothèse : 1 appel manqué sur 3 aurait donné un client. Un mois compte 4,3 semaines.": "Assumption: 1 in 3 missed calls would have become a customer. One month = 4.3 weeks.",
    "Revenus perdus chaque mois": "Revenue lost every month",
    "Forfait Pro :": "Pro Plan:",
    "399 $/mois": "$399/mo",
    "199 $/mois": "$199/mo",
    ", soit environ": ", which is about",
    "22 fois moins": "22x less",
    "Récupérer ces appels": "Recover those calls",
    "Moins cher qu'une seule journée de réceptionniste par semaine": "Costs less than a single day of a receptionist per week",
    "dès 166 $/mois": "from $166/mo",
    "dès 333 $/mois": "from $333/mo",
    "Prix en facturation annuelle : 2 mois gratuits, installation incluse.": "Annual billing pricing: 2 months free, setup included.",
    "Comparer les forfaits →": "Compare plans →",

    // Solution & Vidéos
    "Une réceptionniste qui ne prend jamais de pause": "A receptionist who never takes a break",
    "Répond à tous les appels": "Answers every call",
    "Jour, nuit, fins de semaine et jours fériés.": "Day, night, weekends, and statutory holidays.",
    "Renseigne vos clients": "Informs your callers",
    "Heures, adresse, prix, services : elle connaît votre entreprise par cœur.": "Hours, address, prices, services: she knows your business by heart.",
    "Note les demandes de rendez-vous": "Notes appointment requests",
    "Le service, le jour et l'heure souhaités vous sont envoyés par courriel. Vous confirmez au client.": "The requested service, day, and time are emailed to you. You confirm with the customer.",
    "Vous envoie un résumé": "Emails you a summary",
    "Qui a appelé, pourquoi, et ce qui a été fait. Par courriel.": "Who called, why, and what was handled—sent straight to your inbox.",
    "Elle répond dans la langue du client, en français ou en anglais.": "She answers in the caller's language, in French or English.",
    "Historique de vos appels": "Call history",
    "Dans votre espace client : chaque appel, sa durée, son résumé et vos minutes du mois.": "In your client portal: every call, its duration, its summary, and your monthly minutes.",
    "Voyez ce que ça change.": "See the difference it makes.",
    "Des appels répondus, des demandes de rendez-vous notées, et un garagiste qui travaille en paix.": "Calls answered, appointment requests noted, and a shop owner working in peace.",

    // Forfaits (forfaits.html)
    "Des prix simples, sans surprise": "Simple, transparent pricing",
    "Période de facturation": "Billing cycle",
    "Mensuel": "Monthly",
    "Annuel": "Annual",
    "2 mois gratuits": "2 months free",
    "Essentiel": "Essential",
    "Pour ne plus rater d'appel.": "Never miss a call again.",
    "/mois": "/mo",
    "Facturé chaque mois": "Billed monthly",
    "Facturé 330 $ par an · 2 mois offerts": "Billed $330/year · 2 months free",
    "Facturé 890 $ par an · 2 mois offerts": "Billed $890/year · 2 months free",
    "Facturé 1 990 $ par an · 2 mois offerts": "Billed $1,990/year · 2 months free",
    "Facturé 3 990 $ par an · 2 mois offerts": "Billed $3,990/year · 2 months free",
    "/an": "/yr",
    "Solo": "Solo",
    "Pour les petits volumes d'appels.": "For low call volumes.",
    "75 minutes": "75 minutes",
    "300 minutes": "300 minutes",
    "700 minutes": "700 minutes",
    "1 500 minutes": "1,500 minutes",
    "Idéal pour un travailleur autonome": "Ideal for self-employed professionals",
    "Le meilleur prix par minute (environ 0,27 $)": "Lowest cost per minute (about $0.27)",
    "33 $": "$33",
    "89 $": "$89",
    "330 $": "$330",
    "890 $": "$890",
    "1 990 $": "$1,990",
    "3 990 $": "$3,990",
    "200 minutes": "200 minutes",
    "d'appel incluses par mois": "of calls included per month",
    "Carte demandée · 0 $ aujourd'hui": "Card required · $0 today",
    "Une question avant ? Écrivez-nous →": "Have a question first? Write to us →",
    "Réponse aux appels 24/7": "24/7 call answering",
    "Infos sur votre entreprise": "Answers about your business",
    "Résumé des appels par courriel": "Call summaries by email",
    "Le plus populaire": "Most popular",
    "Pro": "Pro",
    "Pour ne manquer aucune demande de rendez-vous.": "Never miss an appointment request.",
    "Facturé 3 990 $ par an · 2 mois gratuits": "Billed $3,990/year · 2 months free",
    "500 minutes": "500 minutes",
    "Tout l'Essentiel": "Everything in Essential",
    "Demandes de rendez-vous notées et envoyées par courriel": "Appointment requests noted and emailed",
    "Bilingue français-anglais": "Bilingual French & English",
    "Premium": "Premium",
    "Pour les entreprises occupées.": "Built for busy businesses.",
    "Facturé 6 990 $ par an · 2 mois gratuits": "Billed $6,990/year · 2 months free",
    "1 000 minutes": "1,000 minutes",
    "Tout le Pro": "Everything in Pro",
    "Le meilleur prix par minute (0,70 $)": "Lowest cost per minute ($0.70)",
    "En vous abonnant, vous acceptez nos": "By subscribing, you agree to our",
    "conditions d'utilisation": "Terms of Service",
    "et notre": "and our",
    "politique de confidentialité": "Privacy Policy",
    "Prix en dollars canadiens, taxes en sus. Sans contrat en mensuel, annulable en tout temps.": "Prices in Canadian dollars, plus applicable taxes. Monthly plans have no contract—cancel anytime.",
    "Options": "Add-ons",
    "Ajoutez seulement ce dont vous avez besoin": "Add only what you need",
    "Minutes supplémentaires": "Extra minutes",
    "Mensuel : 0,35 $ la minute en plus. Annuel : pack de 100 minutes pour 35 $. Votre réceptionniste ne s'arrête jamais de répondre.": "Monthly: $0.35 per extra minute. Annual: 100-minute pack for $35. Your receptionist never stops answering.",
    "Comment ça marche ?": "How does it work?",
    "Mensuel :": "Monthly:",
    "les minutes en plus sont ajoutées à votre prochaine facture.": "extra minutes are added to your next invoice.",
    "Annuel :": "Annual:",
    "un courriel vous prévient à 80 % de vos minutes. Vous ajoutez un pack en un clic, et il n'expire jamais.": "you get an email alert at 80% usage. Add a 100-minute pack in one click—unused pack minutes never expire.",
    "Toutes les minutes épuisées :": "When all minutes are used:",
    "votre réceptionniste prend les messages (nom, numéro, raison de l'appel) jusqu'au mois suivant ou jusqu'à l'ajout d'un pack.": "your receptionist still takes messages (name, number, reason for calling) until next month or until you add a pack.",
    "Vous dépassez souvent ? Le forfait supérieur devient plus avantageux.": "Going over often? Upgrading to the next plan saves you more.",
    "Plusieurs succursales ?": "Multiple locations?",
    "Écrivez-nous": "Write to us",
    ": on prépare une offre sur mesure.": ": we'll put together a custom quote.",
    "Comparer les forfaits en détail": "Compare plans in detail",
    "Glissez le tableau pour voir toutes les colonnes": "Swipe the table to see every column",
    "Fonction": "Feature",
    "Minutes d'appel incluses par mois": "Call minutes included per month",
    "Informations sur votre entreprise (heures, prix, adresse)": "Your business info (hours, pricing, address)",
    "Résumé de chaque appel par courriel": "Email summary after every call",
    "Service bilingue français-anglais": "Bilingual French & English service",
    "Prix par minute incluse": "Cost per included minute",
    "1,00 $": "$1.00",
    "0,80 $": "$0.80",
    "0,70 $": "$0.70",
    "199 $": "$199",
    "399 $": "$399",
    "699 $": "$699",
    "166 $": "$166",
    "333 $": "$333",
    "300 $": "$300",
    "4 300 $": "$4,300",
    "22 fois moins": "22x less",
    "moins que vos pertes": "less than your losses",
    "Réponses adaptées à vos consignes": "Answers tailored to your instructions",
    "Minutes en plus et succursales : voir": "Extra minutes & locations: see",
    ". Installation incluse partout.": ". Setup included on all plans.",
    "Questions sur la facturation": "Billing questions",
    "Puis-je changer de forfait ?": "Can I switch plans?",
    "Oui, à tout moment. La différence de prix est facturée tout de suite, au prorata.": "Yes, anytime. The price difference is prorated right away.",
    "Mensuel ou annuel ? Puis-je annuler ?": "Monthly or annual? Can I cancel?",
    "sans contrat, annulable en tout temps et sans frais.": "no contract, cancel anytime at no fee.",
    "vous payez 10 mois et profitez de 12 (2 mois gratuits). L'abonnement est payé d'avance pour 12 mois. Annulé dans les 30 jours suivant le premier paiement, il est remboursé au prorata des jours non utilisés.": "pay for 10 months and get 12 (2 months free). Annual plans are billed upfront for 12 months. Cancelled within 30 days of first payment, unused days are refunded prorata.",
    "Que se passe-t-il si je dépasse mes minutes ?": "What happens if I go over my minutes?",
    "Au mensuel, votre réceptionniste continue de répondre jusqu'à 300 minutes de plus, à 0,35 $ par minute. Ensuite, les appels sont mis en pause, ou transférés à votre numéro si vous avez activé le transfert, jusqu'à l'ajout d'un pack de minutes ou au mois suivant. À l'annuel, elle prend seulement les messages. Prix et détails :": "On a monthly plan, your receptionist keeps answering for up to 300 extra minutes, at $0.35 per minute. After that, calls are paused, or transferred to your number if you turned on call transfer, until you add a minute pack or the next month begins. On an annual plan, she only takes messages. Pricing and details:",
    "Calculer mes appels manqués": "Calculate my missed calls",
    "Fermer": "Close",
    "Aujourd'hui · 0 $": "Today · $0",
    "Jour 7": "Day 7",
    "On vous envoie un rappel par courriel. Annulez en 1 clic si ça ne vous convient pas.": "We email you a reminder. Cancel in 1 click if it's not for you.",
    "Jour 15": "Day 15",
    "Premier paiement :": "First payment:",
    "(taxes en sus).": "(plus taxes).",
    "J'accepte les": "I accept the",
    "et la": "and the",
    "Cochez la case ci-dessus pour afficher le paiement sécurisé.": "Check the box above to load the secure checkout.",
    "Paiement sécurisé": "Secure checkout",
    "Entrez votre carte, payez 0 $ aujourd'hui": "Enter your card, pay $0 today",
    "Vous serez redirigé vers la page sécurisée de Stripe pour entrer votre carte. Aucun montant n'est prélevé avant la fin de l'essai.": "You will be redirected to Stripe's secure checkout to enter your card. Nothing is charged before your trial ends.",
    "Continuer vers le paiement sécurisé": "Continue to secure checkout",

    // FAQ
    "Questions fréquentes": "Frequently Asked Questions",
    "Vous ne trouvez pas votre réponse ?": "Can't find your answer?",
    "Écrivez-nous.": "Write to us.",
    "Est-ce que mes clients sauront que c'est une réceptionniste virtuelle ?": "Will my customers know it's a virtual receptionist?",
    "La réceptionniste se présente comme l'assistante virtuelle de votre entreprise. Elle est polie, claire et naturelle.": "The receptionist introduces herself as your business's virtual assistant. She is polite, clear, and natural.",
    "Combien de temps pour l'installer ?": "How long does setup take?",
    "Quelques jours. Nous configurons tout pour vous.": "Just a few days—and for online signups, it's ready in minutes. We handle the setup for you.",
    "Et les données de mes clients ?": "What about my customers' data?",
    "Elles sont traitées avec soin, selon les lois canadiennes : la LPRPDE et, au Québec, la Loi 25.": "Data is handled with care under Canadian privacy laws: PIPEDA and, in Quebec, Law 25.",
    "Notre politique": "Our policy",
    "Tous les détails": "Full details",
    "Puis-je annuler ?": "Can I cancel?",
    "En mensuel, oui, en tout temps et sans frais. L'annuel est payé d'avance pour 12 mois, remboursable au prorata dans les 30 jours suivant le premier paiement.": "On monthly plans, yes—anytime with no fee. Annual plans are paid upfront for 12 months and prorated-refundable within 30 days of the first payment.",
    "Prêt à ne plus manquer d'appels ?": "Ready to stop missing calls?",

    // Contact & Merci
    "Demander un devis ou un essai": "Request a quote or trial",
    "Remplissez ce formulaire : on vous répond en moins de 24 h (jours ouvrables).": "Fill out this form: we reply within 24 business hours.",
    "Votre nom": "Your name",
    "Nom de l'entreprise": "Business name",
    "Téléphone (facultatif)": "Phone (optional)",
    "Forfait qui vous intéresse": "Plan you're interested in",
    "Je ne sais pas encore": "Not sure yet",
    "Essentiel (mensuel)": "Essential (monthly)",
    "Pro (mensuel)": "Pro (monthly)",
    "Premium (mensuel)": "Premium (monthly)",
    "Essentiel (annuel)": "Essential (annual)",
    "Pro (annuel)": "Pro (annual)",
    "Premium (annuel)": "Premium (annual)",
    "Votre message (facultatif)": "Your message (optional)",
    "Ex. : garage de 4 baies, on manque environ 10 appels par semaine.": "E.g. 4-bay auto shop, we miss around 10 calls a week.",
    "Envoyer ma demande": "Send my request",
    "Envoi en cours…": "Sending…",
    "En envoyant ce formulaire, vous acceptez qu'on utilise ces renseignements pour vous répondre.": "By submitting this form, you agree that we may use this information to reply to you.",
    "Sur Facebook": "On Facebook",
    "Le plus rapide. Écrivez-nous pour une démonstration gratuite.": "Fastest option. Message us for a free demo.",
    "Nous écrire sur Facebook": "Message us on Facebook",
    "Par courriel": "By email",
    "Dites-nous le nom de votre entreprise et le forfait qui vous intéresse.": "Tell us your business name and the plan you're interested in.",
    "Réserver un appel": "Book a call",
    "Choisissez un moment pour un appel de 15 minutes avec nous.": "Pick a time for a 15-minute call with us.",
    "Voir les disponibilités": "See availability",
    "Vous nous écrivez": "You write to us",
    "Formulaire, Facebook ou courriel.": "Form, Facebook, or email.",
    "Appel de 15 minutes": "15-minute call",
    "On apprend à connaître votre entreprise.": "We get to know your business.",
    "Votre essai commence": "Your trial begins",
    "Votre réceptionniste répond à vos clients.": "Your receptionist answers your callers.",
    "Bienvenue chez Alloreception.ca !": "Welcome to Alloreception.ca!",
    "Ouvrez votre courriel": "Check your email",
    "Vous recevez une invitation pour créer votre mot de passe (vérifiez aussi les indésirables).": "You'll receive an invitation to set your password (check spam just in case).",
    "Décrivez votre entreprise": "Describe your business",
    "Heures, services, prix : 5 minutes suffisent.": "Hours, services, prices: 5 minutes is all it takes.",
    "On vous donne votre numéro et elle commence tout de suite.": "We give you your phone number and she starts answering right away.",
    "Pas de courriel après 10 minutes ? Écrivez à": "No email after 10 minutes? Write to",

    // Connexion, installation et espace client : textes ajoutés
    "Ouverture en cours…": "Opening…",
    "C'est plus long que prévu. Vérifiez votre connexion Internet, puis rechargez la page.": "This is taking longer than expected. Check your Internet connection, then reload the page.",
    "L'espace client sera disponible très bientôt. Pour toute question : contact@alloreception.ca": "The client portal will be available very soon. For any question: contact@alloreception.ca",
    "La double authentification (2FA) est obligatoire. Scannez ce code QR avec votre application d'authentification (Google Authenticator, Apple Mots de passe, 1Password…), puis entrez le code à 6 chiffres :": "Two-factor authentication (2FA) is required. Scan this QR code with your authenticator app (Google Authenticator, Apple Passwords, 1Password…), then enter the 6-digit code:",
    "Code QR 2FA": "2FA QR code",
    "Code manuel :": "Manual code:",
    "Code à 6 chiffres": "6-digit code",
    "Application mobile · Android & iPhone": "Mobile app · Android & iPhone",
    "Accédez à vos appels, votre agenda et vos clients directement sur votre téléphone :": "Access your calls, calendar and customers directly on your phone:",
    "📲 Télécharger l'app Android (APK)": "📲 Download the Android app (APK)",
    "Sur": "On",
    "Partager": "Share",
    "Sur l'écran d'accueil": "Add to Home Screen",
    "Étapes de l'installation": "Setup steps",
    "Guide étape par étape jusqu'à votre numéro de téléphone": "Step-by-step guide to your phone number",
    "✓ 1. Compte créé": "✓ 1. Account created",
    "Votre accès est ouvert.": "Your access is open.",
    "→ 2. Vos informations": "→ 2. Your information",
    "Nom, horaires et mot de passe.": "Name, hours and password.",
    "3. Vérification / Options": "3. Verification / Options",
    "Code SMS (Gratuit) ou Agenda.": "SMS code (Free) or Calendar.",
    "4. Votre numéro activé": "4. Your number activated",
    "Créé en ~10 s + guide renvoi d'appel.": "Created in ~10 s + call forwarding guide.",
    "À faire maintenant :": "To do now:",
    "remplissez vos informations ci-dessous (ou cliquez sur un modèle rapide), puis descendez jusqu'au bouton jaune en bas de page.": "fill in your information below (or click a quick template), then scroll down to the yellow button at the bottom of the page.",
    "Modèle rapide (script pré-rempli) :": "Quick template (pre-filled script):",
    "Dentiste / MedSpa": "Dentist / MedSpa",
    "Salon / Beauté": "Salon / Beauty",
    "Couture / Atelier": "Sewing / Workshop",
    "Plomberie / Chantier": "Plumbing / Job site",
    "Avocat / Notaire": "Lawyer / Notary",
    "Services à domicile": "Home services",
    "Assurance": "Insurance",
    "Immobilier": "Real estate",
    "Conseil financier": "Financial advice",
    "Éditeur logiciel": "Software company",
    "Optionnel : pré-remplir automatiquement depuis un PDF ou votre site web": "Optional: pre-fill automatically from a PDF or your website",
    "Vous n'avez ni PDF ni site web ? Ignorez simplement cette section et remplissez les champs ci-dessous en 2 minutes.": "No PDF or website? Simply skip this section and fill in the fields below in 2 minutes.",
    "Fichier (PDF, PNG/JPG, TXT — max 4 Mo)": "File (PDF, PNG/JPG, TXT — max 4 MB)",
    "Ou adresse de votre site web (https://)": "Or your website address (https://)",
    "Analyser et pré-remplir": "Analyze and pre-fill",
    "Ou collez votre texte / tarifs (facultatif)": "Or paste your text / prices (optional)",
    "Collez ici vos tarifs, horaires ou FAQ…": "Paste your prices, hours or FAQ here…",
    "Ex. : Atelier Marie Couture, Salon Éclat ou Garage Tremblay": "E.g. Marie's Sewing Workshop, Éclat Salon or Tremblay Garage",
    "Ex. : Couture, salon de coiffure, clinique, garage": "E.g. Sewing, hair salon, clinic, garage",
    "123 rue Principale, Ottawa ou Gatineau": "123 Main Street, Ottawa or Gatineau",
    "Ex. : Retouche ourlet : 20 $ · Coupe femme : 65 $ · Changement d'huile : 79 $": "E.g. Hem alteration: $20 · Women's haircut: $65 · Oil change: $79",
    "Façonner votre réceptionniste en langage naturel (ajouter une règle en 1 phrase)": "Shape your receptionist in plain language (add a rule in 1 sentence)",
    "Écrivez simplement ce que vous souhaitez (ex. : « Dis toujours qu'on offre un stationnement gratuit et qu'on demande un acompte de 50 $ pour les colorations ») :": "Simply write what you want (e.g. “Always say that parking is free and that we ask for a $50 deposit for colouring”):",
    "Votre règle en une phrase simple…": "Your rule in one simple sentence…",
    "Ajouter aux consignes": "Add to instructions",
    "Envoyer les SMS de confirmation et rappels anti-no-show (24 h et 2 h avant · répondre 1 pour confirmer / 2 pour déplacer)": "Send confirmation SMS and no-show reminders (24 h and 2 h before · reply 1 to confirm / 2 to reschedule)",
    "Agendas multi-employés (facultatif — 1 par ligne : Prénom = ID ou courriel Google Agenda)": "Multi-employee calendars (optional — 1 per line: First name = Google Calendar ID or email)",
    "Options avancées (facultatif : Outlook/Calendly, CRM terrain, signature, acompte Stripe)": "Advanced options (optional: Outlook/Calendly, field CRM, signature, Stripe deposit)",
    "Lien d'agenda externe envoyé par SMS (Outlook / Microsoft Bookings, Calendly, Cal.com, Jane App — URL https://)": "External calendar link sent by SMS (Outlook / Microsoft Bookings, Calendly, Cal.com, Jane App — https:// URL)",
    "Pratique si vous utilisez Outlook ou Calendly au lieu de Google Agenda : votre réceptionniste envoie automatiquement votre lien de réservation par SMS après l'appel.": "Handy if you use Outlook or Calendly instead of Google Calendar: your receptionist automatically sends your booking link by SMS after the call.",
    "Webhook CRM & logiciels métiers (Plannit, Jobber, ProgressionLive, ServiceTitan, Square, Jane App, HubSpot, QuickBooks, Zapier, Make — URL https://)": "CRM webhook & industry software (Plannit, Jobber, ProgressionLive, ServiceTitan, Square, Jane App, HubSpot, QuickBooks, Zapier, Make — https:// URL)",
    "Guide rapide 1 clic :": "1-click quick guide:",
    "Lien de signature électronique / devis envoyé par SMS après appel (facultatif, Pro/Premium, URL https://)": "E-signature / quote link sent by SMS after the call (optional, Pro/Premium, https:// URL)",
    "https://na4.docusign.net/... ou lien de formulaire / devis": "https://na4.docusign.net/... or form / quote link",
    "Lien d'acompte / paiement Stripe envoyé par SMS après rendez-vous (facultatif, URL https://)": "Stripe deposit / payment link sent by SMS after booking (optional, https:// URL)",
    "https://buy.stripe.com/... (dépôt ou acompte de réservation)": "https://buy.stripe.com/... (booking deposit)",
    "Lien d'avis Google envoyé automatiquement après chaque rendez-vous terminé (facultatif, URL https://)": "Google review link sent automatically after each completed appointment (optional, https:// URL)",
    "Enregistrer l'audio des appels (option Premium — une annonce prévient automatiquement l'appelant)": "Record call audio (Premium option — a notice automatically informs the caller)",
    "Étape 3 · Forfait Gratuit · vérification du numéro de votre entreprise": "Step 3 · Free plan · verification of your business number",
    "Un seul compte Gratuit par entreprise : entrez votre numéro actuel et cliquez sur SMS ou appel.": "Only one Free account per business: enter your current number and click SMS or call.",
    "Étape suivante :": "Next step:",
    "un champ « Code à 6 chiffres » apparaîtra juste en dessous.": "a “6-digit code” field will appear just below.",
    "Numéro de l'entreprise": "Business number",
    "Recevoir le code par SMS": "Get the code by SMS",
    "Recevoir le code par appel": "Get the code by call",
    "Confirmer le code": "Confirm the code",
    "Ce qui suit après ce clic :": "What happens after this click:",
    "nous enregistrons votre configuration, créons votre numéro canadien Allo Réception (environ 10 secondes) et ouvrons votre": "we save your setup, create your Canadian Allo Réception number (about 10 seconds) and open your",
    "avec votre numéro prêt à appeler et le guide de renvoi d'appel.": "with your number ready to call and the call forwarding guide.",
    ", soit tout le temps, soit quand vous ne répondez pas. Les codes de renvoi d'appel dépendent de votre fournisseur (Bell, Rogers, Telus, Vidéotron…) : cherchez « renvoi d'appel » dans son aide en ligne, ou appelez son service client.": ", either all the time or only when you don't answer. Call forwarding codes depend on your provider (Bell, Rogers, Telus, Vidéotron…): search for “call forwarding” in its online help, or call its customer service.",
    "Vos informations sont bien enregistrées. Nous terminons la création de son": "Your information has been saved. We are finishing the setup of her",
    "numéro de téléphone": "phone number",
    ". Vous recevrez un courriel dès qu'il sera prêt, en général en moins d'un jour ouvrable. Vous n'avez rien à faire d'ici là.": ". You will get an email as soon as it is ready, usually in less than one business day. There is nothing for you to do until then.",
    "Renvoyer mes appels vers ce numéro (2 min)": "Forward my calls to this number (2 min)",
    "Valeur récupérée (estimation ce mois-ci)": "Value recovered (estimate for this month)",
    "Suggestions pour votre réceptionniste": "Suggestions for your receptionist",
    "Exporter CSV": "Export CSV",
    "📊 Heures de pointe & prévision d'appels": "📊 Peak hours & call forecast",
    "Jour le plus achalandé": "Busiest day",
    "Heure de pointe": "Peak hour",
    "Volume estimé (7 prochains j)": "Estimated volume (next 7 days)",
    "Guide pratique en 3 étapes (comment profiter de cette prévision) :": "Practical 3-step guide (how to use this forecast):",
    "Identifiez votre créneau le plus chargé": "Find your busiest time slot",
    "ci-dessus (jour + heure de pointe calculés sur vos vrais appels).": "above (day + peak hour calculated from your real calls).",
    "Gardez les mains libres pendant ce pic :": "Keep your hands free during that peak:",
    "activez le renvoi d'appel vers votre numéro Allo Réception pour que plusieurs appels puissent être pris en même temps.": "turn on call forwarding to your Allo Réception number so that several calls can be answered at the same time.",
    "Transformez chaque pic en revenus :": "Turn every peak into revenue:",
    "collez votre lien d'agenda externe (Outlook, Calendly, Jane App) ou activez les rappels anti-no-show 24 h / 2 h dans": "paste your external calendar link (Outlook, Calendly, Jane App) or turn on the 24 h / 2 h no-show reminders in",
    "Mes rendez-vous": "My appointments",
    "ci-dessous.": "below.",
    "Rendez-vous et carnet de clients": "Appointments and client list",
    "Vos outils intégrés · Hébergés à Montréal (Loi 25)": "Your built-in tools · Hosted in Montréal (Law 25)",
    "Mes rendez-vous & Mes clients": "My appointments & My clients",
    "Gérez facilement vos rendez-vous, votre carnet de clients et vos factures en 1 clic — 100 % optionnel, sans aucun logiciel à installer.": "Easily manage your appointments, client list and invoices in 1 click — 100% optional, with no software to install.",
    "Vues Rendez-vous et Clients": "Appointments and Clients views",
    "📅 Rendez-vous (": "📅 Appointments (",
    "📇 Mes clients (": "📇 My clients (",
    "Rendez-vous prévus": "Upcoming appointments",
    "Factures envoyées": "Invoices sent",
    "Montant facturé": "Amount invoiced",
    "Clients enregistrés": "Saved clients",
    "Nom du client *": "Client name *",
    "Téléphone": "Phone",
    "Service / raison": "Service / reason",
    "Montant ($)": "Amount ($)",
    "+ Ajouter RDV": "+ Add appointment",
    "🔔 Anti-no-show 24h/2h": "🔔 No-show reminders 24h/2h",
    "🔔 Rappels anti-no-show : disponibles avec le": "🔔 No-show reminders: available with the",
    "forfait Pro": "Pro plan",
    "Lien Avis Google (https://g.page/r/.../review)": "Google review link (https://g.page/r/.../review)",
    "Lien Acompte Stripe (https://buy.stripe.com/...)": "Stripe deposit link (https://buy.stripe.com/...)",
    "Enregistrer liens auto": "Save auto links",
    "Note rapide (véhicule, besoin…)": "Quick note (vehicle, need…)",
    "+ Ajouter client": "+ Add client",
    "Rechercher un client par nom, téléphone ou note…": "Search for a client by name, phone or note…",
    "Importer mes appelants récents": "Import my recent callers",
    "Code QR d'appel Alloreception.ca": "Alloreception.ca call QR code",
    "Code QR imprimable & bouton d'appel pour votre site web": "Printable QR code & call button for your website",
    "Affichez ce code QR à l'entrée ou ajoutez en 10 secondes le bouton « Parler maintenant » sur votre site web (WordPress, Wix, Shopify…) pour appeler votre réceptionniste virtuelle en un clic.": "Display this QR code at your entrance, or add the “Talk now” button to your website in 10 seconds (WordPress, Wix, Shopify…) so people can call your virtual receptionist in one click.",
    "Imprimer l'affiche": "Print the poster",
    "Copier le bouton d'appel": "Copy the call button",
    "Copier la bulle flottante (Appel + SMS)": "Copy the floating bubble (Call + SMS)",
    "Pro & Premium · Relances & confirmations automatiques": "Pro & Premium · Automatic follow-ups & confirmations",
    "Relancer vos clients inactifs, votre liste d'attente ou confirmer vos rendez-vous": "Follow up with inactive clients or your waitlist, or confirm your appointments",
    "Vérifiez d'abord le nombre de clients admissibles (aperçu sans rien envoyer), puis déclenchez l'envoi quand vous êtes prêt.": "First check how many clients are eligible (preview, nothing is sent), then start sending when you are ready.",
    "Aperçu inactifs (> 90 j)": "Preview inactive (> 90 d)",
    "Envoyer SMS aux inactifs": "Send SMS to inactive clients",
    "Aperçu liste d'attente": "Preview waitlist",
    "Alerter la liste d'attente": "Alert the waitlist",
    "Aperçu appels confirmation (24 h)": "Preview confirmation calls (24 h)",
    "Lancer appels vocaux": "Start voice calls",
    "Programme de parrainage · 100 min offertes chacun": "Referral program · 100 free min each",
    "Recommandez un autre commerçant": "Recommend us to another business owner",
    "Dès qu'un proche active un forfait payant avec votre lien, vous recevez": "As soon as someone you know activates a paid plan with your link,",
    "tous les deux 100 minutes offertes": "you both get 100 free minutes",
    "(valeur 35 $).": "($35 value).",
    "Copier mon lien": "Copy my link",
    "Après vos 3 premiers appels, répondez à 3 questions": "After your first 3 calls, answer 3 questions",
    "Qu'est-ce qui a été difficile, de l'inscription jusqu'à l'installation ?": "What was difficult, from sign-up to setup?",
    "Les messages reçus étaient-ils clairs et utiles ?": "Were the messages you received clear and useful?",
    "Qu'est-ce qui vous ferait passer à un forfait payant ?": "What would make you move to a paid plan?",
    "En remerciement, nous ajoutons": "As a thank-you, we add",
    ", valables 15 jours maximum. Répondez franchement : vos réponses nous aident à améliorer le service.": ", valid for 15 days maximum. Answer frankly: your answers help us improve the service.",
    "Répondre aux 3 questions →": "Answer the 3 questions →",
    "Application mobile · Android & iPhone (Apple)": "Mobile app · Android & iPhone (Apple)",
    "Installez Allo Réception sur votre téléphone": "Install Allo Réception on your phone",
    "cliquez sur le bouton ci-contre (ou menu Chrome ⋮ → « Installer l'application »).": "click the button beside this (or Chrome menu ⋮ → “Install app”).",
    "iPhone (Apple) :": "iPhone (Apple):",
    "dans Safari, appuyez sur": "in Safari, tap",
    "(carré avec flèche) puis": "(square with an arrow), then",
    "« Sur l'écran d'accueil »": "“Add to Home Screen”",
    "pour l'ouvrir en plein écran comme une vraie app.": "to open it full screen like a real app.",
    "Télécharger l'APK Android": "Download the Android APK",
    "Installer via navigateur": "Install through the browser",
    "Vérification…": "Checking…",
    "Scannez ce code QR avec votre application d'authentification (Google Authenticator, Apple Mots de passe, 1Password…), puis entrez le code à 6 chiffres :": "Scan this QR code with your authenticator app (Google Authenticator, Apple Passwords, 1Password…), then enter the 6-digit code:",
    "Cette action est": "This action is",
    "définitive": "permanent",
    ": votre abonnement sera annulé, toute minute supplémentaire déjà consommée sera facturée immédiatement, votre numéro sera libéré et tous vos appels seront effacés. Tapez": ": your subscription will be cancelled, any extra minutes already used will be billed immediately, your number will be released and all your calls will be erased. Type",
    "pour confirmer.": "to confirm.",
    "Facturation client": "Client invoicing",
    "Facture / Reçu prêt à envoyer": "Invoice / Receipt ready to send",
    "Prestation": "Service provided",
    "Montant total": "Total amount",
    "À confirmer": "To be confirmed",
    "Paiement en ligne :": "Online payment:",
    "🖨️ Imprimer / Enregistrer en PDF": "🖨️ Print / Save as PDF",
    "📋 Copier le message": "📋 Copy the message",
    "📲 Envoyer sur WhatsApp": "📲 Send on WhatsApp",
    "💬 Envoyer par texto": "💬 Send by text",
    "✉️ Envoyer par courriel": "✉️ Send by email",
    "Ajoutez le numéro du client pour lui envoyer la facture.": "Add the client's number to send them the invoice.",
    "Pour l'envoyer par courriel, ajoutez l'adresse du client dans le Carnet Clients (même numéro de téléphone).": "To send it by email, add the client's address in the Client List (same phone number).",
    "Oui, envoyer": "Yes, send",
    "Annuler": "Cancel",
    "Ce lien a déjà été utilisé ou a expiré. Allez sur la page Connexion et cliquez sur « Mot de passe oublié » pour en recevoir un nouveau, ou écrivez-nous : contact@alloreception.ca": "This link has already been used or has expired. Go to the Sign In page and click “Forgot password?” to get a new one, or write to us: contact@alloreception.ca",
    "Cliquez sur le bouton ci-dessous pour continuer.": "Click the button below to continue.",
    "Un instant…": "One moment…",
    "Ce mot de passe est déjà le vôtre.": "This password is already yours.",
    "Ce mot de passe est trop faible. Choisissez-en un plus long, avec des lettres et des chiffres.": "This password is too weak. Choose a longer one, with letters and numbers.",
    "Courriel ou mot de passe incorrect.": "Incorrect email or password.",
    "Votre compte n'est pas encore activé. Cliquez sur le lien reçu par courriel.": "Your account is not activated yet. Click the link you received by email.",
    "Ce lien a déjà été utilisé ou a expiré.": "This link has already been used or has expired.",
    "Votre session a expiré. Reconnectez-vous.": "Your session has expired. Sign in again.",
    "Pour des raisons de sécurité, reconnectez-vous avant de changer votre mot de passe.": "For security reasons, sign in again before changing your password.",
    "Trop d'essais. Attendez quelques minutes, puis réessayez.": "Too many attempts. Wait a few minutes, then try again.",
    "Trop de courriels envoyés. Attendez quelques minutes, puis réessayez.": "Too many emails sent. Wait a few minutes, then try again.",
    "Aucun compte trouvé pour ce courriel.": "No account found for this email.",
    "Une information est invalide. Vérifiez le formulaire.": "Some information is invalid. Check the form.",
    "Un des champs est trop long. Raccourcissez-le, puis réessayez.": "One of the fields is too long. Shorten it, then try again.",
    "Connexion Internet impossible. Vérifiez votre connexion, puis réessayez.": "No Internet connection. Check your connection, then try again.",
    "Une erreur est survenue. Réessayez dans un instant, ou écrivez-nous : contact@alloreception.ca": "An error occurred. Try again in a moment, or write to us: contact@alloreception.ca",
    "Une erreur est survenue. Réessayez dans un instant.": "An error occurred. Try again in a moment.",
    "Nouveau mot de passe (10 caractères minimum)": "New password (10 characters minimum)",
    "Entrez le code à 6 chiffres de votre application d'authentification.": "Enter the 6-digit code from your authenticator app.",
    "Choisir mon nouveau mot de passe": "Choose my new password",
    "Code invalide ou expiré. Réessayez.": "Invalid or expired code. Try again.",
    "Code invalide. Vérifiez l'heure de votre téléphone et réessayez.": "Invalid code. Check the time on your phone and try again.",
    "Entrez d'abord votre courriel.": "Enter your email first.",
    "Un lien de connexion vous a été envoyé par courriel.": "A sign-in link has been emailed to you.",
    "Si un compte existe, vous recevrez un courriel pour choisir un nouveau mot de passe.": "If an account exists, you will get an email to choose a new password.",
    "Le lien a expiré. Recommencez « Mot de passe oublié ».": "The link has expired. Start again with “Forgot password?”.",
    "8 caractères minimum": "8 characters minimum",
    "Choisissez votre mot de passe * (pour vous reconnecter plus tard)": "Choose your password * (to sign in again later)",
    "Aucun abonnement n'est associé à ce compte. Écrivez-nous : contact@alloreception.ca": "No subscription is linked to this account. Write to us: contact@alloreception.ca",
    "Modèle appliqué ! Ajustez les détails selon votre entreprise puis enregistrez.": "Template applied! Adjust the details for your business, then save.",
    "✨ Formulaire déjà prérempli pour vous faire gagner du temps — modifiez simplement ce que vous voulez à votre guise !": "✨ Form already pre-filled to save you time — just change whatever you like!",
    "Google Agenda connecté avec succès !": "Google Calendar connected successfully!",
    "Connexion à Google Agenda annulée.": "Google Calendar connection cancelled.",
    "Impossible de connecter Google Agenda. Réessayez.": "Could not connect Google Calendar. Try again.",
    "Déconnexion…": "Disconnecting…",
    "Google Agenda déconnecté.": "Google Calendar disconnected.",
    "Vos informations ont été gardées. Vérifiez-les, puis cliquez sur le bouton.": "Your information has been kept. Check it, then click the button.",
    "3. Vérification SMS / appel": "3. SMS / call verification",
    "Confirmez votre numéro actuel (6 chiffres).": "Confirm your current number (6 digits).",
    "Google Agenda, transfert ou options (facultatif).": "Google Calendar, transfer or options (optional).",
    "ajustez votre nom et vos horaires ci-dessous, puis descendez à l'étape 3 pour vérifier votre numéro par SMS ou appel.": "adjust your name and hours below, then scroll down to step 3 to verify your number by SMS or call.",
    "ajustez votre nom et vos horaires ci-dessous, puis descendez cliquer sur le bouton jaune « Enregistrer et activer ma réceptionniste ».": "adjust your name and hours below, then scroll down and click the yellow “Save & activate my receptionist” button.",
    "Plannit (forfait Croissance ou Zapier/Make) :": "Plannit (Croissance plan or Zapier/Make):",
    "1) Créez un scénario « Webhook entrant » dans Zapier ou Make. 2) Collez son URL https:// dans le champ Webhook ci-dessus. 3) Reliez l'action « Créer un client / demande » dans Plannit : chaque appel crée automatiquement sa fiche !": "1) Create an “Incoming webhook” scenario in Zapier or Make. 2) Paste its https:// URL in the Webhook field above. 3) Connect the “Create a client / request” action in Plannit: every call automatically creates its own record!",
    "1) Dans Zapier/Make, choisissez le déclencheur « Catch Hook (Webhook) ». 2) Collez l'URL https:// ci-dessus. 3) Choisissez l'action « Jobber → Create Request / Client » : chaque appelant apparaît directement dans Jobber.": "1) In Zapier/Make, choose the “Catch Hook (Webhook)” trigger. 2) Paste the https:// URL above. 3) Choose the “Jobber → Create Request / Client” action: every caller appears directly in Jobber.",
    "1) Créez un Webhook entrant dans Make ou Zapier. 2) Collez son URL https:// ci-dessus. 3) Reliez à l'API / connecteur ProgressionLive pour ouvrir automatiquement une tâche de répartition à chaque appel.": "1) Create an incoming webhook in Make or Zapier. 2) Paste its https:// URL above. 3) Connect it to the ProgressionLive API / connector to automatically open a dispatch task for every call.",
    "1) Collez votre lien de prise de rendez-vous en ligne Jane App (https://votreclinique.janeapp.com) dans le champ « Lien d'agenda externe » juste au-dessus : votre réceptionniste l'enverra automatiquement par SMS après l'appel !": "1) Paste your Jane App online booking link (https://votreclinique.janeapp.com) in the “External calendar link” field just above: your receptionist will send it automatically by SMS after the call!",
    "1) Collez votre lien Square Appointments dans « Lien d'agenda externe » ci-dessus pour l'envoi SMS instantané, et/ou votre Webhook Zapier → Square Customers dans le champ Webhook.": "1) Paste your Square Appointments link in “External calendar link” above for instant SMS sending, and/or your Zapier → Square Customers webhook in the Webhook field.",
    "Écrivez d'abord une règle simple à ajouter.": "First write a simple rule to add.",
    "vérifiez votre numéro à l'étape 3 ci-dessous, puis cliquez sur « Enregistrer et activer ma réceptionniste ».": "verify your number in step 3 below, then click “Save & activate my receptionist”.",
    "cliquez sur le bouton jaune « Enregistrer et activer ma réceptionniste » en bas de page pour obtenir votre numéro.": "click the yellow “Save & activate my receptionist” button at the bottom of the page to get your number.",
    "Ajoutez un fichier (PDF, image, TXT), l'adresse https:// de votre site ou collez votre texte.": "Add a file (PDF, image, TXT), your website's https:// address or paste your text.",
    "L'adresse de votre site doit commencer par https://": "Your website address must start with https://",
    "Le fichier dépasse 4 Mo. Compressez-le ou collez le texte directement.": "The file is over 4 MB. Compress it or paste the text directly.",
    "Analyse en cours…": "Analyzing…",
    "Lecture du fichier impossible.": "Could not read the file.",
    "vérifiez les champs pré-remplis ci-dessous, puis descendez à l'étape 3 pour vérifier votre numéro par SMS ou appel.": "check the pre-filled fields below, then scroll down to step 3 to verify your number by SMS or call.",
    "vérifiez les champs pré-remplis ci-dessous, puis cliquez sur « Enregistrer et activer ma réceptionniste » en bas de page.": "check the pre-filled fields below, then click “Save & activate my receptionist” at the bottom of the page.",
    "Aucune information exploitable trouvée dans ce document.": "No usable information found in this document.",
    "cliquez sur le bouton jaune « Enregistrer et activer ma réceptionniste » en bas de page pour créer votre numéro canadien.": "click the yellow “Save & activate my receptionist” button at the bottom of the page to create your Canadian number.",
    "Code envoyé ✔": "Code sent ✔",
    "entrez le code à 6 chiffres reçu dans la case qui vient d'apparaître, puis cliquez sur « Confirmer le code ».": "enter the 6-digit code you received in the box that just appeared, then click “Confirm the code”.",
    "Numéro vérifié ✔ Dernière étape : cliquez sur le bouton jaune « Enregistrer et activer ma réceptionniste » juste en dessous pour recevoir votre numéro canadien !": "Number verified ✔ Last step: click the yellow “Save & activate my receptionist” button just below to get your Canadian number!",
    "cliquez sur le bouton jaune « Enregistrer et activer ma réceptionniste » juste en dessous pour obtenir votre numéro canadien.": "click the yellow “Save & activate my receptionist” button just below to get your Canadian number.",
    "Veuillez entrer le nom de votre entreprise (champ obligatoire *).": "Please enter your business name (required field *).",
    "Veuillez entrer vos heures d'ouverture (champ obligatoire *, ou cliquez sur un modèle rapide en haut).": "Please enter your business hours (required field *, or click a quick template at the top).",
    "Veuillez choisir un mot de passe (au moins 8 caractères) pour pouvoir vous reconnecter plus tard.": "Please choose a password (at least 8 characters) so you can sign in again later.",
    "Le mot de passe doit avoir au moins 8 caractères.": "The password must have at least 8 characters.",
    "Étape 3 requise : vérifiez d'abord le numéro de téléphone de votre entreprise dans l'encadré juste au-dessus (code SMS ou appel), puis cliquez de nouveau ici.": "Step 3 required: first verify your business phone number in the box just above (SMS code or call), then click here again.",
    "Votre session a expiré : rien n'a été enregistré. Vos informations sont gardées. Reconnectez-vous sur la page Connexion (ou cliquez sur « Mot de passe oublié »), puis revenez ici.": "Your session has expired: nothing was saved. Your information is kept. Sign in again on the Sign In page (or click “Forgot password?”), then come back here.",
    "Enregistrement du mot de passe…": "Saving the password…",
    "Mot de passe enregistré ✔ (laisser vide)": "Password saved ✔ (leave blank)",
    "Enregistrement de vos informations…": "Saving your information…",
    "Création de votre numéro…": "Creating your number…",
    "Suspendu (paiement en attente)": "Suspended (payment pending)",
    "Annulé": "Cancelled",
    "En préparation": "In preparation",
    "Code copié ✔": "Code copied ✔",
    "Bulle copiée ✔": "Bubble copied ✔",
    "Lien copié ✔": "Link copied ✔",
    "Appels gratuits utilisés": "Free calls used",
    "Tous vos appels gratuits sont utilisés.": "All your free calls have been used.",
    "Passer à un forfait payant": "Move to a paid plan",
    "Vos minutes du mois sont épuisées. Votre réceptionniste répond toujours, mais prend seulement les messages (nom, numéro, raison de l'appel). Ajoutez des minutes pour retrouver le service complet.": "Your minutes for the month are used up. Your receptionist still answers, but only takes messages (name, number, reason for the call). Add minutes to get the full service back.",
    "Besoin de plus de minutes ? Ajoutez un pack de 100 minutes pour 35 $ (sans expiration) ou passez au forfait supérieur.": "Need more minutes? Add a 100-minute pack for $35 (never expires) or move to the next plan up.",
    "Vous avez atteint le plafond de sécurité de 300 minutes supplémentaires ce mois-ci. La réception des appels est mise en pause : ajoutez un pack prépayé de 100 minutes (35 $) ou passez au forfait supérieur pour reprendre immédiatement.": "You have reached the safety cap of 300 extra minutes this month. Call answering is paused: add a prepaid 100-minute pack ($35) or move to the next plan up to resume right away.",
    "Vous approchez du plafond de sécurité de 300 minutes supplémentaires ce mois-ci. Ajoutez un pack de 100 minutes (35 $) ou passez au forfait supérieur pour éviter toute pause.": "You are close to the safety cap of 300 extra minutes this month. Add a 100-minute pack ($35) or move to the next plan up to avoid any pause.",
    "Merci ! Vos minutes seront ajoutées dans quelques secondes. Actualisez la page pour les voir.": "Thank you! Your minutes will be added in a few seconds. Refresh the page to see them.",
    "À rappeler": "To call back",
    "Traité": "Handled",
    "Aucun appel pour l'instant. Ils apparaîtront ici dès que votre réceptionniste répondra.": "No calls yet. They will appear here as soon as your receptionist answers.",
    "Numéro masqué": "Hidden number",
    "Résumé non disponible.": "Summary not available.",
    "Voir la transcription": "View the transcript",
    "🔔 Anti-no-show : activer dans": "🔔 No-show reminders: turn on in",
    "Les liens Avis Google et Acompte Stripe doivent commencer par https://": "The Google review and Stripe deposit links must start with https://",
    "Liens automatiques (Avis Google & Acompte Stripe) enregistrés ✔": "Automatic links (Google review & Stripe deposit) saved ✔",
    "Aucun rendez-vous dans votre agenda natif pour le moment.": "No appointments in your built-in calendar yet.",
    "Demander un avis Google ?": "Ask for a Google review?",
    "Préparer le SMS": "Prepare the SMS",
    "Non renseigné": "Not provided",
    "Texto envoyé ✔": "Text sent ✔",
    "Courriel envoyé ✔": "Email sent ✔",
    "L'envoi a échoué. Réessayez.": "Sending failed. Try again.",
    "Message de facture copié dans le presse-papiers ✔": "Invoice message copied to the clipboard ✔",
    "✓ Confirmé SMS": "✓ Confirmed by SMS",
    "⚠ À déplacer": "⚠ To reschedule",
    "✓ Facturé": "✓ Invoiced",
    "Confirmé": "Confirmed",
    "Terminé": "Completed",
    "Collez d'abord votre lien d'acompte Stripe (https://buy.stripe.com/...) dans la barre juste au-dessus.": "First paste your Stripe deposit link (https://buy.stripe.com/...) in the bar just above.",
    "SMS d'acompte Stripe prêt ✔": "Stripe deposit SMS ready ✔",
    "Collez d'abord votre lien d'avis Google (https://g.page/r/.../review) dans la barre juste au-dessus.": "First paste your Google review link (https://g.page/r/.../review) in the bar just above.",
    "SMS d'avis Google prêt ✔": "Google review SMS ready ✔",
    "Supprimer ce rendez-vous ?": "Delete this appointment?",
    "Aucun contact trouvé dans votre Carnet Clients.": "No contact found in your Client List.",
    "Rendez-vous ajouté à votre Agenda natif ✔": "Appointment added to your built-in calendar ✔",
    "Client ajouté à votre Carnet Clients ✔": "Client added to your Client List ✔",
    "Tous vos appelants récents sont déjà dans votre Carnet Clients ✔": "All your recent callers are already in your Client List ✔",
    "Question fréquente / correction :": "Frequent question / correction:",
    "Consigne proposée :": "Suggested instruction:",
    "Consigne ajoutée à votre réceptionniste !": "Instruction added to your receptionist!",
    "Double authentification activée ✔ (obligatoire)": "Two-factor authentication enabled ✔ (required)",
    "Désactivée (obligatoire à la prochaine connexion).": "Disabled (required at next sign-in).",
    "Préparation…": "Preparing…",
    "Double authentification activée avec succès !": "Two-factor authentication enabled successfully!",
    "Désactivation…": "Disabling…",
    "Double authentification désactivée.": "Two-factor authentication disabled.",
    "Tapez SUPPRIMER en majuscules pour confirmer.": "Type SUPPRIMER in capital letters to confirm.",
    "Nouveau": "New",
    "RDV pris": "Appointment booked",
    "Suivi :": "Follow-up:",
    "Ignorer": "Ignore",
    "Actif": "Active",
    "Appel": "Call",
    "🔒 Acompte": "🔒 Deposit",
    "⭐ Avis": "⭐ Review",
    "💳 Facturer": "💳 Invoice",
    "Dim": "Sun",
    "Lun": "Mon",
    "Mar": "Tue",
    "Mer": "Wed",
    "Jeu": "Thu",
    "Ven": "Fri",
    "Sam": "Sat",
    "Dimanche": "Sunday",
    "Lundi": "Monday",
    "Mardi": "Tuesday",
    "Mercredi": "Wednesday",
    "Jeudi": "Thursday",
    "Vendredi": "Friday",
    "Samedi": "Saturday",
    "Minutes d'essai gratuit": "Free trial minutes",
    "Ce mois-ci": "This month",
    "votre mot de passe": "your password",
    "les informations de votre entreprise": "your business information",
    "votre mot de passe et les informations de votre entreprise": "your password and your business information",
    "Supprimer": "Delete",
    "ce client": "this client",

    // Espace client : états et catégories
    "🔔 Anti-no-show 24h/2h : Actif ✓": "🔔 No-show reminders 24h/2h: On ✓",
    "Urgence": "Urgent",
    "Android :": "Android:",

    // Installation : étape 3
    "3. Agenda & options": "3. Calendar & options",

    // Connexion, Installation, Espace client
    "Connexion": "Sign In",
    "Courriel": "Email",
    "Mot de passe": "Password",
    "Se connecter": "Sign in",
    "Recevoir un lien de connexion par courriel": "Email me a sign-in link",
    "Mot de passe oublié ?": "Forgot password?",
    "Nouveau mot de passe (8 caractères minimum)": "New password (8 characters minimum)",
    "Enregistrer": "Save",
    "Pas encore client ?": "Not a customer yet?",
    "Voir les forfaits": "View plans",
    "Installons votre réceptionniste": "Let's set up your receptionist",
    "Ces informations servent à votre réceptionniste pour répondre à vos clients. Vous pourrez les modifier à tout moment.": "This information helps your receptionist answer your callers. You can update it anytime.",
    "Nom de l'entreprise *": "Business name *",
    "Secteur": "Industry",
    "Garage, mécanique générale": "Auto repair, general mechanics",
    "Adresse": "Address",
    "123 rue Principale, Gatineau": "123 Main Street, Ottawa",
    "Votre numéro de téléphone actuel": "Your current business phone number",
    "Rendez-vous, carnet de clients, code QR et bouton d'appel": "Appointments, client list, QR code and call button",
    "Disponible avec Essentiel.": "Available with Essential.",
    "Les textos d'alerte en cas d'urgence (forfaits payants) arrivent à ce numéro, ou au numéro de transfert si vous en indiquez un. Sans numéro, vous ne recevrez aucune alerte.": "Emergency text alerts (paid plans) go to this number, or to the transfer number if you enter one. Without a number, you will not receive any alerts.",
    "Heures d'ouverture *": "Business hours *",
    "Lundi au vendredi 8 h à 17 h, samedi 9 h à 13 h, fermé le dimanche": "Monday to Friday 8 AM–5 PM, Saturday 9 AM–1 PM, closed Sunday",
    "Services et prix": "Services and pricing",
    "Consignes pour la réceptionniste": "Instructions for your receptionist",
    "Ex. : on ne fait pas de carrosserie. Pour une urgence, dire de laisser son numéro.": "E.g. We don't do bodywork. For emergencies, ask them to leave their number.",
    "Courriel pour recevoir les résumés d'appels": "Email for call summaries",
    "Permettre le transfert d'appel vers un humain": "Allow live call transfer to a person",
    "Numéro de transfert (si activé)": "Transfer phone number (if enabled)",
    "Google Agenda (prise de rendez-vous)": "Google Calendar (appointment booking)",
    "Connexion vérifiée par Google (OAuth approuvé).": "Verified by Google (OAuth approved).",
    "Durée d'un rendez-vous": "Appointment duration",
    "Connecter mon Google Agenda": "Connect my Google Calendar",
    "Déconnecter": "Disconnect",
    "Non connecté": "Not connected",
    "Bientôt disponible": "Coming soon",
    "Inscriptions en ligne ouvertes sous peu": "Online sign-ups opening soon",
    "Coût par minute incluse dans le forfait": "Cost per included minute in the plan",
    "Annuel — toutes les minutes épuisées :": "Annual — all minutes used:",
    "Sécurité du compte (double authentification 2FA)": "Account security (Two-Factor Authentication 2FA)",
    "Activer la double authentification (2FA)": "Enable Two-Factor Authentication (2FA)",
    "Désactiver la double authentification": "Disable Two-Factor Authentication",
    "Code de vérification à 6 chiffres": "6-digit verification code",
    "Vérifier": "Verify",
    "Confirmer et activer": "Confirm and enable",
    "Activer et continuer": "Enable and continue",
    "Envoyer un SMS de confirmation à l'appelant après un rendez-vous (avec son accord)": "Send a confirmation SMS to the caller after booking an appointment (with consent)",
    "Prise de rendez-vous (Google Agenda)": "Appointment booking (Google Calendar)",
    "Prête en 3 étapes, sans technicien": "Ready in 3 steps, no technician needed",
    "Créez votre compte": "Create your account",
    "Gratuit, sans carte bancaire. Un courriel suffit.": "Free, no credit card. An email is all it takes.",
    "Donnez vos informations": "Add your information",
    "Vos heures, vos services et vos prix, en 5 minutes.": "Your hours, services and prices, in 5 minutes.",
    "Activez le renvoi d'appel": "Turn on call forwarding",
    "Vous gardez votre numéro.": "You keep your number.",
    "Voir comment faire": "See how",
    "Une équipe à Ottawa, si besoin": "A team in Ottawa, if you need it",
    "Un coup de main par WhatsApp ou au téléphone, gratuitement.": "A helping hand by WhatsApp or phone, free of charge.",
    "La solution": "The solution",
    "Une réception qui ne prend jamais de pause": "A front desk that never takes a break",
    "Quand vous ne pouvez pas décrocher, votre réceptionniste répond à vos clients, prend leurs rendez-vous et vous envoie un résumé.": "When you can't pick up, your receptionist answers your customers, books their appointments and sends you a summary.",
    "Voir en 1 minute": "Watch in 1 minute",
    "Répond en moins de 2 secondes": "Answers in under 2 seconds",
    "24 h/24, 7 jours sur 7": "24/7",
    "Aucune application à installer": "No app to install",
    "Un appel manqué, c'est souvent un client perdu": "A missed call is often a lost customer",
    "Sans réceptionniste": "Without a receptionist",
    "Le client tombe sur la boîte vocale": "The customer gets voicemail",
    "Il raccroche et appelle ailleurs": "They hang up and call someone else",
    "Vous rappelez le soir, souvent trop tard": "You call back at night, often too late",
    "Avec Allo Réception": "With Allo Réception",
    "Chaque appel reçoit une réponse": "Every call gets answered",
    "Le client reste chez vous": "The customer stays with you",
    "Vous travaillez sans être dérangé": "You work without interruptions",
    "Ce qui se passe quand votre téléphone sonne": "What happens when your phone rings",
    "Avec Pro et Premium": "With Pro and Premium",
    "Le créneau libre est réservé dans votre Google Agenda et un texto de confirmation part au client.": "The free slot is booked in your Google Calendar and a confirmation text goes to the customer.",
    "Vous recevez un résumé clair de chaque appel, par courriel et dans votre espace client.": "You get a clear summary of every call, by email and in your client area.",
    "En vidéo": "On video",
    "Tout comprendre en 1 minute": "Understand it all in 1 minute",
    "De votre inscription jusqu'au premier rendez-vous pris par votre réceptionniste.": "From sign-up to the first appointment booked by your receptionist.",
    "Inclus": "Included",
    "Pour démarrer": "Getting started",
    "Votre réceptionniste vous attend": "Your receptionist is waiting for you",
    "Forfait Gratuit : 3 appels gratuits de 3 min 20 s chacun (10 min au total) offerts. Ensuite, dès 33 $/mois, sans engagement en mensuel.": "Free plan: 3 free calls of 3 min 20 s each (10 min total) included. Then from $33/month, no commitment on monthly plans.",
    "Appeler la démo : 782 223-3839": "Call the demo: 782 223-3839",
    "Bilingue français-anglais sur tous les forfaits payants.": "Bilingual French-English on all paid plans.",
    "La réceptionniste virtuelle des garages et PME de partout au Canada. Bilingue français-anglais sur tous les forfaits payants.": "The virtual receptionist for auto shops and small businesses across Canada. Bilingual French-English on all paid plans.",
    "Sur tous les forfaits payants": "On all paid plans",
    "le soir|la fin de semaine|quand vous êtes sous une voiture|en français et en anglais|les jours fériés": "in the evening|on weekends|while you're under a car|in French and English|on holidays",
    "Répond naturellement dans la langue de votre client, sur tous les forfaits payants.": "Answers naturally in your customer's language, on all paid plans.",
    "Votre réceptionniste s'adapte à la langue du patient dès les premiers mots.": "Your receptionist adapts to the patient's language from the first words.",
    "Français et anglais sur tous les forfaits payants": "French and English on all paid plans",
    "Répond à plusieurs appels en même temps, 24/7": "Answers several calls at once, 24/7",
    "Un résumé de chaque appel et la liste de vos clients": "A summary of every call and your customer list",
    "Ce que vos appels vous rapportent, en dollars": "What your calls bring in, in dollars",
    "Vos appels arrivent directement dans vos outils": "Your calls go straight into your tools",
    "Vos rendez-vous arrivent directement dans votre agenda": "Your appointments go straight into your calendar",
    "Confirmation et rappel par texto la veille": "Text confirmation and day-before reminder",
    "Appel manqué ? Elle écrit au client par texto": "Missed call? She texts the customer",
    "Les urgences vont tout de suite à la bonne personne": "Urgent calls go straight to the right person",
    "Le client peut écrire son nom par texto pendant l'appel": "Callers can text their name during the call",
    "Chaque appel va à la bonne équipe, les plus importants en premier": "Each call goes to the right team, most important first",
    "Enregistrement des appels si vous le voulez (Loi 25)": "Call recording if you want it (Law 25)",
    "Vos outils, déjà reliés": "Your tools, already connected",
    "Textos": "Texts",
    "Votre logiciel de clients": "Your customer software",
    "Répond aussi aux textos de vos clients": "Also replies to your customers' texts",
    "Texto au client après un appel manqué": "Text to the customer after a missed call",
    "Urgences envoyées tout de suite à la bonne personne": "Urgent calls sent straight to the right person",
    "Liste de vos clients et ce que vos appels vous rapportent": "Your customer list and what your calls bring in",
    "Vos appels envoyés directement dans vos outils": "Your calls sent straight into your tools",
    "Enregistrement des appels si vous le voulez (l'appelant est prévenu)": "Call recording if you want it (the caller is told)",
    "Envie de voir tout ce qu'elle peut faire ? Appelez la démo au": "Want to see everything she can do? Call the demo at",
    ": rendez-vous, anglais et plus.": ": appointments, English and more.",
    "Confirmation par SMS": "SMS confirmation",
    "Rappel SMS la veille": "Day-before SMS reminder",
    "Conversation par texto": "Text conversation",
    "Prise de rendez-vous (Google Agenda) et SMS de confirmation": "Appointment booking (Google Calendar) & SMS confirmation",
    "Prise de rendez-vous (Google Agenda), confirmation et rappel SMS la veille": "Appointment booking (Google Calendar), SMS confirmation & day-before reminder",
    "Choisir un mot de passe (pour vous reconnecter plus tard)": "Choose a password (to sign in later)",
    "Laisser vide pour ne pas le changer": "Leave blank to keep current password",
    "Enregistrer et activer ma réceptionniste": "Save & activate my receptionist",
    "Mes réglages": "My settings",
    "Abonnement et factures": "Billing & invoices",
    "Se déconnecter": "Sign out",
    "Votre réceptionniste est prête ✓": "Your receptionist is ready ✓",
    "Votre numéro Alloreception.ca :": "Your Alloreception.ca number:",
    "Dernière étape :": "Last step:",
    "renvoyez vos appels vers ce numéro": "forward your calls to this number",
    "Votre réceptionniste est en préparation": "Your receptionist is being prepared",
    "Forfait": "Plan",
    "Numéro de la réceptionniste": "Receptionist number",
    "Minutes utilisées": "Minutes used",
    "Ajouter 100 minutes · 35 $": "Add 100 minutes · $35",
    "Passer au forfait supérieur": "Upgrade plan",
    "Derniers appels": "Recent calls",
    "Supprimer mon compte": "Delete my account",
    "Tapez SUPPRIMER pour confirmer": "Type SUPPRIMER to confirm",
    "Supprimer définitivement": "Delete permanently",

    // Assistant widget & démo animée (anim.js)
    "Assistante Alloreception.ca": "Alloreception.ca Assistant",
    "En ligne · répond tout de suite": "Online · replies right away",
    "Ouvrir l’assistante": "Open assistant",
    "Bonjour, je voudrais un changement d'huile cette semaine.": "Hi, I'd like an oil change this week.",
    "Bien sûr ! Quel jour et quelle heure vous conviendraient ?": "Of course! What day and time work best for you?",
    "Jeudi 9 h 30.": "Thursday at 9:30 AM.",
    "C'est noté pour jeudi 9 h 30. Le garage vous confirme rapidement.": "Noted for Thursday at 9:30 AM. The shop will confirm shortly.",
    "Demande de RDV": "Appointment Request",
    "Jeudi 9 h 30 · Changement d'huile": "Thursday 9:30 AM · Oil change",
    "Résumé envoyé par courriel": "Summary emailed",
    "Nouveau client · à confirmer": "New customer · to confirm",
    "Demande de rendez-vous notée sans que personne ne décroche.": "Appointment request noted without anyone picking up.",
    "Vous fermez à quelle heure le samedi ? Et c'est combien, une pose de pneus ?": "What time do you close on Saturday? And how much is a tire installation?",
    "Le samedi, nous fermons à 15 h. La pose de 4 pneus est à partir de 80 $.": "On Saturdays we close at 3 PM. Installing 4 tires starts at $80.",
    "Information donnée": "Info provided",
    "Heures du samedi · prix de la pose": "Saturday hours · installation price",
    "Résumé envoyé": "Summary sent",
    "Question sur les pneus": "Tire inquiry",
    "Le client a eu sa réponse tout de suite, sans vous déranger.": "The caller got their answer right away without interrupting you.",
    "Demain 10 h · Inspection des freins": "Tomorrow 10 AM · Brake inspection",
    "Client anglophone · à confirmer": "English caller · to confirm",
    "Un client anglophone servi dans sa langue. Vous recevez le résumé par courriel.": "An English-speaking customer served in their language. You get the summary by email.",
    "Bonsoir, ma voiture fait un bruit bizarre. Vous pouvez la voir demain ?": "Good evening, my car is making a strange noise. Can you see it tomorrow?",
    "Bonsoir ! Je note votre demande pour demain à 8 h. Quel est votre modèle ?": "Good evening! I'll note your request for tomorrow at 8 AM. What's your car model?",
    "Une Toyota RAV4. 8 h, c'est parfait.": "A Toyota RAV4. 8 AM is perfect.",
    "Demain 8 h · Diagnostic bruit · RAV4": "Tomorrow 8 AM · Noise diagnostic · RAV4",
    "Appel reçu à 21 h 47": "Call received at 9:47 PM",
    "Un client gagné à 21 h 47, au lieu d'une boîte vocale.": "A customer won at 9:47 PM instead of hitting voicemail."
  };

  // Phrases composées par les pages privées (nombre, nom ou suite variable au milieu).
  // $1, $2… : la partie variable, traduite elle aussi si elle est connue.
  var MOTIFS = [
    [/^([\d ]+(?:[,.]\d+)?) \$( CAD)?$/, "$$1$2"],
    [/^([\d ]+(?:,\d+)?) \/ ([\d ]+) min$/, "$1 / $2 min"],
    [/^Ce mois-ci · (\d+) min supplémentaires à 0,35 \$ · Pack : ([\d ]+) min en réserve$/, "This month · $1 extra min at $0.35 · Pack: $2 min in reserve"],
    [/^Ce mois-ci · (\d+) min supplémentaires à 0,35 \$$/, "This month · $1 extra min at $0.35"],
    [/^(Ce mois-ci|Minutes d'essai gratuit.*) · Pack : ([\d ]+) min en réserve$/, "$1 · Pack: $2 min in reserve"],
    [/^Minutes d'essai gratuit · jusqu'au (.+)$/, "Free trial minutes · until $1"],
    [/^Il vous en reste (\d+) \(3 min 20 s par appel\)\.$/, "You have $1 left (3 min 20 s per call)."],
    [/^Il vous en reste (\d+) \(3 min 20 s par appel de base, 2 min par appel bonus\)\.$/, "You have $1 left (3 min 20 s per basic call, 2 min per bonus call)."],
    [/^Vos (\d+) appels gratuits sont utilisés : votre réceptionniste ne prend plus de messages\. .+ Les messages sont supprimés automatiquement après 30 jours\. .+$/,
      "Your $1 free calls have been used: your receptionist no longer takes messages. Your callers hear a short sentence, and you receive their number and the time of their call by email. Move to a paid plan so she answers all your calls again. Messages are deleted automatically after 30 days. Your number is released 15 days after your $1 free calls are used, unless you move to a paid plan (we notify you by email 3 days before)."],
    [/^Forfait Gratuit : 3 appels gratuits de 3 min 20 s chacun .+ après l'utilisation de vos (\d+) appels gratuits, sauf si .+$/,
      "Free plan: 3 free calls of 3 min 20 s each (10 minutes in total), in French, to take your customers' messages (name, number and reason for the call). Messages are deleted automatically after 30 days. Your number is released 15 days after your $1 free calls are used, unless you move to a paid plan (we notify you by email 3 days before)."],
    [/^Vous avez utilisé (\d+) % de vos minutes ce mois-ci\. .+$/, "You have used $1% of your minutes this month. Add a pack so you don't miss any calls."],
    [/^(\d+) appel\(s\) ce mois-ci · (\d+) rendez-vous$/, "$1 call(s) this month · $2 appointment(s)"],
    [/^(\d+) appel\(s\) · (\d+) rendez-vous$/, "$1 call(s) · $2 appointment(s)"],
    [/^(.+) · (\d+) min (\d\d) s · (.+)$/, "$1 · $2 min $3 s · $4"],
    [/^(\d{1,2} [a-zéû]+\.?) · (\d{1,2} h \d{2})$/, "$1 · $2"],
    [/^📅 (\d{1,2} [a-zéû]+\.? \d{4}.*? \d{1,2} h \d{2})( ·)?$/, "📅 $1$2"],
    [/^⚠ (.+)$/, "⚠ $1"],
    [/^(\d\d) h – (\d\d) h$/, "$1:00 – $2:00"],
    [/^~(\d+) appels$/, "~$1 calls"],
    [/^Pic : (\S+) (\d+)h$/, "Peak: $1 $2:00"],
    [/^Connecté \((.*)\)$/, "Connected ($1)"],
    [/^Suivi enregistré \((.*)\)\.$/, "Follow-up saved ($1)."],
    [/^Modèle pré-rempli ✔ Étape suivante : (.+)$/, "Template filled in ✔ Next step: $1"],
    [/^Règle ajoutée ✔ Étape suivante : (.+)$/, "Rule added ✔ Next step: $1"],
    [/^Document analysé ✔ (\d+) champ\(s\) pré-rempli\(s\)\. Étape suivante : (.+)$/, "Document analyzed ✔ $1 field(s) pre-filled. Next step: $2"],
    [/^Numéro de l'entreprise vérifié ✔ ?(.*?) — Étape suivante : .+$/, "Business number verified ✔ $1 — Next step: click the yellow “Save & activate my receptionist” button just below."],
    [/^(.+) Étape suivante : entrez le code à 6 chiffres dans la case ci-dessous, .+$/, "$1 Next step: enter the 6-digit code in the box below, then click “Confirm the code”."],
    [/^Le mot de passe doit avoir au moins (\d+) caractères\.$/, "The password must have at least $1 characters."],
    [/^Votre mot de passe n'a PAS été enregistré : (.+) Vos autres informations n'ont pas encore été envoyées\.$/, "Your password was NOT saved: $1 Your other information has not been sent yet."],
    [/^Votre mot de passe n'a PAS été enregistré : (.+)$/, "Your password was NOT saved: $1"],
    [/^Votre mot de passe est enregistré ✔, mais vos informations n'ont pas pu l'être : (.+)$/, "Your password is saved ✔, but your information could not be: $1"],
    [/^Vos informations n'ont pas pu être enregistrées : (.+)$/, "Your information could not be saved: $1"],
    [/^C'est enregistré ✔ \((.+?)\)\. Mais la création du numéro de téléphone de votre réceptionniste n'a pas fonctionné \((.+)\)\. Inutile de retaper .+$/,
      "It is saved ✔ ($1). But creating your receptionist's phone number did not work ($2). No need to retype your password: you can sign in with it. Try again later by clicking the button again, or write to us: contact@alloreception.ca"],
    [/^Aucun abonnement n'est associé à (.+)\. Écrivez-nous : contact@alloreception\.ca$/, "No subscription is linked to $1. Write to us: contact@alloreception.ca"],
    [/^(\d+) client\(s\) inactif\(s\) depuis plus de 90 jours \(sans SMS récent\)\.$/, "$1 client(s) inactive for more than 90 days (no recent SMS)."],
    [/^(\d+) SMS de relance envoyé\(s\) avec succès ✔$/, "$1 follow-up SMS sent successfully ✔"],
    [/^(\d+) client\(s\) détecté\(s\) sur votre liste d'attente\.$/, "$1 client(s) found on your waitlist."],
    [/^(\d+) alerte\(s\) liste d'attente envoyée\(s\) par SMS ✔$/, "$1 waitlist alert(s) sent by SMS ✔"],
    [/^(\d+) rendez-vous prévu\(s\) dans les prochaines 24 h\.$/, "$1 appointment(s) scheduled in the next 24 h."],
    [/^(\d+) appel\(s\) vocal\(aux\) de confirmation lancé\(s\) ✔$/, "$1 confirmation voice call(s) started ✔"],
    [/^Un SMS prêt à envoyer à (.+) s'ouvrira sur cet appareil\. .+$/, "An SMS ready to send to $1 will open on this device. Otherwise, the request may be sent automatically later."],
    [/^Envoyer cette facture par texto à (.+) \?$/, "Send this invoice by text to $1?"],
    [/^Envoyer cette facture par courriel à (.+) \?$/, "Send this invoice by email to $1?"],
    [/^Facture (\S+) générée ✔ \(prête à imprimer, copier ou envoyer\)\.$/, "Invoice $1 generated ✔ (ready to print, copy or send)."],
    [/^(\d+) appelant\(s\) importé\(s\) dans votre Carnet Clients ✔$/, "$1 caller(s) imported into your Client List ✔"],
    [/^(.+)\. Cette action est définitive\.$/, "$1. This action is permanent."]
  ];
  var MOIS_EN = { "janv.": "Jan", "févr.": "Feb", "mars": "Mar", "avr.": "Apr", "mai": "May", "juin": "Jun", "juill.": "Jul", "août": "Aug", "sept.": "Sep", "oct.": "Oct", "nov.": "Nov", "déc.": "Dec",
    "janvier": "January", "février": "February", "avril": "April", "juillet": "July", "septembre": "September", "octobre": "October", "novembre": "November", "décembre": "December" };

  var noeudsOriginaux = [];
  var attrsOriginaux = [];
  var enCours = false;
  var minuterie = null;

  function lireLangue() {
    try { return localStorage.getItem(CLE_LANGUE) || "fr"; } catch (e) { return "fr"; }
  }
  function garderLangue(l) {
    try { localStorage.setItem(CLE_LANGUE, l); } catch (e) {}
  }
  function effacerCookieGoogtrans() {
    var exp = "Thu, 01 Jan 1970 00:00:00 GMT";
    document.cookie = "googtrans=; expires=" + exp + "; path=/";
    document.cookie = "googtrans=; expires=" + exp + "; path=/; domain=" + location.hostname;
    document.cookie = "googtrans=; expires=" + exp + "; path=/; domain=." + location.hostname;
  }
  function definirCookieGoogtrans(lang) {
    var val = "/fr/" + lang;
    document.cookie = "googtrans=" + val + "; path=/";
    document.cookie = "googtrans=" + val + "; path=/; domain=" + location.hostname;
  }

  // Partie variable : traduite si elle est connue, sinon seulement les dates, heures et milliers à l'anglaise
  function traduireVariable(v) {
    var t = v.trim();
    if (!t) return v;
    var connu = traduireTexteFRversEN(v);
    if (connu !== null) return connu;
    // Raison citée sans son point final (compte.js l'enlève)
    if (EN[t + "."]) return EN[t + "."].replace(/\.$/, "");
    if (/^\d{1,3}( \d{3})+$/.test(t)) return v.replace(/(\d) (?=\d)/g, "$1,");
    if (/^\d{1,3}( \d{3})+[,.]\d+$|^\d+,\d+$/.test(t)) return v.replace(/(\d) (?=\d)/g, "$1#").replace(/,(\d+)$/, ".$1").replace(/#/g, ",");
    return v
      .replace(/(\d{1,2}) ([a-zéû]+\.?)( \d{4})?/g, function (tout, jour, mois, an) {
        return MOIS_EN[mois] ? MOIS_EN[mois] + " " + jour + (an ? "," + an : "") : tout;
      })
      .replace(/(\d{1,2}) h (\d{2})/g, "$1:$2");
  }

  function traduirePhraseComposee(t) {
    for (var i = 0; i < MOTIFS.length; i++) {
      var m = t.match(MOTIFS[i][0]);
      if (m) return MOTIFS[i][1].replace(/\$([1-9])/g, function (_, n) { return m[n] ? traduireVariable(m[n]) : ""; });
    }
    return null;
  }

  function traduireTexteFRversEN(txt) {
    var trim = txt.replace(/\s+/g, " ").trim();
    if (!trim) return null;
    var compose = PAGE_PRIVEE && !EN[trim] ? traduirePhraseComposee(trim) : null;
    if (compose !== null) return txt.match(/^\s*/)[0] + compose + txt.match(/\s*$/)[0];
    if (EN[trim]) {
      var debut = txt.match(/^\s*/)[0];
      var fin = txt.match(/\s*$/)[0];
      return debut + EN[trim] + fin;
    }
    return traduireMontant(trim);
  }

  // Montants calculés par la page (« 1 290 $ », « 33 $ par mois ») : écrits à l'anglaise.
  // Pages publiques seulement : rien ne change dans l'espace client.
  function traduireMontant(t) {
    if (PAGE_PRIVEE) return null;
    var fois = t.match(/^(\d[\d ]*) fois moins$/);
    if (fois) return fois[1].replace(/ /g, ",") + "x less";
    if (!/^\d[\d ]*(,\d+)? \$( ?\/ ?(mois|min)| par mois| pour l'année| par an · \d[\d ]* \$\/mois)?$/.test(t)) return null;
    return t
      .replace(/(\d[\d ]*)(,\d+)? \$/g, function (m, entier, cents) {
        return "$" + entier.replace(/ /g, ",") + (cents ? cents.replace(",", ".") : "");
      })
      .replace(" / mois", " / month").replace("/mois", "/mo").replace("par mois", "per month")
      .replace("pour l'année", "for the year").replace("par an", "per year");
  }

  function appliquerAnglais() {
    enCours = true;
    try {
      document.documentElement.lang = "en-CA";
      var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null, false);
      var n;
      while ((n = walker.nextNode())) {
        var p = n.parentElement;
        if (!p || p.closest("#allo-langues") || p.closest("#google_translate_element") || p.tagName === "SCRIPT" || p.tagName === "STYLE") continue;
        if (n.__alloFr === undefined) {
          n.__alloFr = n.nodeValue;
          noeudsOriginaux.push(n);
        }
        var tr = traduireTexteFRversEN(n.__alloFr);
        if (tr !== null && n.nodeValue !== tr) n.nodeValue = tr;
      }

      document.querySelectorAll("[placeholder], [aria-label], [data-mots], img[alt]").forEach(function (el) {
        if (el.closest("#allo-langues")) return;
        ["placeholder", "aria-label", "data-mots", "alt"].forEach(function (attr) {
          var v = el.getAttribute(attr);
          if (!v) return;
          var cle = "__allo_" + attr;
          // Nouvelle valeur mise par la page depuis la dernière traduction (ex. : « Mot de passe enregistré ✔ »)
          if (el[cle] === undefined || (v !== el[cle] && v !== EN[el[cle]])) {
            el[cle] = v;
            attrsOriginaux.push([el, attr, v]);
          }
          var tr = EN[el[cle]];
          if (tr && el.getAttribute(attr) !== tr) el.setAttribute(attr, tr);
        });
      });

      if (document.__alloTitleFr === undefined) document.__alloTitleFr = document.title;
      if (EN[document.__alloTitleFr]) document.title = EN[document.__alloTitleFr];
    } finally {
      enCours = false;
    }
  }

  function restaurerFrancais() {
    enCours = true;
    try {
      document.documentElement.lang = "fr-CA";
      noeudsOriginaux.forEach(function (n) {
        if (n.__alloFr !== undefined && n.nodeValue !== n.__alloFr) n.nodeValue = n.__alloFr;
      });
      attrsOriginaux.forEach(function (item) {
        if (item[0].getAttribute(item[1]) !== item[2]) item[0].setAttribute(item[1], item[2]);
      });
      if (document.__alloTitleFr) document.title = document.__alloTitleFr;
    } finally {
      enCours = false;
    }
  }

  function chargerGoogleTranslate() {
    if (document.getElementById("allo-gt-script")) return;
    var cont = document.getElementById("google_translate_element");
    if (!cont) {
      cont = document.createElement("div");
      cont.id = "google_translate_element";
      cont.hidden = true;
      document.body.appendChild(cont);
    }
    window.alloGoogleTranslateInit = function () {
      if (!window.google || !window.google.translate) return;
      new window.google.translate.TranslateElement({
        pageLanguage: "fr",
        autoDisplay: false
      }, "google_translate_element");
    };
    var s = document.createElement("script");
    s.id = "allo-gt-script";
    s.async = true;
    s.src = "https://translate.google.com/translate_a/element.js?cb=alloGoogleTranslateInit";
    document.head.appendChild(s);
  }

  function majBoutons(lang) {
    var sel = document.getElementById("allo-sel-lang");
    if (sel) sel.value = lang || "fr";
  }

  function choisirLangue(lang) {
    var precedent = lireLangue();
    garderLangue(lang);
    majBoutons(lang);

    if (lang === "fr" || lang === "en") {
      if (precedent !== "fr" && precedent !== "en") {
        effacerCookieGoogtrans();
        location.reload();
        return;
      }
      effacerCookieGoogtrans();
      if (lang === "en") appliquerAnglais();
      else restaurerFrancais();
      return;
    }

    if (lang === "__plus__") {
      var cont = document.getElementById("google_translate_element");
      if (cont) cont.hidden = false;
      chargerGoogleTranslate();
      return;
    }

    if (precedent === "en") restaurerFrancais();
    definirCookieGoogtrans(lang);
    chargerGoogleTranslate();
    // Si Google Translate est déjà chargé, changer le select caché ou recharger pour appliquer
    var gtSel = document.querySelector(".goog-te-combo");
    if (gtSel) {
      gtSel.value = lang;
      gtSel.dispatchEvent(new Event("change"));
    } else if (precedent !== lang) {
      location.reload();
    }
  }

  // Pages privées (transcriptions, numéros des appelants, réglages) : jamais de Google Traduction,
  // seulement le français et l'anglais traduits dans le navigateur (Loi 25).
  var PAGE_PRIVEE = /(espace-client|installation|admin|connexion)(\.html)?$/.test(location.pathname);
  // Sur les pages privées, « Client » est la cliente ou le client de l'entreprise (facture), pas l'appelant de la démo
  if (PAGE_PRIVEE) EN["Client"] = "Client";

  function injecterSelecteur() {
    var menu = document.getElementById("menu");
    if (!menu || document.getElementById("allo-langues")) return;

    var bloc = document.createElement("div");
    bloc.id = "allo-langues";
    bloc.className = "langues-barre notranslate";
    bloc.setAttribute("translate", "no");

    var icone = document.createElement("span");
    icone.className = "langue-globe";
    icone.setAttribute("aria-hidden", "true");
    icone.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" style="display:block"><path d="M11.99 2C6.47 2 2 6.48 2 12s4.47 10 9.99 10C17.52 22 22 17.52 22 12S17.52 2 11.99 2zm6.93 6h-2.95a15.65 15.65 0 0 0-1.38-3.56A8.03 8.03 0 0 1 18.92 8zM12 4.04c.83 1.2 1.48 2.53 1.91 3.96h-3.82c.43-1.43 1.08-2.76 1.91-3.96zM4.26 14C4.1 13.36 4 12.69 4 12s.1-1.36.26-2h3.38c-.08.66-.14 1.32-.14 2s.06 1.34.14 2H4.26zm.82 2h2.95c.32 1.25.78 2.45 1.38 3.56A7.987 7.987 0 0 1 5.08 16zm2.95-8H5.08a7.987 7.987 0 0 1 4.33-3.56A15.65 15.65 0 0 0 8.03 8zM12 19.96c-.83-1.2-1.48-2.53-1.91-3.96h3.82c-.43 1.43-1.08 2.76-1.91 3.96zM14.34 14H9.66c-.09-.66-.16-1.32-.16-2s.07-1.35.16-2h4.68c.09.65.16 1.32.16 2s-.07 1.34-.16 2zm.25 5.56c.6-1.11 1.06-2.31 1.38-3.56h2.95a8.03 8.03 0 0 1-4.33 3.56zM16.36 14c.08-.66.14-1.32.14-2s-.06-1.34-.14-2h3.38c.16.64.26 1.31.26 2s-.1 1.36-.26 2h-3.38z"/></svg>';

    var sel = document.createElement("select");
    sel.id = "allo-sel-lang";
    sel.className = "langue-select";
    sel.setAttribute("aria-label", "Choisir la langue");

    [["fr", "Français"], ["en", "English"]].forEach(function (pair) {
      var o = document.createElement("option");
      o.value = pair[0];
      o.textContent = pair[1];
      sel.appendChild(o);
    });

    if (!PAGE_PRIVEE) LANGUES_AUTRES.forEach(function (pair) {
      var o = document.createElement("option");
      o.value = pair[0];
      o.textContent = pair[1];
      sel.appendChild(o);
    });

    sel.addEventListener("change", function () {
      if (sel.value) choisirLangue(sel.value);
    });

    bloc.appendChild(icone);
    bloc.appendChild(sel);
    menu.appendChild(bloc);
  }

  function demarrer() {
    injecterSelecteur();
    var lang = lireLangue();
    majBoutons(lang);
    if (lang === "en") {
      appliquerAnglais();
      var obs = new MutationObserver(function () {
        if (enCours || lireLangue() !== "en") return;
        clearTimeout(minuterie);
        minuterie = setTimeout(appliquerAnglais, 80);
      });
      obs.observe(document.body, { childList: true, subtree: true });
    } else if (lang !== "fr" && PAGE_PRIVEE) {
      effacerCookieGoogtrans();
      majBoutons("fr");
    } else if (lang !== "fr") {
      definirCookieGoogtrans(lang);
      chargerGoogleTranslate();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", demarrer);
  } else {
    demarrer();
  }
})();
