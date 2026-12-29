export const langs = ['fr', 'en'] as const;
export type Lang = (typeof langs)[number];
export const isLang = (value: unknown): value is Lang => langs.includes(value as Lang);
export const langNames: Record<Lang, string> = { fr: 'Français', en: 'English' };

/**
 * Première langue prise en charge dans un en-tête Accept-Language ou une langue d'appareil (« en-US »).
 * Le français sert de repli.
 */
export function pickLang(accepted: string | null | undefined): Lang {
  const wanted = (accepted ?? '')
    .split(',')
    .map((part, i) => {
      const [tag = '', ...options] = part.trim().toLowerCase().split(';');
      const q = options.map((o) => /^\s*q=([\d.]+)$/.exec(o)?.[1]).find(Boolean);
      return { lang: tag.split(/[-_]/)[0], q: q === undefined ? 1 : Number(q), i };
    })
    .filter((w) => w.q > 0)
    .sort((a, b) => b.q - a.q || a.i - b.i);
  return wanted.map((w) => w.lang).find(isLang) ?? 'fr';
}

const count = (n: number, lang: Lang, one: string, many: string) =>
  `${n.toLocaleString(lang)} ${(lang === 'fr' ? n > 1 : n !== 1) ? many : one}`;

/** Textes français. Ils fixent les clés : TypeScript refuse une traduction incomplète. */
const fr = {
  brand: 'Le Guide du Chrétien',
  tagline: 'Un verset, une explication et une prière pour chaque jour.',
  retry: 'Réessayer',
  back: 'Retour',
  close: 'Fermer',
  loading: 'Chargement',
  cancel: 'Annuler',
  wait: 'Un instant...',
  signIn: 'Se connecter',
  signUp: 'Créer mon compte',
  signOut: 'Se déconnecter',
  openBible: 'Ouvrir la Bible',
  nav: {
    label: 'Principale', today: 'Aujourd’hui', bible: 'Bible', favorites: 'Favoris', admin: 'Administration',
  },
  /** Affiché sous un commentaire qui n'est pas encore traduit. */
  frenchCommentary: '',
  bibleVersion: 'Louis Segond 1910',
  notFound: {
    title: 'Page introuvable',
    heading: 'Cette page n’existe pas',
    text: 'L’adresse est peut-être incomplète, ou la page a été déplacée.',
    home: 'Revenir à l’accueil',
  },
  today: {
    failed: 'Le verset du jour n’a pas pu s’afficher',
    line: (day: string, theme: string) => `${day}, thème : ${theme.toLowerCase()}`,
    hello: (name: string) => `Bonjour ${name}`,
    label: 'Le verset du jour',
  },
  leaf: {
    read: 'Lire le chapitre',
    understand: 'Comprendre',
    pray: 'Prier',
    meditate: 'Méditer',
    act: 'Agir aujourd’hui',
    draft: 'Commentaire provisoire, en attente de relecture.',
  },
  landing: {
    title: ['La Parole de Dieu.', 'Dans ta poche.', 'Chaque jour.'],
    intro: 'Chaque matin, un verset de la Bible, de quoi le comprendre, une prière, une question à méditer et un geste à poser.',
    example: 'Exemple d’une journée',
    sample: {
      verse: 'Ta parole est une lampe à mes pieds, Et une lumière sur mon sentier.',
      explanation: 'Quelques phrases simples pour situer le passage et en saisir le sens.',
      prayer: 'Une courte prière inspirée du verset, à dire telle quelle ou avec vos mots.',
      meditation: 'Une question à garder avec vous.',
      action: 'Un geste concret, faisable dans la journée.',
    },
    themes: 'Douze thèmes, un pas à la fois',
    moreThemes: 'Les autres thèmes ouvriront à mesure que leurs textes seront prêts.',
    reviewed: 'Chaque commentaire est relu avant d’être publié.',
    bibleTitle: 'Toute la Bible à lire',
    bibleText: 'Les 66 livres de la Louis Segond 1910, avec la recherche, même sans compte. Avec un compte, gardez vos versets favoris.',
    soonTitle: 'Bientôt',
    soonText: 'Un rappel chaque matin et la lecture sans connexion.',
    closing: 'Commencez par le verset d’aujourd’hui',
  },
  auth: {
    name: 'Prénom ou nom',
    email: 'Adresse e-mail',
    password: 'Mot de passe',
    passwordHint: '8 caractères minimum.',
    show: 'Afficher',
    hide: 'Masquer',
    showPassword: 'Afficher le mot de passe',
    hidePassword: 'Masquer le mot de passe',
    goal: 'Mon objectif principal',
    choose: 'Choisir',
    consent: 'J’accepte que mon nom, mon e-mail et mon objectif soient enregistrés pour utiliser l’application. Je peux supprimer mon compte à tout moment.',
    already: 'Déjà inscrit ?',
    notYet: 'Pas encore de compte ?',
  },
  account: {
    delete: 'Supprimer mon compte',
    confirmTitle: 'Supprimer mon compte ?',
    confirmText: 'Votre compte et vos données seront effacés définitivement.',
    confirm: 'Supprimer',
  },
  favorites: {
    title: 'Mes favoris',
    failed: 'Vos favoris n’ont pas pu s’afficher',
    empty: 'Aucun verset gardé pour l’instant. Pendant votre lecture, touchez un verset pour l’ajouter ici.',
    add: 'Ajouter aux favoris',
    remove: 'Retirer des favoris',
    /** Libellé lu par les lecteurs d'écran. */
    named: (action: string, verse: string) => `${action} : ${verse}`,
    signIn: 'Se connecter pour le garder',
  },
  bible: {
    title: 'La Bible',
    description: 'Lire et chercher dans la Bible Louis Segond 1910.',
    failed: 'La Bible n’a pas pu s’afficher',
    old: 'Ancien Testament',
    new: 'Nouveau Testament',
    source: 'Louis Segond 1910, domaine public.',
    allBooks: 'Tous les livres',
    chooseChapter: 'Choisir un chapitre',
    chapter: (n: number | string) => `Chapitre ${n}`,
    allChapters: (book: string) => `${book}, tous les chapitres`,
    turn: 'Changer de chapitre',
    verse: (n: number, kept: boolean) => `Verset ${n}${kept ? ', dans vos favoris' : ''}`,
    verseHint: 'Touchez pour l’ajouter aux favoris ou l’en retirer',
    chosen: 'Verset choisi',
  },
  search: {
    title: 'Chercher dans la Bible',
    label: 'Chercher un mot ou un passage',
    placeholder: 'berger, ou Jean 3:16',
    submit: 'Chercher',
    read: (place: string) => `Lire ${place}`,
    none: 'Aucun verset ne contient tous ces mots. Essayez avec un seul mot, ou son début.',
    verses: (n: number) => count(n, 'fr', 'verset', 'versets'),
    pages: 'Pages de résultats',
    previous: 'Page précédente',
    next: 'Page suivante',
    more: 'Voir plus',
    moreFailed: 'La suite n’a pas pu être chargée. Réessayez.',
    backToBooks: 'Revenir à la liste des livres',
  },
  errors: {
    unknown: 'Une erreur est survenue. Réessayez.',
    network: 'Connexion impossible. Vérifiez votre réseau et réessayez.',
    unavailable: 'Le service ne répond pas. Réessayez dans un instant.',
    invalidRequest: 'Requête invalide.',
    notFound: 'Adresse introuvable.',
    checkFields: 'Vérifiez les champs indiqués.',
    tooMany: 'Trop de tentatives. Réessayez dans quelques minutes.',
    signInFirst: 'Connectez-vous pour continuer.',
    emailTaken: 'Un compte existe déjà avec cette adresse. Connectez-vous.',
    badLogin: 'E-mail ou mot de passe incorrect.',
    noVerseToday: 'Le verset du jour n’est pas encore disponible.',
    searchTooShort: 'Écrivez un mot d’au moins deux lettres, ou une référence comme Jean 3:16.',
    noChapter: 'Ce chapitre n’existe pas dans la Louis Segond 1910.',
    noVerse: 'Verset introuvable.',
    emailInvalid: 'Adresse e-mail invalide.',
    nameMissing: 'Indiquez votre prénom ou votre nom.',
    nameLong: 'Ce nom est trop long.',
    passwordShort: 'Le mot de passe doit contenir au moins 8 caractères.',
    passwordLong: 'Ce mot de passe est trop long.',
    passwordMissing: 'Saisissez votre mot de passe.',
    goalMissing: 'Choisissez un objectif.',
    timezoneUnknown: 'Fuseau horaire inconnu.',
    consentMissing: 'Votre accord est nécessaire pour créer un compte.',
  },
};

