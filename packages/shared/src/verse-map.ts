/**
 * Correspondance entre la numérotation de la Louis Segond et celle de la Berean Standard Bible.
 * Seules les différences sont listées, sous la forme « français=anglais ».
 * De même longueur, les deux côtés se suivent verset par verset. Sinon, le groupe entier se correspond :
 * le titre d'un psaume, compté à part en français, fait partie du premier verset en anglais.
 * Rien après le signe égal : le verset n'existe pas dans la Bible anglaise, qui le donne en note.
 */
const differences: Record<string, string> = {
  EXO: '7:26-29=8:1-4 8:1-28=8:5-32',
  LEV: '5:20-26=6:1-7 6:1-23=6:8-30',
  NUM: '30:1=29:40 30:2-17=30:1-16',
  '1SA': '20:42-43=20:42 24:1=23:29 24:2-23=24:1-22',
  '1KI': '22:43-44=22:43 22:45-54=22:44-53',
  '2CH': '13:23=14:1 14:1-14=14:2-15',
  JOB: '34:36=34:36-37 39:1-3=38:39-41 39:4-33=39:1-30 39:34-38=40:1-5 40:1-19=40:6-24 40:20-28=41:1-9 '
    + '41:1-25=41:10-34',
  PSA: '3:1-2=3:1 3:3-9=3:2-8 4:1-2=4:1 4:3-9=4:2-8 5:1-2=5:1 5:3-13=5:2-12 6:1-2=6:1 6:3-11=6:2-10 7:1-2=7:1 '
    + '7:3-18=7:2-17 8:1-2=8:1 8:3-10=8:2-9 9:1-2=9:1 9:3-21=9:2-20 12:1-2=12:1 12:3-9=12:2-8 13:1-2=13:1 '
    + '13:3-5=13:2-4 13:6=13:5-6 18:1-2=18:1 18:3-51=18:2-50 19:1-2=19:1 19:3-15=19:2-14 20:1-2=20:1 '
    + '20:3-10=20:2-9 21:1-2=21:1 21:3-14=21:2-13 22:1-2=22:1 22:3-32=22:2-31 30:1-2=30:1 30:3-13=30:2-12 '
    + '31:1-2=31:1 31:3-25=31:2-24 34:1-2=34:1 34:3-23=34:2-22 36:1-2=36:1 36:3-13=36:2-12 38:1-2=38:1 '
    + '38:3-23=38:2-22 39:1-2=39:1 39:3-14=39:2-13 40:1-2=40:1 40:3-18=40:2-17 41:1-2=41:1 41:3-14=41:2-13 '
    + '42:1-2=42:1 42:3-12=42:2-11 44:1-2=44:1 44:3-27=44:2-26 45:1-2=45:1 45:3-18=45:2-17 46:1-2=46:1 '
    + '46:3-12=46:2-11 47:1-2=47:1 47:3-10=47:2-9 48:1-2=48:1 48:3-15=48:2-14 49:1-2=49:1 49:3-21=49:2-20 '
    + '51:1-3=51:1 51:4-21=51:2-19 52:1-3=52:1 52:4-11=52:2-9 53:1-2=53:1 53:3-7=53:2-6 54:1-3=54:1 '
    + '54:4-9=54:2-7 55:1-2=55:1 55:3-24=55:2-23 56:1-2=56:1 56:3-14=56:2-13 57:1-2=57:1 57:3-12=57:2-11 '
    + '58:1-2=58:1 58:3-12=58:2-11 59:1-2=59:1 59:3-18=59:2-17 60:1-3=60:1 60:4-14=60:2-12 61:1-2=61:1 '
    + '61:3-9=61:2-8 62:1-2=62:1 62:3-13=62:2-12 63:1-2=63:1 63:3-12=63:2-11 64:1-2=64:1 64:3-11=64:2-10 '
    + '65:1-2=65:1 65:3-14=65:2-13 67:1-2=67:1 67:3-8=67:2-7 68:1-2=68:1 68:3-36=68:2-35 69:1-2=69:1 '
    + '69:3-37=69:2-36 70:1-2=70:1 70:3-6=70:2-5 75:1-2=75:1 75:3-11=75:2-10 76:1-2=76:1 76:3-13=76:2-12 '
    + '77:1-2=77:1 77:3-21=77:2-20 80:1-2=80:1 80:3-20=80:2-19 81:1-2=81:1 81:3-17=81:2-16 83:1-2=83:1 '
    + '83:3-19=83:2-18 84:1-2=84:1 84:3-13=84:2-12 85:1-2=85:1 85:3-14=85:2-13 88:1-2=88:1 88:3-19=88:2-18 '
    + '89:1-2=89:1 89:3-53=89:2-52 92:1-2=92:1 92:3-16=92:2-15 102:1-2=102:1 102:3-29=102:2-28 108:1-2=108:1 '
    + '108:3-14=108:2-13 140:1-2=140:1 140:3-14=140:2-13 142:1-2=142:1 142:3-8=142:2-7',
  ECC: '4:17=5:1 5:1-19=5:2-20 12:1-2=11:9-10 12:3-16=12:1-14',
  SOL: '7:1=6:13 7:2-14=7:1-13',
  ISA: '8:23=9:1 9:1-20=9:2-21 63:19=63:19-64:1 64:1-11=64:2-12',
  EZE: '21:1-5=20:45-49 21:6-37=21:1-32',
  HOS: '2:1-2=1:10-11 2:3-25=2:1-23 12:1=11:12 12:2-15=12:1-14',
  JON: '2:1=1:17 2:2-11=2:1-10',
  MIC: '4:14=5:1 5:1-14=5:2-15',
  NAH: '2:1=1:15 2:2-14=2:1-13',
  MAT: '17:21= 18:11= 23:14=',
  MAR: '7:16= 9:43-44=9:43 9:45-46=9:45 9:50-51=9:50 10:52-53=10:52 11:26= 15:28=',
  LUK: '17:36= 23:17=',
  JOH: '5:4=',
  ACT: '8:37= 15:34= 19:40=19:40-41 24:7= 28:29=',
  ROM: '16:24=',
  '2CO': '13:12=13:12-13 13:13=13:14',
  '3JO': '1:14-15=1:14',
  REV: '12:17-18=12:17',
};

