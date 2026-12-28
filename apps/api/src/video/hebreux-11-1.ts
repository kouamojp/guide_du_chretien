/** Vidéo d'essai. Le verset n'est pas écrit ici : il vient de la table bible_verses. */
export interface Scene {
  /** Texte dit par la voix et affiché en sous-titre. Absent : la scène montre et lit le verset. */
  text?: string;
  /** Description de l'image, en anglais : les modèles la suivent mieux. */
  image: string;
  /** Mouvement du plan animé. Absent : image fixe avec un lent zoom. */
  motion?: string;
  /** Affiche le nom de l'application. */
  brand?: boolean;
}

export interface Storyboard {
  slug: string;
  book: string;
  chapter: number;
  verse: number;
  voiceStyle: string;
  imageStyle: string;
  scenes: Scene[];
}

export const storyboard: Storyboard = {
  slug: 'hebreux-11-1',
  book: 'HEB', chapter: 11, verse: 1,
  voiceStyle: 'Warm, calm and close, like a trusted friend speaking softly in the early morning. Unhurried, natural French.',
  imageStyle:
    'Vertical cinematic photograph, realistic, soft film grain, warm golden light against deep violet-black shadows. '
    + 'No text, no lettering, no logo, no halo, no dome, no minaret, no modern building.',
  scenes: [
    {
      text: 'Tu attends une réponse, et rien ne semble bouger ?',
      image: 'A Central African man in his thirties, linen shirt, seated at a wooden table before dawn, a single candle, looking toward a dark window, thoughtful and tired.',
      motion: 'He slowly lifts his eyes toward the window as the first light of dawn touches his face. The candle flame flickers. Very slow push-in.',
    },
    {
      text: 'Bienvenue sur Le Guide du Chrétien. Aujourd’hui, une parole sur la foi.',
      image: 'Sunrise over wide empty hills with mist in the valleys, open sky filling the upper two thirds.',
      brand: true,
    },
    {
      text: 'Dans la lettre aux Hébreux, au chapitre 11, il est écrit :',
      image: 'A rolled ancient papyrus scroll and a clay oil lamp on a rough wooden table, close view, the scroll closed.',
    },
    { image: 'A narrow stone path climbing a hill and disappearing into morning mist, first sunlight ahead.' },
    {
      text: 'La foi n’est pas un vague optimisme. C’est t’appuyer sur la parole de Dieu avant d’en voir l’accomplissement.',
      image: 'Close view of a Central African woman’s hands resting on a closed leather-bound book on her lap, window light.',
    },
    {
      text: 'Noé a construit l’arche avant de voir le déluge. Abraham est parti sans savoir où il allait.',
      image: 'An elderly man of the ancient Near East in simple woollen robes, seen from behind, walking with a staff across a vast dry plain at dawn, a few goats and tents far behind him.',
      motion: 'He walks steadily away from the camera toward the bright horizon, robe moving in the wind, light dust at his feet. Slow follow shot.',
    },
    {
      text: 'Prie avec moi : Seigneur, affermis ma confiance en toi. Amen.',
      image: 'A Central African woman in her fifties, eyes closed, hands joined, praying peacefully near a window at dawn.',
    },
    {
      text: 'Aujourd’hui, écris une chose que tu espères, et confie-la à Dieu.',
      image: 'Over-the-shoulder view of a young Central African man holding a pen above a blank notebook page, morning light on a wooden table.',
    },
    {
      text: 'Que Dieu te garde. À demain.',
      image: 'Full sunrise above calm hills, a few birds far away, very open golden sky.',
      brand: true,
    },
  ],
};
