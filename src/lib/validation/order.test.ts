import { describe, expect, it } from "vitest";

import { orderSchema } from "./order";

const contact = {
  services: ["LOGO"],
  shownTotalKobo: 3_000_000,
  name: "Ada Obi",
  email: "Ada@Example.com",
  phone: "0803 123 4567",
  acceptedTerms: ["v1"],
};

const problems = (input: object) =>
  orderSchema.safeParse(input).error?.issues.map((issue) => issue.path[0]);

describe("orderSchema", () => {
  it("takes a branding order with a business name and no name check", () => {
    expect(
      orderSchema.parse({
        kind: "branding",
        businessName: " Mama Ola Kitchen ",
        ...contact,
      }),
    ).toMatchObject({
      businessName: "Mama Ola Kitchen",
      email: "ada@example.com",
      phone: "+2348031234567",
    });
  });

  it("names every field that needs fixing", () => {
    expect(
      problems({
        kind: "branding",
        ...contact,
        businessName: "",
        name: "",
        email: "ada",
        phone: "1",
        acceptedTerms: [],
      })?.sort(),
    ).toEqual(["acceptedTerms", "businessName", "email", "name", "phone"]);
  });

  it("still needs a name check for a registration", () => {
    expect(problems({ kind: "registration", ...contact })).toEqual(["checkId"]);
    expect(problems(contact)).toEqual(["kind"]);
  });
});
