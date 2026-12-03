import type { DateEvenement, Lien, PhiloSnapshot, TypologieLien } from "./types";
import { SCHEMA_VERSION } from "./types";

function checkDate(path: string, date: DateEvenement | undefined, errors: string[]) {
  if (!date?.date || date.annee <= 0) return;
  const year = Number(date.date.slice(0, 4));
  if (year !== date.annee) {
    errors.push(`${path} : l'année de « date » (${year}) diffère de annee (${date.annee}).`);
  }
}

function checkSeconds(path: string, debut: number | undefined, fin: number | undefined, errors: string[]) {
  if (debut != null && fin != null && fin < debut) {
    errors.push(`${path} : la fin en secondes précède le début.`);
  }
}

function isOnfray(typologie: TypologieLien): boolean {
  return typologie === "Onfray explicite" || typologie === "Onfray implicite (suggéré)";
}

function checkLink(link: Lien, ids: Set<string>, seanceIds: Set<string>, errors: string[]) {
  if (!ids.has(link.de)) errors.push(`Lien ${link.id} : « de » inconnu (${link.de}).`);
  if (!ids.has(link.vers)) errors.push(`Lien ${link.id} : « vers » inconnu (${link.vers}).`);
  if (link.de === link.vers) errors.push(`Lien ${link.id} : de et vers sont identiques.`);
  checkSeconds(`Lien ${link.id}`, link.secondes?.debut, link.secondes?.fin, errors);
  for (const ref of [link.seanceContreHistoire, link.seanceEncyclopedie]) {
    if (ref?.id && !seanceIds.has(ref.id)) {
      errors.push(`Lien ${link.id} : séance ${ref.id} absente du catalogue.`);
    }
  }
  if (isOnfray(link.typologie)) {
    if (!link.citation?.trim()) {
      errors.push(`Lien ${link.id} : un lien Onfray exige une citation courte.`);
    }
    if (!link.seanceContreHistoire && !link.seanceEncyclopedie) {
      errors.push(`Lien ${link.id} : un lien Onfray exige une séance Contre-Histoire ou Encyclopédie.`);
    }
  }
  if (link.typologie === "Historique externe") {
    if (link.sourceDuFait === "fiche Onfray") {
      errors.push(`Lien ${link.id} : un lien historique externe ne peut pas avoir pour seule source la fiche Onfray.`);
    }
    if (!link.commentaire?.trim()) {
      errors.push(`Lien ${link.id} : un lien historique externe exige un commentaire de source.`);
    }
  }
}

/** Contrôles que le JSON Schema ne peut pas exprimer (clés étrangères, règles de typologie). */
export function assertIntegrity(data: PhiloSnapshot): void {
  const errors: string[] = [];
  if (data.schemaVersion !== SCHEMA_VERSION) {
    errors.push(`schemaVersion attendu : ${SCHEMA_VERSION}.`);
  }
  const ids = new Set<string>();
  for (const person of data.philosophes) {
    if (ids.has(person.id)) errors.push(`Identifiant philosophe en double : ${person.id}.`);
    ids.add(person.id);
    checkDate(`${person.id}.naissance`, person.naissance, errors);
    checkDate(`${person.id}.mort`, person.mort, errors);
    if (
      person.naissance &&
      person.mort &&
      person.mort.annee < person.naissance.annee
    ) {
      errors.push(`${person.id} : l'année de mort précède la naissance.`);
    }
  }
  const seanceIds = new Set<string>();
  for (const seance of data.seances) {
    if (seanceIds.has(seance.id)) errors.push(`Identifiant de séance en double : ${seance.id}.`);
    seanceIds.add(seance.id);
  }
  const linkIds = new Set<string>();
  for (const link of data.liens ?? []) {
    if (linkIds.has(link.id)) errors.push(`Identifiant de lien en double : ${link.id}.`);
    linkIds.add(link.id);
    checkLink(link, ids, seanceIds, errors);
  }
  for (const person of data.philosophes) {
    for (const role of person.rolesParSeance) {
      if (!seanceIds.has(role.seanceId)) {
        errors.push(`${person.id} : rôle vers la séance inconnue ${role.seanceId}.`);
      }
    }
    for (const citation of person.citations) {
      if (citation.seanceId && !seanceIds.has(citation.seanceId)) {
        errors.push(`${person.id} : citation vers la séance inconnue ${citation.seanceId}.`);
      }
      checkSeconds(`${person.id} citation`, citation.secondes?.debut, citation.secondes?.fin, errors);
    }
  }
  if (errors.length > 0) {
    throw new Error(`data/philo.json : intégrité\n${errors.map((e) => `- ${e}`).join("\n")}`);
  }
}
