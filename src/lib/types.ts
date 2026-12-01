/**
 * Contrat TypeScript de `data/philo.json` (schemaVersion 1.0.0).
 *
 * Le fichier est un instantané généré : le site ne le modifie pas et n'appelle
 * pas l'API Notion. Le schéma jumeau est `data/philo.schema.json`.
 * Les libellés de statut, de typologie et de précision sont ceux des sélecteurs
 * Notion (pas les identifiants techniques de l'artefact d'exemple).
 *
 * `annee` est l'année historique usuelle : -460 signifie 460 av. J.-C.
 * Ce n'est pas l'année astronomique ISO (où 1 av. J.-C. = 0).
 */

export const SCHEMA_VERSION = "1.1.0" as const;

export type Statut = "Brouillon" | "À revoir" | "Validé" | "Non publié";

export type Confiance = "haute" | "moyenne" | "basse";

export type PrecisionDate =
  | "jour"
  | "mois"
  | "année"
  | "décennie"
  | "siècle"
  | "incertaine";

export type RoleCorpus =
  | "sujet principal"
  | "cité récurrent"
  | "cité ponctuel"
  | "à classer";

export type RoleSeance = "sujet principal" | "cité";

export type Corpus = "Contre-Histoire" | "Brève encyclopédie";

export type TypologieLien =
  | "Onfray explicite"
  | "Onfray implicite (suggéré)"
  | "Historique externe";

export type SousTypeLien =
  | "disciple"
  | "lecteur"
  | "procède de"
  | "enracinement"
  | "reprise de concept"
  | "juxtaposition chronologique"
  | "anecdote de rencontre"
  | "polémique"
  | "contre-modèle"
  | "annotation"
  | "tradition revendiquée"
  | "autre";

export type SourceIdentifiants = "Wikidata" | "Wikipédia" | "Wikidata+Wikipédia";

export type SourceFait = "fiche Onfray" | "Wikidata" | "Wikipédia" | "autre";

export type PortraitDroits =
  | "domaine public"
  | "licence libre"
  | "illustration IA"
  | "droits inconnus";

export interface DateEvenement {
  /** Année historique. Négative avant J.-C. (-460 = 460 av. J.-C.). */
  annee: number;
  /** Jour calendaire ISO (AAAA-MM-JJ) quand il est connu. */
  date?: string;
  precision: PrecisionDate;
  /** Libellé déjà formaté, par exemple « v. 460 av. J.-C. ». */
  libelle?: string;
}

export interface IntervalleTemps {
  debut?: string;
  fin?: string;
}

export interface IntervalleSecondes {
  debut?: number;
  fin?: number;
}

export interface Citation {
  texte: string;
  /** Titre de la séance. */
  seance: string;
  seanceId?: string;
  ordre?: number;
  corpus?: Corpus;
  notionUrl?: string;
  minutage?: IntervalleTemps;
  secondes?: IntervalleSecondes;
  /** Présent quand la citation porte un lien. */
  typologie?: TypologieLien;
  formeAsr?: string;
  note?: string;
}

export interface RoleParSeance {
  seanceId: string;
  titre: string;
  ordre?: number;
  corpus: Corpus;
  role: RoleSeance;
  notionUrl?: string;
}

export interface Portrait {
  /** Chemin local (`/portraits/...`) ou URL https. */
  url: string;
  droits: PortraitDroits;
  source?: string;
}

export interface RefSeance {
  id?: string;
  titre: string;
  ordre?: number;
  notionUrl?: string;
  volume?: number;
}

export type Maniere = "argument" | "polémique" | "observation" | "critique" | "expérience" | string;
export type RoleIdee = "initiateur" | "continuateur" | "adversaire" | "critique" | string;
export type ValeurOnfray = "adhère" | "nuance" | "critique" | string;

export interface Position {
  id: string;
  ideeId: string;
  these: string;
  maniere: Maniere;
  manierePrecision?: string | null;
  role: RoleIdee;
  regardOnfray?: string | null;
  valeur: ValeurOnfray;
  ordre?: number;
  repondA?: string | null;
  citationIds?: string[];
}

export interface CitationLongue {
  id: string;
  texte: string;
  contexte?: string | null;
  locuteur?: string | null;
  philosopheId?: string | null;
  ideeIds?: string[];
  positionId?: string | null;
  seance?: { volume?: number | null; numero?: number | null; titre?: string | null } | null;
  minutageDebut?: string | null;
  minutageFin?: string | null;
}