export interface VersePlace {
  book: string;
  chapter: number;
  verse: number;
}

type Table = Map<string, VersePlace[]>;
const keyOf = (p: VersePlace) => `${p.book} ${p.chapter}:${p.verse}`;

function range(book: string, text: string): VersePlace[] {
  if (!text) return [];
  const [, c = '', from = '', c2, to] = /^(\d+):(\d+)(?:-(?:(\d+):)?(\d+))?$/.exec(text)!;
  const chapter = Number(c);
  // Un groupe à cheval sur deux chapitres ne compte que ses deux bouts (Ésaïe 63:19-64:1).
  if (c2) return [{ book, chapter, verse: Number(from) }, { book, chapter: Number(c2), verse: Number(to) }];
  return Array.from({ length: Number(to ?? from) - Number(from) + 1 }, (_, i) => ({ book, chapter, verse: Number(from) + i }));
}

const toEn: Table = new Map();
const toFr: Table = new Map();
const link = (table: Table, from: VersePlace, to: VersePlace[]) =>
  table.set(keyOf(from), [...(table.get(keyOf(from)) ?? []), ...to]);

for (const [book, list] of Object.entries(differences)) {
  for (const pair of list.split(' ')) {
    const [left = '', right = ''] = pair.split('=');
    const fr = range(book, left);
    const en = range(book, right);
    const same = fr.length === en.length;
    fr.forEach((p, i) => link(toEn, p, same ? [en[i]!] : en));
    en.forEach((p, i) => link(toFr, p, same ? [fr[i]!] : fr));
  }
}

/** Versets anglais d'un verset de la Louis Segond. Vide s'il n'existe pas en anglais. */
export const toEnglish = (p: VersePlace): VersePlace[] => toEn.get(keyOf(p)) ?? [p];
/** Versets de la Louis Segond qui correspondent à un verset anglais. */
export const toFrench = (p: VersePlace): VersePlace[] => toFr.get(keyOf(p)) ?? [p];

/** Le verset qui représente un groupe : dans un psaume, celui qui suit le titre. */
export const mainVerse = (group: VersePlace[]) => (group[0]?.book === 'PSA' ? group.at(-1) : group[0]);
