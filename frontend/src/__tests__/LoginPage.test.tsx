import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import type { AxiosResponse } from "axios";
import { MemoryRouter, Route, Routes } from "react-router-dom";

vi.mock("../hooks/useAuth", () => ({ useAuth: vi.fn() }));

import LoginPage from "../pages/LoginPage";
import { useAuth } from "../hooks/useAuth";
import { makeAuthValue } from "../test/factories";

const renderPage = () =>
  render(
    <MemoryRouter initialEntries={["/login"]}>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/" element={<p>Accueil</p>} />
      </Routes>
    </MemoryRouter>
  );

beforeEach(() => {
  vi.clearAllMocks();
});

describe("LoginPage", () => {
  test("affiche le formulaire de connexion", () => {
    vi.mocked(useAuth).mockReturnValue(makeAuthValue());

    renderPage();

    expect(screen.getByLabelText("Adresse email")).toBeInTheDocument();
    expect(screen.getByLabelText("Mot de passe")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Se connecter" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Créer un compte" })).toBeInTheDocument();
  });

  test("connecte l'utilisateur puis revient à l'accueil", async () => {
    const auth = makeAuthValue();
    vi.mocked(useAuth).mockReturnValue(auth);
    const user = userEvent.setup();

    renderPage();
    await user.type(screen.getByLabelText("Adresse email"), "firas@test.com");
    await user.type(screen.getByLabelText("Mot de passe"), "motdepasse1");
    await user.click(screen.getByRole("button", { name: "Se connecter" }));

    expect(auth.login).toHaveBeenCalledWith("firas@test.com", "motdepasse1");
    expect(await screen.findByText("Accueil")).toBeInTheDocument();
  });

  test("affiche le message d'erreur de l'API quand la connexion échoue", async () => {
    const error = new AxiosError("Erreur", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 401,
      data: { message: "Email ou mot de passe incorrect" },
    } as AxiosResponse);
    const auth = makeAuthValue({ login: vi.fn().mockRejectedValue(error) });
    vi.mocked(useAuth).mockReturnValue(auth);
    const user = userEvent.setup();

    renderPage();
    await user.type(screen.getByLabelText("Adresse email"), "firas@test.com");
    await user.type(screen.getByLabelText("Mot de passe"), "mauvais-mot-de-passe");
    await user.click(screen.getByRole("button", { name: "Se connecter" }));

    expect(await screen.findByText("Email ou mot de passe incorrect")).toBeInTheDocument();
    expect(screen.queryByText("Accueil")).not.toBeInTheDocument();
  });
});