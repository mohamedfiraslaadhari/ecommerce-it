import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AxiosError } from "axios";
import type { AxiosResponse } from "axios";

vi.mock("../services/shopApi", () => ({
  fetchMe: vi.fn(),
  loginUser: vi.fn(),
  registerUser: vi.fn(),
}));

import { AuthProvider } from "../context/AuthProvider";
import { useAuth } from "../hooks/useAuth";
import { fetchMe, loginUser } from "../services/shopApi";
import { makeUser } from "../test/factories";

function Consumer() {
  const { user, login, logout } = useAuth();

  return (
    <div>
      <p data-testid="user">{user ? user.name : "visiteur"}</p>
      <button onClick={() => login("firas@test.com", "motdepasse1")}>connexion</button>
      <button onClick={logout}>deconnexion</button>
    </div>
  );
}

const renderProvider = () =>
  render(
    <AuthProvider>
      <Consumer />
    </AuthProvider>
  );

const storeSession = (name: string) => {
  localStorage.setItem("ecommerce-token", "jeton-existant");
  localStorage.setItem("ecommerce-user", JSON.stringify(makeUser({ name })));
};

beforeEach(() => {
  vi.clearAllMocks();
  localStorage.clear();
});

describe("AuthProvider", () => {
  test("démarre sans utilisateur quand aucune session n'est enregistrée", () => {
    renderProvider();

    expect(screen.getByTestId("user")).toHaveTextContent("visiteur");
    expect(fetchMe).not.toHaveBeenCalled();
  });

  test("connecte l'utilisateur et garde sa session dans le navigateur", async () => {
    vi.mocked(loginUser).mockResolvedValue({ token: "jeton", user: makeUser({ name: "Firas" }) });
    const user = userEvent.setup();

    renderProvider();
    await user.click(screen.getByRole("button", { name: "connexion" }));

    await waitFor(() => expect(screen.getByTestId("user")).toHaveTextContent("Firas"));
    expect(loginUser).toHaveBeenCalledWith("firas@test.com", "motdepasse1");
    expect(localStorage.getItem("ecommerce-token")).toBe("jeton");
  });

  test("déconnecte l'utilisateur et efface sa session", async () => {
    vi.mocked(loginUser).mockResolvedValue({ token: "jeton", user: makeUser() });
    const user = userEvent.setup();

    renderProvider();
    await user.click(screen.getByRole("button", { name: "connexion" }));
    await waitFor(() => expect(screen.getByTestId("user")).toHaveTextContent("Firas"));

    await user.click(screen.getByRole("button", { name: "deconnexion" }));

    expect(screen.getByTestId("user")).toHaveTextContent("visiteur");
    expect(localStorage.getItem("ecommerce-token")).toBeNull();
  });

  test("restaure la session enregistrée au démarrage", async () => {
    storeSession("Sami");
    vi.mocked(fetchMe).mockResolvedValue(makeUser({ name: "Sami" }));

    renderProvider();

    expect(screen.getByTestId("user")).toHaveTextContent("Sami");
    await waitFor(() => expect(fetchMe).toHaveBeenCalledTimes(1));
  });

  test("efface une session expirée quand le serveur répond 401", async () => {
    storeSession("Sami");
    const error = new AxiosError("Erreur", "ERR_BAD_REQUEST", undefined, undefined, {
      status: 401,
      data: { message: "Authentification requise" },
    } as AxiosResponse);
    vi.mocked(fetchMe).mockRejectedValue(error);

    renderProvider();

    await waitFor(() => expect(screen.getByTestId("user")).toHaveTextContent("visiteur"));
    expect(localStorage.getItem("ecommerce-token")).toBeNull();
  });
});