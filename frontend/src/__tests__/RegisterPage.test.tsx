import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import type { AxiosResponse } from "axios";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));

import RegisterPage from "../pages/RegisterPage";
import { useAuth } from "../hooks/useAuth";
import { makeAuthValue } from "../test/factories";

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/register"]}>
      <Routes>
        <Route path="/register" element={<RegisterPage />} />
        <Route path="/" element={<p>Accueil</p>} />
      </Routes>
    </MemoryRouter>
  );

const fillForm = async (
  user: ReturnType<typeof userEvent.setup>,
  password: string,
  confirmation: string
) => {
  await user.type(screen.getByLabelText("Nom"), "Firas");
  await user.type(screen.getByLabelText("Adresse email"), "firas@test.com");
  await user.type(screen.getByLabelText("Mot de passe"), password);
  await user.type(screen.getByLabelText("Confirmer le mot de passe"), confirmation);
  await user.click(screen.getByRole("button", { name: "Créer mon compte" }));
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe("RegisterPage", () => {
  test("refuse deux mots de passe différents, sans appeler l'API", async () => {
    const auth = makeAuthValue();
    vi.mocked(useAuth).mockReturnValue(auth);
    const user = userEvent.setup();

    renderPage();
    await fillForm(user, "motdepasse1", "motdepasse2");

    expect(screen.getByText("Les mots de passe ne correspondent pas")).toBeInTheDocument();
    expect(auth.register).not.toHaveBeenCalled();
  });

  test("crée le compte puis revient à l'accueil", async () => {
    const auth = makeAuthValue();
    vi.mocked(useAuth).mockReturnValue(auth);
    const user = userEvent.setup();

    renderPage();
    await fillForm(user, "motdepasse1", "motdepasse1");

    expect(auth.register).toHaveBeenCalledWith("Firas", "firas@test.com", "motdepasse1");
    expect(await screen.findByText("Accueil")).toBeInTheDocument();
  });

  test("affiche le message de l'API quand l'email est déjà utilisé", async () => {
    const error = new AxiosError("Erreur", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 409,
      data: { message: "Un compte existe déjà avec cette adresse email" },
    } as AxiosResponse);
    vi.mocked(useAuth).mockReturnValue(
      makeAuthValue({ register: vi.fn().mockRejectedValue(error) })
    );
    const user = userEvent.setup();

    renderPage();
    await fillForm(user, "motdepasse1", "motdepasse1");

    expect(
      await screen.findByText("Un compte existe déjà avec cette adresse email")
    ).toBeInTheDocument();
  });
});