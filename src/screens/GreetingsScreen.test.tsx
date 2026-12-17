import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { ApiError, Offline } from "../api/http";
import { AppProvider } from "../AppContext";
import { reportError } from "../errors";
import type { Services } from "../services";
import { fakeServices, scriptedHttp } from "../test/fakes";
import { GreetingsScreen, slug } from "./GreetingsScreen";

// The template's example screen (removed in a product's repo: .valxel/examples.yaml).

jest.mock("../errors", () => ({ reportError: jest.fn() }));
jest.mock("expo-router", () => ({
  Link: ({ children }: { children: ReactNode }) => children,
}));

function show(services: Services, element: ReactNode) {
  return render(<AppProvider services={services}>{element}</AppProvider>);
}

describe("GreetingsScreen", () => {
  it("shows who is signed in and reads a greeting", async () => {
    await show(await fakeServices(), <GreetingsScreen />);
    expect(screen.getByText("Signed in as Ada Lovelace")).toBeOnTheScreen();
    await fireEvent.changeText(screen.getByLabelText("Name"), "Ada");
    await fireEvent.press(screen.getByRole("button", { name: "Get greeting" }));
    expect(await screen.findByText("Hello, Ada!")).toBeOnTheScreen();
  });

  it.each([
    [new Offline(), "No connection. Try again when you're back online.", false],
    [new ApiError(403, "Forbidden", "You can't read greetings"), "You can't read greetings", false],
    [new ApiError(500, "Server Error"), "Server Error", true],
    [new Error("boom"), "Something went wrong.", true],
  ])("explains a failed read (%s), reporting only faults", async (error, text, reported) => {
    jest.mocked(reportError).mockClear();
    await show(await fakeServices({ api: { greeting: () => Promise.reject(error) } }), <GreetingsScreen />);
    await fireEvent.changeText(screen.getByLabelText("Name"), "Ada");
    await fireEvent.press(screen.getByRole("button", { name: "Get greeting" }));
    expect(await screen.findByText(text)).toBeOnTheScreen();
    if (reported) expect(reportError).toHaveBeenCalledWith(error);
    else expect(reportError).not.toHaveBeenCalled();
  });

  it("saves a greeting offline and says it is waiting", async () => {
    const services = await fakeServices({ http: scriptedHttp(new Offline()) });
    await show(services, <GreetingsScreen />);
    await fireEvent.changeText(screen.getByLabelText("Name"), "Ada Lovelace");
    await fireEvent.changeText(screen.getByLabelText("Message"), "Hello");
    await fireEvent.press(screen.getByRole("button", { name: "Save greeting" }));
    expect(await screen.findByText("1 change waiting to send")).toBeOnTheScreen();
    const [command] = await services.outbox.list();
    expect(command).toMatchObject({
      path: "/api/v1/greetings/ada-lovelace",
      body: { name: "Ada Lovelace", message: "Hello" },
    });
  });

  it("asks for a name and message before saving", async () => {
    await show(await fakeServices(), <GreetingsScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Save greeting" }));
    expect(await screen.findByText("Enter a name and a message.")).toBeOnTheScreen();
  });

  it("points out changes that need attention, and signs out", async () => {
    const services = await fakeServices({ http: scriptedHttp({ status: 409, body: { title: "Conflict" } }) });
    await show(services, <GreetingsScreen />);
    await fireEvent.changeText(screen.getByLabelText("Name"), "Ada");
    await fireEvent.changeText(screen.getByLabelText("Message"), "Hi");
    await fireEvent.press(screen.getByRole("button", { name: "Save greeting" }));
    expect(await screen.findByText("1 change needs your attention")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(services.session.state).toBe("signedOut"));
    expect(await services.outbox.list()).toEqual([]);
  });
});

describe("slug", () => {
  it("makes a record id from a name", () => {
    expect(slug("  Zoë O'Brien ")).toBe("zoe-o-brien");
  });
});
