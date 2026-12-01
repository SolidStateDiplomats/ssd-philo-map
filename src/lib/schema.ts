import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import citationsSchema from "../../data/citations.schema.json";
import ideesSchema from "../../data/idees.schema.json";
import liensSchema from "../../data/liens.schema.json";
import schema from "../../data/philo.schema.json";
import { assertIntegrity } from "./integrity";
import type { CitationsSnapshot, IdeesSnapshot, LiensSnapshot, PhiloSnapshot } from "./types";

const ajv = new Ajv2020({
  allErrors: true,
  strict: false,
  unicodeRegExp: false,
});
addFormats(ajv);

const validate = ajv.compile(schema);
const validateIdees = ajv.compile(ideesSchema);
const validateCitations = ajv.compile(citationsSchema);
const validateLiens = ajv.compile(liensSchema);

function fail(file: string, errors: { instancePath?: string; message?: string }[] | null | undefined): never {
  const details = (errors ?? [])
    .map((error) => `${error.instancePath || "/"} ${error.message ?? "invalide"}`)
    .join("\n");
  throw new Error(`${file} ne respecte pas le schéma :\n${details}`);
}

export function assertValidSnapshot(data: unknown): asserts data is PhiloSnapshot {
  if (!validate(data)) fail("data/philo.json", validate.errors);
  assertIntegrity(data as unknown as PhiloSnapshot);
}

export function assertValidIdees(data: unknown): asserts data is IdeesSnapshot {
  if (!validateIdees(data)) fail("data/idees.json", validateIdees.errors);
}

export function assertValidCitations(data: unknown): asserts data is CitationsSnapshot {
  if (!validateCitations(data)) fail("data/citations.json", validateCitations.errors);
}

export function assertValidLiens(data: unknown): asserts data is LiensSnapshot {
  if (!validateLiens(data)) fail("data/liens.json", validateLiens.errors);
}
