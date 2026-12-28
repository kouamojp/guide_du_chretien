/** Noms français des livres utilisés dans les contenus. Compléter en ajoutant des contenus. */
export const bookNames: Record<string, string> = {
  JOS: 'Josué',
  PSA: 'Psaumes',
  PRO: 'Proverbes',
  MAR: 'Marc',
  ROM: 'Romains',
  HEB: 'Hébreux',
  JAM: 'Jacques',
};

/**
 * Brouillons de démonstration, à faire relire avant toute mise en ligne.
 * Le texte du verset n'est jamais écrit ici : il vient de la table bible_verses.
 */
export const drafts = [
  {
    book: 'HEB', chapter: 11, verse: 1,
    explanation:
      "La foi n'est pas un vague optimisme. L'auteur parle d'une assurance : on s'appuie sur la parole de Dieu avant d'en voir l'accomplissement. La suite du chapitre le montre avec Abel, Noé, Abraham et d'autres, qui ont avancé sans tout voir.",
    prayer:
      "Seigneur, tu connais ce que j'espère et ce que je n'arrive pas encore à voir. Affermis ma confiance en toi. Apprends-moi à m'appuyer sur ta parole plutôt que sur mes seules impressions. Amen.",
    meditation: "Qu'est-ce que j'attends en ce moment ? Est-ce que je le porte seul, ou est-ce que je le remets à Dieu ?",
    action: "Écrivez une chose que vous espérez et confiez-la à Dieu dans une courte prière.",
  },
  {
    book: 'ROM', chapter: 10, verse: 17,
    explanation:
      "Paul rappelle d'où vient la foi : on ne la fabrique pas à force de volonté, elle naît de l'écoute. Prendre le temps d'entendre la parole de Christ, c'est donc nourrir sa foi à la source.",
    prayer:
      "Père, il y a beaucoup de voix autour de moi. Donne-moi un cœur attentif à la tienne. Que ta parole descende en moi et y fasse grandir la foi. Amen.",
    meditation: "Quelle voix est-ce que j'écoute en premier le matin, et quelle trace laisse-t-elle dans ma journée ?",
    action: "Lisez à voix haute quelques versets d'un Évangile, lentement, avant d'ouvrir vos messages.",
  },
  {
    book: 'MAR', chapter: 9, verse: 24,
    explanation:
      "Un père vient demander de l'aide pour son enfant. Il croit et il doute dans la même phrase, et il le dit à Jésus sans rien cacher. Jésus ne le renvoie pas : il secourt son enfant.",
    prayer:
      "Seigneur Jésus, je crois, et pourtant je doute encore. Je ne veux pas te le cacher. Viens au secours de mon incrédulité et reste près de ceux que j'aime. Amen.",
    meditation: "Quel doute est-ce que je n'ose pas dire à Dieu ?",
    action: "Dites ce doute à Dieu avec vos propres mots, ou parlez-en à une personne de confiance.",
  },
  {
    book: 'PSA', chapter: 119, verse: 105,
    explanation:
      "Une lampe tenue à la main n'éclaire pas toute la route : elle montre où poser le pied. Le psalmiste parle ainsi de la parole de Dieu. Elle donne assez de lumière pour avancer, même quand la suite reste cachée.",
    prayer:
      "Seigneur, je voudrais souvent connaître tout le chemin. Donne-moi la lumière pour le pas d'aujourd'hui, et le courage de le faire. Amen.",
    meditation: "Quel est le prochain pas que je vois déjà clairement ?",
    action: "Faites aujourd'hui un petit pas que vous remettiez à plus tard.",
  },
  {
    book: 'PRO', chapter: 3, verse: 5,
    explanation:
      "Ce proverbe ne demande pas de cesser de réfléchir. Il met en garde contre l'idée que notre seule intelligence suffit. Se confier de tout son cœur, c'est aussi soumettre à Dieu ses raisonnements et ses décisions.",
    prayer:
      "Éternel, je te remets les décisions que je dois prendre. Éclaire mon intelligence et garde-moi de m'y enfermer. Amen.",
    meditation: "Dans quelle décision est-ce que j'avance sans avoir demandé conseil ?",
    action: "Avant une décision importante, priez et demandez l'avis d'une personne sage.",
  },
  {
    book: 'JAM', chapter: 2, verse: 17,
    explanation:
      "Juste avant, Jacques donne un exemple : dire « allez en paix » à quelqu'un qui a faim, sans rien lui donner, ne sert à rien. La foi vivante se voit dans des gestes concrets envers les autres.",
    prayer:
      "Seigneur, ouvre mes yeux sur les besoins de ceux qui m'entourent. Que ma foi ne reste pas en paroles, mais devienne service. Amen.",
    meditation: "Qui, près de moi, a besoin d'un geste plutôt que d'un conseil ?",
    action: "Rendez aujourd'hui un service précis à une personne, sans rien attendre en retour.",
  },
  {
    book: 'JOS', chapter: 1, verse: 9,
    explanation:
      "Moïse est mort et Josué doit conduire le peuple à sa place. Dieu ne lui promet pas une tâche facile. Il fonde son courage sur une présence : « l'Éternel, ton Dieu, est avec toi ».",
    prayer:
      "Éternel, tu connais ce qui m'effraie. Rappelle-moi que tu es présent là où je vais. Donne-moi la force d'avancer aujourd'hui. Amen.",
    meditation: "Qu'est-ce qui changerait dans ma journée si je me souvenais que Dieu est avec moi ?",
    action: "Relisez ce verset avant le moment de la journée que vous redoutez le plus.",
  },
];