export type Dictionary = typeof fr;
export type ErrorKey = keyof Dictionary['errors'];

const en: Dictionary = {
  brand: 'Le Guide du Chrétien',
  tagline: 'A verse, an explanation and a prayer for every day.',
  retry: 'Try again',
  back: 'Back',
  close: 'Close',
  loading: 'Loading',
  cancel: 'Cancel',
  wait: 'One moment...',
  signIn: 'Sign in',
  signUp: 'Create my account',
  signOut: 'Sign out',
  openBible: 'Open the Bible',
  nav: { label: 'Main', today: 'Today', bible: 'Bible', favorites: 'Favorites', admin: 'Administration' },
  frenchCommentary: 'The commentary is in French for now. The English version is on its way.',
  bibleVersion: 'Berean Standard Bible',
  notFound: {
    title: 'Page not found',
    heading: 'This page doesn’t exist',
    text: 'The address may be incomplete, or the page may have moved.',
    home: 'Back to the home page',
  },
  today: {
    failed: 'Today’s verse couldn’t be displayed',
    line: (day, theme) => `${day}, theme: ${theme.toLowerCase()}`,
    hello: (name) => `Hello ${name}`,
    label: 'Today’s verse',
  },
  leaf: {
    read: 'Read the chapter',
    understand: 'Understand',
    pray: 'Pray',
    meditate: 'Meditate',
    act: 'Act today',
    draft: 'Draft commentary, awaiting review.',
  },
  landing: {
    title: ['The Word of God.', 'In your pocket.', 'Every day.'],
    intro: 'Every morning, a Bible verse, help to understand it, a prayer, a question to ponder and one thing to do.',
    example: 'Example of a day',
    sample: {
      verse: 'Your word is a lamp to my feet and a light to my path.',
      explanation: 'A few simple sentences to place the passage and grasp its meaning.',
      prayer: 'A short prayer inspired by the verse, to say as it is or in your own words.',
      meditation: 'A question to carry with you.',
      action: 'One concrete thing you can do during the day.',
    },
    themes: 'Twelve themes, one step at a time',
    moreThemes: 'The other themes will open as their texts are ready.',
    reviewed: 'Every commentary is reviewed before it is published.',
    bibleTitle: 'The whole Bible to read',
    bibleText: 'All 66 books of the Berean Standard Bible, with search, even without an account. With an account, you can keep your favorite verses.',
    soonTitle: 'Coming soon',
    soonText: 'A reminder every morning, and offline reading.',
    closing: 'Start with today’s verse',
  },
  auth: {
    name: 'First name or full name',
    email: 'Email address',
    password: 'Password',
    passwordHint: 'At least 8 characters.',
    show: 'Show',
    hide: 'Hide',
    showPassword: 'Show password',
    hidePassword: 'Hide password',
    goal: 'My main goal',
    choose: 'Choose',
    consent: 'I agree that my name, email and goal are stored so I can use the app. I can delete my account at any time.',
    already: 'Already have an account?',
    notYet: 'No account yet?',
  },
  account: {
    delete: 'Delete my account',
    confirmTitle: 'Delete my account?',
    confirmText: 'Your account and your data will be permanently deleted.',
    confirm: 'Delete',
  },
  favorites: {
    title: 'My favorites',
    failed: 'Your favorites couldn’t be displayed',
    empty: 'No verses kept yet. While reading, tap a verse to add it here.',
    add: 'Add to favorites',
    remove: 'Remove from favorites',
    named: (action, verse) => `${action}: ${verse}`,
    signIn: 'Sign in to keep it',
  },
  bible: {
    title: 'The Bible',
    description: 'Read and search the Berean Standard Bible.',
    failed: 'The Bible couldn’t be displayed',
    old: 'Old Testament',
    new: 'New Testament',
    source: 'Berean Standard Bible, public domain.',
    allBooks: 'All books',
    chooseChapter: 'Choose a chapter',
    chapter: (n) => `Chapter ${n}`,
    allChapters: (book) => `${book}, all chapters`,
    turn: 'Change chapter',
    verse: (n, kept) => `Verse ${n}${kept ? ', in your favorites' : ''}`,
    verseHint: 'Tap to add it to your favorites or remove it',
    chosen: 'Selected verse',
  },
  search: {
    title: 'Search the Bible',
    label: 'Search for a word or passage',
    placeholder: 'shepherd, or John 3:16',
    submit: 'Search',
    read: (place) => `Read ${place}`,
    none: 'No verse contains all these words. Try a single word, or how it starts.',
    verses: (n) => count(n, 'en', 'verse', 'verses'),
    pages: 'Result pages',
    previous: 'Previous page',
    next: 'Next page',
    more: 'Show more',
    moreFailed: 'The rest couldn’t be loaded. Try again.',
    backToBooks: 'Back to the list of books',
  },
  errors: {
    unknown: 'Something went wrong. Try again.',
    network: 'Couldn’t connect. Check your network and try again.',
    unavailable: 'The service isn’t responding. Try again in a moment.',
    invalidRequest: 'Invalid request.',
    notFound: 'Address not found.',
    checkFields: 'Check the highlighted fields.',
    tooMany: 'Too many attempts. Try again in a few minutes.',
    signInFirst: 'Sign in to continue.',
    emailTaken: 'An account already exists with this address. Sign in.',
    badLogin: 'Incorrect email or password.',
    noVerseToday: 'Today’s verse isn’t available yet.',
    searchTooShort: 'Enter a word of at least two letters, or a reference such as John 3:16.',
    noChapter: 'This chapter doesn’t exist in the Berean Standard Bible.',
    noVerse: 'Verse not found.',
    emailInvalid: 'Invalid email address.',
    nameMissing: 'Enter your first name or full name.',
    nameLong: 'This name is too long.',
    passwordShort: 'The password must be at least 8 characters long.',
    passwordLong: 'This password is too long.',
    passwordMissing: 'Enter your password.',
    goalMissing: 'Choose a goal.',
    timezoneUnknown: 'Unknown time zone.',
    consentMissing: 'Your agreement is needed to create an account.',
  },
};

export const dictionaries: Record<Lang, Dictionary> = { fr, en };

/** Traduit une clé d'erreur. Un texte déjà rédigé, comme ceux de l'administration, reste tel quel. */
export const errorText = (lang: Lang, message: string): string =>
  Object.hasOwn(fr.errors, message) ? dictionaries[lang].errors[message as ErrorKey] : message;
