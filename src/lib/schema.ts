import Ajv2020 from "ajv/dist/2020";
import addFormats from "ajv-formats";
import schema from "../../data/philo.schema.json";
import { assertIntegrity } from "./integrity";
import type { PhiloSnapshot } from "./types";

const ajv = new Ajv2020({
  allErrors: true,
  strict: false,
  unicodeRegExp: false,
});
addFormats(ajv);

const validate = ajv.compile(schema);

export function assertValidSnapshot(data: unknown): asserts data is PhiloSnapshot {
  if (!validate(data)) {
    const details = (validate.errors ?? [])
      .map((error) => `${error.instancePath || "/"} ${error.message ?? "invalide"}`)
      .join("\n");
    throw new Error(`data/philo.json ne respecte pas le schéma :\n${details}`);
  }
  assertIntegrity(data as unknown as PhiloSnapshot);
}
