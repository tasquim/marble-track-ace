import { describe, expect, it } from "vitest";
import { subDays } from "date-fns";

import { isoDate, materialNameOf, measurementStatus } from "@/lib/production";

const past = isoDate(subDays(new Date(), 3));
const future = isoDate(subDays(new Date(), -3));

describe("measurementStatus", () => {
  it("marks a measurement as atrasada when the date passed and it is not done", () => {
    expect(measurementStatus({ due_date: past, stage: "aguardando" })).toBe("atrasada");
    expect(measurementStatus({ due_date: past, stage: "corte" })).toBe("atrasada");
  });

  it("marks an upcoming measurement as agendada", () => {
    expect(measurementStatus({ due_date: future, stage: "aguardando" })).toBe("agendada");
  });

  it("marks a done measurement as marcada, even with a past date", () => {
    expect(measurementStatus({ due_date: past, stage: "concluido" })).toBe("marcada");
  });
});

describe("materialNameOf", () => {
  it("returns null for measurement jobs (no material on this agenda tab)", () => {
    const measurement = {
      id: "x",
      client_name: "A",
      work_order: "1",
      description: "d",
      start_date: future,
      due_date: future,
      stage: "aguardando" as const,
      address: null,
      phone: null,
      photo_url: null,
      photo_back_url: null,
      photo_summary: null,
    };
    expect(materialNameOf(measurement)).toBeNull();
  });
});
