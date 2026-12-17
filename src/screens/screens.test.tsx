import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { Linking } from "react-native";
import { Offline } from "../api/http";
import { AppProvider } from "../AppContext";
import type { Services } from "../services";
import { fakeServices, scriptedHttp } from "../test/fakes";
import { ChangesScreen } from "./ChangesScreen";
import { SignInScreen } from "./SignInScreen";
import { UpdateScreen } from "./UpdateScreen";

jest.mock("../errors", () => ({ reportError: jest.fn() }));
jest.mock("expo-router", () => ({
  Link: ({ children }: { children: ReactNode }) => children,
}));

function show(services: Services, element: ReactNode) {
  return render(<AppProvider services={services}>{element}</AppProvider>);
}

describe("ChangesScreen", () => {
  it("lists waiting changes and lets the person resolve a conflict", async () => {
    const services = await fakeServices({
      http: scriptedHttp(
        { status: 409, body: { title: "Conflict", detail: "Changed elsewhere" } },
        new Offline(),
      ),
    });
    await services.outbox.enqueue({
      method: "PUT",
      path: "/api/v1/greetings/ada",
      body: {},
      record: "greeting/ada",
      label: "Greeting for Ada",
    });
    await services.outbox.idle();
    await show(services, <ChangesScreen />);
    expect(await screen.findByText("Someone else changed this first.")).toBeOnTheScreen();
    expect(screen.getByText("Changed elsewhere")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Send again" }));
    expect(await screen.findByText("Waiting for a connection.")).toBeOnTheScreen();
  });

  it("discards a rejected change", async () => {
    const services = await fakeServices({ http: scriptedHttp({ status: 422, body: { title: "Invalid" } }) });
    await services.outbox.enqueue({ method: "PUT", path: "/x", record: "x", label: "Change x" });
    await services.outbox.idle();
    await show(services, <ChangesScreen />);
    expect(await screen.findByText("Not accepted.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Discard change" }));
    expect(await screen.findByText("Everything is sent.")).toBeOnTheScreen();
  });

  it("shows a change being sent", async () => {
    const services = await fakeServices({ http: { send: () => new Promise(() => undefined) } });
    await services.outbox.enqueue({ method: "PUT", path: "/x", record: "x", label: "Change x" });
    await show(services, <ChangesScreen />);
    expect(await screen.findByText("Sending…")).toBeOnTheScreen();
  });
});

describe("SignInScreen", () => {
  it("signs in, and says when sign-in didn't finish", async () => {
    const services = await fakeServices({ signedIn: false });
    const signIn = jest
      .spyOn(services.session, "signIn")
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce(true);
    await show(services, <SignInScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
    expect(await screen.findByText(/Sign-in didn't finish/)).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Sign in" }));
    await waitFor(() => expect(signIn).toHaveBeenCalledTimes(2));
    await waitFor(() => expect(screen.queryByText(/Sign-in didn't finish/)).toBeNull());
  });
});

describe("UpdateScreen", () => {
  it("opens the store", async () => {
    const open = jest.spyOn(Linking, "openURL").mockResolvedValue(undefined);
    await render(<UpdateScreen />);
    await fireEvent.press(screen.getByRole("button", { name: "Open the store" }));
    expect(open).toHaveBeenCalledWith(expect.stringContaining("apps.apple.com"));
  });
});