export interface Idee {
  id: string;
  slug: string;
  nom: string;
  definition: string;
  domaines?: string[];
  premiereApparition?: number | null;
  evolution?: string | null;
  parentId?: string | null;
  voisinesIds?: string[];
  opposeesIds?: string[];
  positionIds?: string[];
  philosopheIds?: string[];
}

export interface IdeesSnapshot {
  schemaVersion: string;
  generatedFrom: string;
  generatedAt: string;
  fixture?: boolean;
  idees: Idee[];
}

export interface CitationsSnapshot {
  schemaVersion: string;
  generatedFrom: string;
  generatedAt: string;
  fixture?: boolean;
  citations: CitationLongue[];
}

export interface LiensSnapshot {
  schemaVersion: string;
  generatedFrom: string;
  generatedAt: string;
  fixture?: boolean;
  liens: Lien[];
}

export interface Philosophe {
  id: string;
  nom: string;
  nomNormalise: string;
  variantes: string[];
  /** Classement du projet, pas une étiquette historique unique. */
  ecole: string[];
  naissance?: DateEvenement;
  mort?: DateEvenement;
  lieuNaissance?: string;
  lieuMort?: string;
  wikidataQid?: string;
  wikidataUrl?: string;
  wikipediaUrl?: string;
  source?: SourceIdentifiants;
  /** AAAA-MM-JJ */
  dateConsultation?: string;
  /** Incertitude biographique externe (Wikidata), pas les jugements d'Onfray. */
  notesIncertitude?: string;
  statut: Statut;
  confiance: Confiance;
  roleCorpus: RoleCorpus;
  presenceCorpus: Corpus[];
  portrait?: Portrait;
  notionUrl?: string;
  /** Nombre de fiches Notion liées, s'il est connu. Pas le nombre de citations. */
  nFichesLiees?: number;
  resume: string;
  penseeSelonOnfray: string;
  jugements: string;
  citations: Citation[];
  rolesParSeance: RoleParSeance[];
  incertitudes?: string;
  refondu?: boolean;
  periode?: string | null;
  regionPrincipale?: string | null;
  paysPrincipal?: string | null;
  residences?: string[] | null;
  volumeCH?: string | number | null;
  rangChronologique?: number | null;
  presentation?: string | null;
  contexte?: string | null;
  projetPhilosophique?: string | null;
  jugementOnfray?: string | null;
  positions?: Position[];
  citationIds?: string[];
}

export interface Lien {
  id: string;
  /** Identifiant du philosophe source (A dans A → B). */
  de: string;
  /** Identifiant du philosophe cible. */
  vers: string;
  typologie: TypologieLien;
  sousType: SousTypeLien[];
  marqueur?: string;
  confiance: Confiance;
  statut: Statut;
  citation?: string;
  seanceContreHistoire?: RefSeance;
  seanceEncyclopedie?: RefSeance;
  minutage?: IntervalleTemps;
  secondes?: IntervalleSecondes;
  sourceDuFait: SourceFait;
  /** Précision libre quand `sourceDuFait` vaut « autre ». */
  sourcePrecision?: string;
  commentaire?: string;
  notionUrl?: string;
  formeAsr?: string;
}

export interface Seance {
  id: string;
  titre: string;
  ordre?: number;
  corpus: Corpus;
  volume?: number;
  notionUrl?: string;
  anneeEnregistrement?: number;
}

export interface PhiloSnapshot {
  schemaVersion: string;
  /** Origine de la génération (bot Notion, ou fixture étiquetée). */
  generatedFrom: string;
  /** Horodatage ISO 8601 de la génération. */
  generatedAt: string;
  /**
   * Vrai tant que le fichier est la copie d'exemple, pas l'instantané Notion.
   * Une fixture est affichée même si les statuts ne sont pas « Validé »,
   * avec la bannière « données d'exemple ». `PREVIEW_ALL=0` force le filtre.
   */
  fixture?: boolean;
  description?: string;
  philosophes: Philosophe[];
  /** Présent dans les jeux de tests antérieurs. L'instantané 1.1.0 range les liens dans liens.json. */
  liens?: Lien[];
  seances: Seance[];
}
