import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import { projectEvidenceSchema, stages, type State } from "../src/features/prototype/model";

export const applicationAction = z.discriminatedUnion("type", [
  z.object({
    type: z.literal("submit"),
    jobId: z.string(),
    notes: z.string(),
    generated: z.string(),
    answer: z.string(),
    consent: z.boolean(),
    projectEvidence: projectEvidenceSchema.optional(),
  }),
  z.object({
    type: z.literal("stage"),
    applicationId: z.string(),
    stage: z.enum(stages),
    note: z.string(),
  }),
  z.object({ type: z.literal("withdraw"), applicationId: z.string() }),
]);

function matches(actual: string, expected: string) {
  const value = Buffer.from(actual);
  const target = Buffer.from(expected);
  return value.length === target.length && timingSafeEqual(value, target);
}

export function roleFor(credentials: string, anna: string, karolina: string) {
  const candidate = "Basic " + Buffer.from("anna:" + anna).toString("base64");
  const employer = "Basic " + Buffer.from("karolina:" + karolina).toString("base64");
  if (matches(credentials, candidate)) return "candidate-anna";
  if (matches(credentials, employer)) return "employer-brightlabs";
  return null;
}
export function applicationSnapshot(state: State, person: NonNullable<ReturnType<typeof roleFor>>) {
  const companyId = state.people.find((item) => item.id === person)?.companyId;
  return {
    person,
    applications: state.applications
      .filter((record) =>
        person === "candidate-anna"
          ? record.candidateId === person
          : record.companyId === companyId,
      )
      .map((record) =>
        person === "candidate-anna"
          ? { ...record, events: record.events.map((event) => ({ ...event, note: "" })) }
          : { ...record, sourceNotes: "", generatedAnswer: "" },
      ),
  };
}
