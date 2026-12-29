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

    // Conditions, confidentialité et sécurité
    "Fiche d'audit technique · PME, cliniques & agences": "Technical audit sheet · Small businesses, clinics & agencies",
    "Sécurité, Loi 25 & Disponibilité 24/7": "Security, Law 25 & 24/7 Availability",
    "Synthèse transparente de l'architecture d'Alloreception.ca : souveraineté canadienne, intégrité des données et continuité de service.": "A transparent overview of Alloreception.ca's architecture: Canadian sovereignty, data integrity and service continuity.",
    "Imprimer / Enregistrer en PDF": "Print / Save as PDF",
    "Poser une question technique": "Ask a technical question",
    "1. Souveraineté & conformité Loi 25 (Québec / Canada)": "1. Sovereignty & Law 25 compliance (Quebec / Canada)",
    "Hébergement au Canada :": "Hosted in Canada:",
    "base de données principale hébergée à": "main database hosted in",
    "Montréal (AWS ca-central-1)": "Montréal (AWS ca-central-1)",
    "Zéro enregistrement audio par défaut :": "No audio recording by default:",
    "les appels sont transcrits et résumés sans conserver de fichier audio. L'enregistrement optionnel (forfait Premium) déclenche une annonce vocale légale automatique dès le début de l'appel.": "calls are transcribed and summarized without keeping an audio file. Optional recording (Premium plan) triggers an automatic legal voice notice at the very start of the call.",
    "Purge automatique des données :": "Automatic data purge:",
    "suppression automatique après": "automatic deletion after",
    "30 jours": "30 days",
    "(forfait Gratuit) ou": "(Free plan) or",
    "12 mois": "12 months",
    "(forfaits payants).": "(paid plans).",
    "Empreinte irréversible des numéros gratuits :": "Irreversible fingerprint of Free plan numbers:",
    "hachage cryptographique": "cryptographic hashing",
    "pour prévenir les doublons sans conserver le numéro en clair après fermeture.": "to prevent duplicates without keeping the number in clear text after the account is closed.",
    "2. Intégrité & cloisonnement des données": "2. Data integrity & isolation",
    "Isolation stricte par entreprise (Row-Level Security) :": "Strict isolation per business (Row-Level Security):",
    "chaque compte client ne peut lire ou modifier que ses propres tables (": "each client account can only read or change its own tables (",
    "Chiffrement dédié par client :": "Dedicated encryption per client:",
    "les jetons d'intégration sensibles (Google Agenda OAuth) sont chiffrés via": "sensitive integration tokens (Google Calendar OAuth) are encrypted with",
    "Défense applicative active :": "Active application defence:",
    "validation anti-SSRF sur tous les Webhooks et URLs externes (HTTPS public uniquement), comparaison à temps constant des secrets webhook, politique": "anti-SSRF validation on all external webhooks and URLs (public HTTPS only), constant-time comparison of webhook secrets,",
    "CSP stricte": "strict CSP",
    "sur l'Espace client et l'Admin, et": "policy on the Client Portal and Admin, and",
    "double authentification (2FA TOTP)": "two-factor authentication (2FA TOTP)",
    "disponible.": "available.",
    "Paiements sécurisés :": "Secure payments:",
    "traités exclusivement par": "processed exclusively by",
    "Stripe (PCI-DSS Niveau 1)": "Stripe (PCI-DSS Level 1)",
    "; aucune donnée bancaire ne transite par nos serveurs.": "; no banking data goes through our servers.",
    "3. Fiabilité & haute disponibilité 24/7": "3. Reliability & high availability 24/7",
    "Surveillance en temps réel & auto-guérison :": "Real-time monitoring & self-healing:",
    "diagnostic automatisé des services critiques (base de données, téléphonie, webhooks, quotas) avec alertes administrateur.": "automated diagnostics of critical services (database, telephony, webhooks, quotas) with administrator alerts.",
    "(à partir du forfait Essentiel, dans une limite technique) ; protection anti-spam intégrée (plafond de 10 appels/heure par appelant).": "(from the Essential plan, within a technical limit); built-in anti-spam protection (cap of 10 calls/hour per caller).",
    "Continuité téléphonique :": "Phone service continuity:",
    "recharge automatique Twilio active pour éviter toute coupure de ligne, et bascule en mode prise de message si un agenda externe est temporairement indisponible.": "automatic Twilio top-up enabled to avoid any line interruption, and a switch to message-taking mode if an external calendar is temporarily unavailable.",
    "Tests automatisés (CI) :": "Automated tests (CI):",
    "vérification continue des limites de durée, de la validation anti-SSRF et du routage des appels avant chaque mise en production.": "continuous checks of duration limits, anti-SSRF validation and call routing before every production release.",
    "Document maintenu par": "Document maintained by",
    "(Ottawa, Ontario — BIN 1001814814) · Contact sécurité :": "(Ottawa, Ontario — BIN 1001814814) · Security contact:",
    "Politique de confidentialité complète": "Full privacy policy",
    "Sécurité et Loi 25 à Ottawa-Gatineau | Allo Réception": "Security and Law 25 in Ottawa-Gatineau | Allo Réception",
    "Dernière mise à jour : 29 novembre 2026": "Last updated: November 29, 2026",
    "Présentation du service": "Description of the Service",
    "Alloreception.ca est une entreprise enregistrée à Ottawa, Ontario, Canada. Le Service fournit une réceptionniste virtuelle fondée sur l'intelligence artificielle qui répond aux appels du Client 24 heures sur 24, en français et en anglais avec les forfaits payants (en français seulement avec le forfait Gratuit). Elle donne des renseignements (heures, prix, services) et, avec les forfaits Pro et Premium, prend les demandes de rendez-vous selon les consignes du Client.": "Alloreception.ca is a business registered in Ottawa, Ontario, Canada. The Service provides a virtual receptionist based on artificial intelligence that answers the Client's calls 24 hours a day, in French and English on the paid plans (in French only on the Free plan). It provides information (hours, prices, services) and, on the Pro and Premium plans, takes appointment requests according to the Client's instructions.",
    "Acceptation": "Acceptance",
    "En s'inscrivant, en créant un compte Gratuit ou en utilisant le Service, le Client accepte les présentes Conditions et la": "By signing up, creating a Free account or using the Service, the Client accepts these Terms and the",
    ". Le Client confirme être une entreprise ou un professionnel agissant à des fins commerciales.": ". The Client confirms that it is a business or a professional acting for commercial purposes.",
    "Forfaits et paiement": "Plans and payment",
    "Un forfait Gratuit et quatre forfaits payants sont offerts : Solo, Essentiel, Pro et Premium, facturés mensuellement ou annuellement, en dollars canadiens, taxes en sus. Les prix sont indiqués sur la page": "One Free plan and four paid plans are offered: Solo, Essential, Pro and Premium, billed monthly or annually, in Canadian dollars, plus taxes. Prices are listed on the page",
    "Les forfaits payants sont facturés dès le premier jour. Le mensuel est sans engagement ; l'annuel est payé d'avance pour 12 mois (voir Annulation et remboursement). Ils sont annulables en un clic depuis l'espace client.": "Paid plans are billed from the first day. Monthly billing carries no commitment; annual billing is paid in advance for 12 months (see Cancellation and refunds). Plans can be cancelled in one click from the client portal.",
    "Le forfait Gratuit comprend 3 appels gratuits de 3 min 20 s chacun (10 minutes au total), une seule fois, en français, sans carte bancaire, et un seul compte Gratuit par entreprise. Pas plus de 5 nouveaux comptes Gratuit sont ouverts par mois. Les messages sont supprimés après 30 jours, et le numéro est libéré 15 jours après l'utilisation des appels inclus, sauf passage à un forfait payant.": "The Free plan includes 3 free calls of 3 min 20 s each (10 minutes in total), one time only, in French, with no credit card, and only one Free account per business. No more than 5 new Free accounts are opened per month. Messages are deleted after 30 days, and the number is released 15 days after the included calls are used, unless the Client moves to a paid plan.",
    "Bonus : 6 appels bonus de 2 min pour les 10 premiers clients, jusqu'au 28 février 2027 (après les 3 appels gratuits, en échange de réponses à 3 questions sur l'expérience, valables 15 jours maximum).": "Bonus: 6 bonus calls of 2 min for the first 10 customers, until February 28, 2027 (after the 3 free calls, in exchange for answers to 3 questions about the experience, valid for 15 days maximum).",
    "Les paiements sont traités par Stripe ; Alloreception.ca ne conserve aucun numéro de carte.": "Payments are processed by Stripe; Alloreception.ca does not keep any card number.",
    "En cas de changement de forfait, la différence de prix est facturée tout de suite, au prorata.": "If the Client changes plans, the price difference is billed right away, prorated.",
    "Les prix peuvent être modifiés avec un préavis d'au moins 30 jours par courriel.": "Prices may be changed with at least 30 days' notice by email.",
    "Annulation et remboursement": "Cancellation and refunds",
    "Le Client peut annuler en tout temps depuis son": "The Client may cancel at any time from its",
    "ou par courriel à": "or by email at",
    ". L'annulation prend effet à la fin de la période de facturation en cours.": ". Cancellation takes effect at the end of the current billing period.",
    "Les montants déjà facturés ne sont pas remboursés, sauf pour un abonnement annuel annulé dans les 30 jours suivant le premier paiement, remboursé au prorata des jours non utilisés.": "Amounts already billed are not refunded, except for an annual subscription cancelled within 30 days of the first payment, which is refunded in proportion to the unused days.",
    "Obligations du Client": "Client's obligations",
    "Le Client s'engage :": "The Client agrees:",
    "à fournir des renseignements exacts et à jour ;": "to provide accurate and up-to-date information;",
    "à informer sa propre clientèle, si la loi l'exige, que les appels sont traités par un assistant virtuel et peuvent être enregistrés ;": "to inform its own customers, where required by law, that calls are handled by a virtual assistant and may be recorded;",
    "à ne pas utiliser le Service à des fins illégales, frauduleuses, discriminatoires ou diffamatoires ;": "not to use the Service for illegal, fraudulent, discriminatory or defamatory purposes;",
    "à ne pas confier au Service des situations d'urgence, le Service n'étant pas un service d'urgence.": "not to rely on the Service for emergency situations, as the Service is not an emergency service.",
    "Nature du Service et limites": "Nature of the Service and limits",
    "Le Service repose sur des technologies d'IA et de téléphonie fournies par des tiers. L'assistant peut mal comprendre une demande, transmettre un renseignement inexact ou manquer un rendez-vous ; des interruptions peuvent survenir. Le Service est fourni « tel quel », sans garantie de disponibilité continue ni de résultat commercial.": "The Service relies on AI and telephony technologies supplied by third parties. The assistant may misunderstand a request, give inaccurate information or miss an appointment; interruptions may occur. The Service is provided “as is”, with no guarantee of continuous availability or of any commercial result.",
    "Si le Service est interrompu par la faute d'Alloreception.ca pendant plus de 24 heures consécutives, le Client reçoit un crédit proportionnel à la durée de la panne. Alloreception.ca s'engage à corriger dans un délai raisonnable tout problème signalé.": "If the Service is interrupted through the fault of Alloreception.ca for more than 24 consecutive hours, the Client receives a credit proportional to the length of the outage. Alloreception.ca undertakes to correct any reported problem within a reasonable time.",
    "Limitation de responsabilité": "Limitation of liability",
    "Dans la mesure permise par la loi, la responsabilité totale d'Alloreception.ca envers le Client est limitée au montant payé par le Client au cours des trois mois précédant l'événement. Alloreception.ca n'est pas responsable des pertes indirectes : perte de revenus, de clientèle, de réputation ou d'occasions d'affaires.": "To the extent permitted by law, Alloreception.ca's total liability to the Client is limited to the amount paid by the Client during the three months preceding the event. Alloreception.ca is not liable for indirect losses: loss of revenue, customers, reputation or business opportunities.",
    "Propriété intellectuelle": "Intellectual property",
    "Le site, les scripts, les voix et la configuration de l'assistant demeurent la propriété d'Alloreception.ca. Les renseignements fournis par le Client demeurent la propriété du Client.": "The site, the scripts, the voices and the configuration of the assistant remain the property of Alloreception.ca. Information provided by the Client remains the property of the Client.",
    "Suspension et résiliation": "Suspension and termination",
    "Alloreception.ca peut suspendre ou résilier un compte en cas de non-paiement, d'utilisation abusive ou de violation des présentes Conditions, après avis par courriel.": "Alloreception.ca may suspend or terminate an account in the event of non-payment, abusive use or breach of these Terms, after notice by email.",
    "Modifications": "Changes",
    "Le Client sera avisé par courriel au moins 30 jours avant l'entrée en vigueur d'un changement important.": "The Client will be notified by email at least 30 days before any significant change takes effect.",
    "Droit applicable": "Governing law",
    "Les présentes Conditions sont régies par les lois de l'Ontario et les lois du Canada applicables. Tout litige sera soumis aux tribunaux de l'Ontario, district d'Ottawa. Si le Client est situé au Québec, les règles impératives du Québec, dont la Loi 25, continuent de s'appliquer.": "These Terms are governed by the laws of Ontario and the applicable laws of Canada. Any dispute will be submitted to the courts of Ontario, district of Ottawa. If the Client is located in Quebec, the mandatory rules of Quebec, including Law 25, continue to apply.",
    "Dernière mise à jour : décembre 2026": "Last updated: December 2026",
    "Qui nous sommes": "Who we are",
    "Alloreception.ca, Ottawa, Ontario.": "Alloreception.ca, Ottawa, Ontario.",
    "Responsable de la protection des renseignements personnels :": "Person responsible for the protection of personal information:",
    "le propriétaire d'Alloreception.ca,": "the owner of Alloreception.ca,",
    "Lois applicables": "Applicable laws",
    "Nous respectons la LPRPDE du Canada et, pour nos clients du Québec, la Loi 25.": "We comply with Canada's PIPEDA and, for our clients in Quebec, with Law 25.",
    "Renseignements recueillis": "Information collected",
    "Sur nos clients :": "About our clients:",
    "nom de l'entreprise, nom du responsable, courriel, téléphone, adresse, consignes d'exploitation, données de facturation (traitées par Stripe).": "business name, name of the person in charge, email, phone, address, operating instructions, billing data (processed by Stripe).",
    "Sur les personnes qui appellent nos clients :": "About people who call our clients:",
    "numéro de téléphone, nom et renseignements fournis durant l'appel, transcription écrite et résumé de l'appel. Par défaut, aucun enregistrement audio n'est conservé (sauf si le Client active l'option sur le forfait Premium, auquel cas l'appelant en est averti dès le début de l'appel).": "phone number, name and information provided during the call, written transcript and summary of the call. By default, no audio recording is kept (unless the Client turns on the option on the Premium plan, in which case the caller is notified at the very start of the call).",
    "Sur les visiteurs du site :": "About visitors to the site:",
    "données techniques usuelles (adresse IP, navigateur, pages consultées).": "standard technical data (IP address, browser, pages viewed).",
    "Provenance des demandes de contact :": "Source of contact requests:",
    "lorsque vous envoyez le formulaire de contact, nous conservons avec votre demande la campagne qui vous a amené sur le site (paramètres « utm » du lien) et la première page visitée. Si vous avez accepté les témoins publicitaires (Meta), nous conservons aussi l'identifiant de clic Facebook (« fbclid ») du lien publicitaire. Ces renseignements servent uniquement à savoir quelles publicités fonctionnent ; ils ne sont pas transmis à Meta.": "when you send the contact form, we keep with your request the campaign that brought you to the site (the link's “utm” parameters) and the first page visited. If you accepted advertising cookies (Meta), we also keep the Facebook click identifier (“fbclid”) from the ad link. This information is used only to know which ads work; it is not sent to Meta.",
    "Messages envoyés à notre Page Facebook, sur Messenger ou sur WhatsApp :": "Messages sent to our Facebook Page, on Messenger or on WhatsApp:",
    "l'identifiant que Meta vous attribue pour notre Page, votre nom affiché (WhatsApp et commentaires), le texte de votre message ou de votre commentaire et la réponse que nous vous avons envoyée. Le texte de votre message est transmis à Google Gemini uniquement pour rédiger la réponse automatique.": "the identifier Meta assigns to you for our Page, your display name (WhatsApp and comments), the text of your message or comment and the reply we sent you. The text of your message is sent to Google Gemini only to write the automatic reply.",
    "Utilisation": "Use",
    "Répondre aux appels, prendre des rendez-vous et transmettre les messages.": "Answer calls, book appointments and pass on messages.",
    "Configurer, facturer et soutenir le compte.": "Set up, bill and support the account.",
    "Améliorer la qualité de l'assistant.": "Improve the quality of the assistant.",
    "Respecter nos obligations légales.": "Meet our legal obligations.",
    "Nous ne vendons jamais de renseignements personnels.": "We never sell personal information.",
    "Données Google Agenda (Google API Services — Limited Use)": "Google Calendar data (Google API Services — Limited Use)",
    "Lorsqu'un client connecte son compte Google Agenda pour la prise de rendez-vous, Alloreception.ca accède uniquement aux disponibilités et à la création de rendez-vous demandés par l'appelant. Aucune donnée issue de Google Agenda n'est transférée, vendue ou utilisée pour entraîner, affiner ou améliorer des modèles d'intelligence artificielle.": "When a client connects their Google Calendar account for appointment booking, Alloreception.ca only accesses availability and creates the appointments requested by the caller. No data from Google Calendar is transferred, sold or used to train, fine-tune or improve artificial intelligence models.",
    "Partage": "Sharing",
    "Le Service utilise des fournisseurs qui traitent des données pour notre compte :": "The Service uses providers that process data on our behalf:",
    "téléphonie : Twilio (États-Unis) ;": "telephony: Twilio (United States);",
    "appels audio et vidéo de la messagerie interne de l'équipe dirigeante : Cloudflare (réseau mondial), qui relaie des paquets chiffrés pour permettre la connexion entre deux appareils, sans en voir le contenu ni l'enregistrer ;": "audio and video calls in the management team's internal messaging: Cloudflare (global network), which relays encrypted packets to allow two devices to connect, without seeing or recording their content;",
    "réceptionniste vocale : Vapi (États-Unis et Union européenne), qui fait appel à Anthropic pour la compréhension et les réponses (États-Unis), à ElevenLabs et Microsoft Azure pour la voix (États-Unis) ainsi qu'à Soniox et Deepgram pour la transcription de la parole en texte (États-Unis). Après l'appel, le nom, la demande et le rendez-vous sont relevés dans la transcription par Anthropic ou, en secours si cette étape échoue, par OpenAI (États-Unis) ;": "voice receptionist: Vapi (United States and European Union), which uses Anthropic for understanding and replies (United States), ElevenLabs and Microsoft Azure for the voice (United States), and Soniox and Deepgram for speech-to-text transcription (United States). After the call, the name, the request and the appointment are extracted from the transcript by Anthropic or, as a backup if that step fails, by OpenAI (United States);",
    "base de données et serveur : Supabase, avec des données stockées au Canada (Montréal) ;": "database and server: Supabase, with data stored in Canada (Montréal);",
    "paiement : Stripe (États-Unis) ;": "payment: Stripe (United States);",
    "courriels : Resend (États-Unis) ;": "email: Resend (United States);",
    "formulaire de contact du site : Web3Forms (Inde) ;": "site contact form: Web3Forms (India);",
    "protection des formulaires contre les robots : Cloudflare Turnstile (États-Unis), qui analyse l'adresse IP et des données techniques du navigateur sur les pages Contact et Forfaits ;": "protection of forms against robots: Cloudflare Turnstile (United States), which analyzes the IP address and technical browser data on the Contact and Pricing pages;",
    "protection contre les abus : notre serveur garde l'adresse IP liée à ces formulaires et à l'assistant du site pendant environ 2 jours, seulement pour limiter le nombre de demandes ;": "protection against abuse: our server keeps the IP address linked to these forms and to the site assistant for about 2 days, only to limit the number of requests;",
    "prise de rendez-vous en ligne, lorsqu'elle est offerte : Cal.com (États-Unis) ;": "online appointment booking, when offered: Cal.com (United States);",
    "statistiques de visites, sans publicité, uniquement si vous cochez « Statistiques » dans la bannière des témoins : GoatCounter (Union européenne : Finlande et Allemagne) ;": "visit statistics, with no advertising, only if you check “Analytics” in the cookie banner: GoatCounter (European Union: Finland and Germany);",
    "mesure publicitaire (pixel Meta), uniquement si vous cochez « Publicité » dans la bannière des témoins : Meta Platforms (États-Unis) ;": "advertising measurement (Meta Pixel), only if you check “Advertising” in the cookie banner: Meta Platforms (United States);",
    "réception et envoi des messages de notre Page Facebook, de Messenger et de WhatsApp : Meta Platforms (États-Unis) ;": "receiving and sending messages for our Facebook Page, Messenger and WhatsApp: Meta Platforms (United States);",
    "assistant du site, réponses automatiques sur Messenger et WhatsApp, traitement des messages texte (SMS), extraction de documents d'installation (PDF/URL) et analyse post-appel par intelligence artificielle (sans entraînement sur vos données) : Google Gemini (Google LLC, États-Unis) ;": "site assistant, automatic replies on Messenger and WhatsApp, processing of text messages (SMS), extraction of setup documents (PDF/URL) and post-call analysis by artificial intelligence (with no training on your data): Google Gemini (Google LLC, United States);",
    "hébergement du site : GitHub (États-Unis) ;": "site hosting: GitHub (United States);",
    "traduction du site dans une langue autre que le français ou l'anglais, uniquement à la demande du visiteur et jamais dans l'espace client : Google Traduction (Google LLC, États-Unis).": "translation of the site into a language other than French or English, only at the visitor's request and never in the client portal: Google Translate (Google LLC, United States).",
    "Plusieurs de ces fournisseurs sont situés hors du Canada ; les données peuvent donc y être traitées, avec des protections contractuelles. Une évaluation des facteurs relatifs à la vie privée (EFVP) est en cours.": "Several of these providers are located outside Canada; data may therefore be processed there, with contractual protections. A privacy impact assessment (PIA) is under way.",
    "Appels et consentement": "Calls and consent",
    "Par défaut, les appels ne sont pas enregistrés en audio : la conversation est transcrite par écrit, puis résumée, afin de transmettre le message au Client. Si le Client active l'enregistrement audio optionnel (forfait Premium), une annonce vocale avertit automatiquement l'appelant dès le début de l'appel. Le Client reste responsable d'informer sa propre clientèle selon les lois de son secteur.": "By default, calls are not audio recorded: the conversation is transcribed in writing, then summarized, in order to pass the message on to the Client. If the Client turns on optional audio recording (Premium plan), a voice notice automatically informs the caller at the very start of the call. The Client remains responsible for informing its own customers under the laws of its sector.",
    "Conservation": "Retention",
    "Les appels (numéro de l'appelant, transcription et résumé) sont conservés 12 mois, puis supprimés automatiquement, sauf obligation légale. Notre fournisseur Vapi en garde aussi une copie pendant une durée limitée (14 jours actuellement).": "Calls (caller's number, transcript and summary) are kept for 12 months, then deleted automatically, unless there is a legal obligation. Our provider Vapi also keeps a copy for a limited time (currently 14 days).",
    "Forfait Gratuit :": "Free plan:",
    "les messages (numéro de l'appelant, nom, raison de l'appel, transcription et résumé) sont supprimés automatiquement après 30 jours. Le numéro de téléphone d'un compte Gratuit est libéré 15 jours après l'utilisation de ses 3 appels gratuits": "messages (caller's number, name, reason for the call, transcript and summary) are deleted automatically after 30 days. The phone number of a Free account is released 15 days after its 3 free calls",
    "(et de ses éventuels appels bonus)": "(and any bonus calls)",
    ", s'il n'est pas passé à un forfait payant ; le Client en est averti par courriel 3 jours avant.": " are used, unless it has moved to a paid plan; the Client is notified by email 3 days before.",
    "Vérification du numéro (forfait Gratuit) :": "Number verification (Free plan):",
    "pour limiter le forfait Gratuit à un seul compte par entreprise, le numéro de téléphone de l'entreprise est vérifié par un code envoyé par SMS ou par appel. Nous gardons seulement une empreinte cryptographique de ce numéro (impossible à relire) (pas le numéro lui-même), même après la fermeture du compte, afin d'empêcher l'ouverture d'un 2e compte Gratuit avec le même numéro.": "to limit the Free plan to one account per business, the business's phone number is verified with a code sent by SMS or by call. We only keep a cryptographic fingerprint of this number (impossible to read back) (not the number itself), even after the account is closed, to prevent a 2nd Free account from being opened with the same number.",
    "Les données de compte sont conservées pendant l'abonnement et jusqu'à 12 mois après la fin.": "Account data is kept during the subscription and for up to 12 months after it ends.",
    "Les demandes de devis et courriels sans suite sont conservés 1 an.": "Quote requests and emails with no follow-up are kept for 1 year.",
    "Les messages et commentaires reçus sur Facebook, Messenger et WhatsApp sont conservés 12 mois, puis supprimés automatiquement.": "Messages and comments received on Facebook, Messenger and WhatsApp are kept for 12 months, then deleted automatically.",
    "Sécurité": "Security",
    "Accès protégé par mot de passe, chiffrement des données en transit, accès restreint aux personnes qui en ont besoin. Tout incident de confidentialité sera signalé aux personnes concernées et aux autorités compétentes lorsque la loi l'exige.": "Password-protected access, encryption of data in transit, access limited to people who need it. Any confidentiality incident will be reported to the people concerned and to the competent authorities where required by law.",
    "Vos droits": "Your rights",
    "Toute personne peut demander l'accès à ses renseignements, leur correction ou leur suppression, ou retirer son consentement, en écrivant à": "Anyone may request access to their information, its correction or its deletion, or withdraw their consent, by writing to",
    ". Réponse sous 30 jours.": ". We reply within 30 days.",
    "Supprimer vos données Facebook, Messenger ou WhatsApp": "Delete your Facebook, Messenger or WhatsApp data",
    "Pour faire supprimer les messages et commentaires que vous avez envoyés à notre Page Facebook, sur Messenger ou sur WhatsApp, ainsi que nos réponses :": "To have the messages and comments you sent to our Facebook Page, on Messenger or on WhatsApp deleted, along with our replies:",
    "écrivez « Supprimer mes données » à": "write “Delete my data” to",
    ", ou envoyez ce message à notre Page sur Messenger ;": ", or send that message to our Page on Messenger;",
    "indiquez le nom de votre profil Facebook ou votre numéro WhatsApp, pour que nous retrouvions vos messages ;": "give the name of your Facebook profile or your WhatsApp number, so that we can find your messages;",
    "nous supprimons vos données de nos systèmes dans les 30 jours et nous vous confirmons la suppression.": "we delete your data from our systems within 30 days and confirm the deletion to you.",
    "Les messages restent aussi dans votre propre application Facebook, Messenger ou WhatsApp : vous pouvez les y effacer vous-même.": "The messages also remain in your own Facebook, Messenger or WhatsApp app: you can delete them there yourself.",
    "Cette politique peut être mise à jour ; la date de la dernière version est indiquée en haut du document.": "This policy may be updated; the date of the latest version is shown at the top of the document.",

    // Témoins (politique de confidentialité)
    "Témoins": "Cookies",
    "Le site fonctionne sans témoins facultatifs. Seuls les témoins nécessaires sont toujours utilisés : la connexion à l'espace client et le souvenir de vos choix.": "The site works without optional cookies. Only the necessary cookies are always used: signing in to the Client Portal and remembering your choices.",
    "Deux catégories sont facultatives. Elles restent désactivées tant que vous ne les cochez pas dans la bannière :": "Two categories are optional. They stay off until you check them in the banner:",
    "Statistiques (GoatCounter) :": "Analytics (GoatCounter):",
    "compter les pages vues pour améliorer le site. GoatCounter ne sert pas à la publicité.": "counting page views to improve the site. GoatCounter is not used for advertising.",
    "Publicité (Meta) :": "Advertising (Meta):",
    "le pixel Meta mesure l'efficacité de nos annonces Facebook et Instagram et permet à Meta de vous montrer à nouveau nos annonces. Meta peut relier ces données à votre compte Facebook ou Instagram.": "the Meta Pixel measures the effectiveness of our Facebook and Instagram ads and allows Meta to show you our ads again. Meta may link this data to your Facebook or Instagram account.",
    "Vous pouvez changer d'avis à tout moment :": "You can change your mind at any time:",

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
    "Disponible avec Essentiel.": "Available with Essentiel.",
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

  function traduireTexteFRversEN(txt) {
    var trim = txt.replace(/\s+/g, " ").trim();
    if (!trim) return null;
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
          if (el[cle] === undefined) {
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
