import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { LoginPage } from "../../session/react";

const { signIn, push, refresh } = vi.hoisted(() => ({ signIn: vi.fn(), push: vi.fn(), refresh: vi.fn() }));

vi.mock("next-auth/react", () => ({ signIn: (...args: unknown[]) => signIn(...args) }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push, refresh }) }));

beforeEach(() => {
  signIn.mockReset().mockResolvedValue({ ok: true, url: "/" });
  push.mockReset();
  refresh.mockReset();
});

async function signInAs(email = "kari@example.no") {
  await userEvent.type(screen.getByLabelText(/^Email/), email);
  await userEvent.type(screen.getByLabelText(/^Password/), "Password1");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("LoginPage", () => {
  it("shows the title, the form and a link to reset the password", () => {
    render(<LoginPage redirectTo="/" resetHref="/reset-password" />);

    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Sign in");
    expect(screen.getByLabelText(/^Email/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Forgot your password?" })).toHaveAttribute("href", "/reset-password");
    expect(screen.queryByText(/No account\?/)).not.toBeInTheDocument();
  });

  it("goes to redirectTo and refreshes after signing in", async () => {
    render(<LoginPage redirectTo="/admin" resetHref="/reset-password" />);
    await signInAs();

    await waitFor(() => expect(push).toHaveBeenCalledWith("/admin"));
    expect(refresh).toHaveBeenCalledOnce();
    expect(signIn).toHaveBeenCalledWith("credentials", { email: "kari@example.no", password: "Password1", redirect: false });
  });

  it("stays on the page when the sign-in is refused", async () => {
    signIn.mockResolvedValue({ error: "CredentialsSignin" });
    render(<LoginPage redirectTo="/admin" resetHref="/reset-password" />);
    await signInAs();

    expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
    expect(push).not.toHaveBeenCalled();
  });

  describe("onSignedIn", () => {
    const CSRF_REFUSAL = { error: null, ok: true, status: 200, url: "http://localhost:3000/api/auth/signin?csrf=true" };

    it("runs once after a successful sign-in, with no arguments, before the redirect", async () => {
      const order: string[] = [];
      const onSignedIn = vi.fn(() => order.push("onSignedIn"));
      push.mockImplementation(() => order.push("push"));
      render(<LoginPage redirectTo="/admin" resetHref="/r" onSignedIn={onSignedIn} />);
      await signInAs();

      await waitFor(() => expect(push).toHaveBeenCalledWith("/admin"));
      expect(onSignedIn).toHaveBeenCalledOnce();
      expect(onSignedIn).toHaveBeenCalledWith();
      expect(order).toEqual(["onSignedIn", "push"]);
    });

    it("runs once when the retry after a CSRF refusal succeeds", async () => {
      signIn.mockResolvedValueOnce(CSRF_REFUSAL).mockResolvedValueOnce({ error: null, ok: true, status: 200, url: "http://localhost:3000/login" });
      const onSignedIn = vi.fn();
      render(<LoginPage redirectTo="/admin" resetHref="/r" onSignedIn={onSignedIn} />);
      await signInAs();

      await waitFor(() => expect(push).toHaveBeenCalledWith("/admin"));
      expect(signIn).toHaveBeenCalledTimes(2);
      expect(onSignedIn).toHaveBeenCalledOnce();
    });

    it.each([
      ["a CSRF refusal that the retry gets again", CSRF_REFUSAL, "Something went wrong"],
      ["wrong credentials", { error: "CredentialsSignin", ok: false, status: 401, url: null }, "Invalid email or password."],
      ["a locked login", { error: "LockedOut", ok: false, status: 401, url: null }, "Too many failed attempts"],
      ["a result that is not ok", { error: null, ok: false, status: 500, url: null }, "Something went wrong"],
    ])("does not run for %s", async (_, result, alert) => {
      signIn.mockResolvedValue(result);
      const onSignedIn = vi.fn();
      render(<LoginPage redirectTo="/admin" resetHref="/r" onSignedIn={onSignedIn} />);
      await signInAs();

      expect(await screen.findByRole("alert")).toHaveTextContent(alert);
      expect(onSignedIn).not.toHaveBeenCalled();
      expect(push).not.toHaveBeenCalled();
    });

    it("does not run when signIn throws", async () => {
      signIn.mockRejectedValue(new Error("network"));
      const onSignedIn = vi.fn();
      render(<LoginPage redirectTo="/admin" resetHref="/r" onSignedIn={onSignedIn} />);
      await signInAs();

      expect(await screen.findByRole("alert")).toBeInTheDocument();
      expect(onSignedIn).not.toHaveBeenCalled();
    });

    it("runs once per successful sign-in, not on a failed attempt before it", async () => {
      signIn.mockResolvedValueOnce({ error: "CredentialsSignin", ok: false, status: 401, url: null });
      const onSignedIn = vi.fn();
      render(<LoginPage redirectTo="/admin" resetHref="/r" onSignedIn={onSignedIn} />);
      await signInAs();
      expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password.");
      expect(onSignedIn).not.toHaveBeenCalled();

      await userEvent.type(screen.getByLabelText(/^Password/), "Password1");
      await userEvent.click(screen.getByRole("button", { name: "Sign in" }));
      await waitFor(() => expect(push).toHaveBeenCalledWith("/admin"));
      expect(onSignedIn).toHaveBeenCalledOnce();
    });

    it("still redirects when it throws", async () => {
      const onSignedIn = vi.fn(() => {
        throw new Error("analytics down");
      });
      render(<LoginPage redirectTo="/admin" resetHref="/r" onSignedIn={onSignedIn} />);
      await signInAs();

      await waitFor(() => expect(push).toHaveBeenCalledWith("/admin"));
      expect(refresh).toHaveBeenCalledOnce();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });
  });

  it("links to sign-up with its prompt when the app has one", () => {
    render(<LoginPage redirectTo="/" resetHref="/reset-password" registerHref="/register" />);

    const link = screen.getByRole("link", { name: "Create one" });
    expect(link).toHaveAttribute("href", "/register");
    expect(link.parentElement?.textContent).toBe("No account? Create one");
  });

  it("takes the app's text for the page and for the form, and leaves out a null prompt", () => {
    render(
      <LoginPage
        redirectTo="/no/admin"
        resetHref="/no/reset-password"
        registerHref="/no/register"
        strings={{ title: "Logg inn", forgotPassword: "Glemt passord?", registerPrompt: null, register: "Lag konto" }}
        formStrings={{ email: "E-post", signIn: "Logg inn" }}
      />,
    );

    expect(screen.getByRole("heading")).toHaveTextContent("Logg inn");
    expect(screen.getByLabelText(/^E-post/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Logg inn" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Glemt passord?" })).toHaveAttribute("href", "/no/reset-password");
    expect(screen.getByRole("link", { name: "Lag konto" }).parentElement?.textContent).toBe("Lag konto");
  });

  it("draws from the auth tokens and takes the app's outer classes", () => {
    const { container, unmount } = render(<LoginPage redirectTo="/" resetHref="/r" registerHref="/reg" className="card" />);

    expect(container.firstElementChild).toHaveClass("card");
    expect(container.firstElementChild).not.toHaveClass("max-w-md");
    expect(screen.getByRole("heading")).toHaveClass("text-auth-title", "font-auth-title", "text-auth-heading", "mb-6");
    expect(screen.getByRole("link", { name: "Forgot your password?" })).toHaveClass("font-auth-link", "text-auth-link");
    expect(screen.getByRole("link", { name: "Forgot your password?" }).parentElement).toHaveClass("mt-6", "text-auth-text");
    expect(screen.getByRole("link", { name: "Create one" }).parentElement).toHaveClass("mt-2", "text-auth-text");
    unmount();

    const page = render(<LoginPage redirectTo="/" resetHref="/r" />);
    expect(page.container.firstElementChild).toHaveClass("max-w-md", "mx-auto", "px-4", "py-16");
  });
});
