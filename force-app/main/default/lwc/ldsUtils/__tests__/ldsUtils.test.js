import { reduceErrors } from "c/ldsUtils";

describe("c-lds-utils reduceErrors", () => {
  it("returns an empty array for no error", () => {
    expect(reduceErrors(undefined)).toEqual([]);
  });

  it("reads UI API read errors with an array body", () => {
    const error = { body: [{ message: "First" }, { message: "Second" }] };
    expect(reduceErrors(error)).toEqual(["First", "Second"]);
  });

  it("reads UI API DML errors with a message body", () => {
    const error = {
      body: { message: "Please enter the inquiry description." }
    };
    expect(reduceErrors(error)).toEqual([
      "Please enter the inquiry description."
    ]);
  });

  it("reads JavaScript errors", () => {
    expect(reduceErrors(new Error("Boom"))).toEqual(["Boom"]);
  });

  it("falls back to the HTTP status text", () => {
    expect(reduceErrors({ statusText: "Bad Request" })).toEqual([
      "Bad Request"
    ]);
  });

  it("flattens a list of errors and drops empty messages", () => {
    const errors = [{ body: { message: "A" } }, { statusText: "" }, null];
    expect(reduceErrors(errors)).toEqual(["A"]);
  });
});
