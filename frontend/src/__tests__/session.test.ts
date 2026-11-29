import { beforeEach, describe, expect, test } from "vitest";
import { getSessionId } from "../services/session";

describe("getSessionId", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  test("génère un identifiant non vide", () => {
    expect(getSessionId().length).toBeGreaterThan(5);
  });

  test("réutilise le même identifiant aux appels suivants", () => {
    const first = getSessionId();
    const second = getSessionId();

    expect(second).toBe(first);
  });

  test("garde l'identifiant dans le navigateur", () => {
    const id = getSessionId();

    expect(localStorage.getItem("ecommerce-session-id")).toBe(id);
  });
});