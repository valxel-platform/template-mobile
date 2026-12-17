import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import type { ReactNode } from "react";
import { Offline } from "../api/http";
import { AppProvider } from "../AppContext";
import type { Services } from "../services";
import { fakeServices, scriptedHttp } from "../test/fakes";
import { HomeScreen } from "./HomeScreen";

jest.mock("expo-router", () => ({
  Link: ({ children }: { children: ReactNode }) => children,
}));

function show(services: Services) {
  return render(
    <AppProvider services={services}>
      <HomeScreen />
    </AppProvider>,
  );
}

const change = (record: string) => ({
  method: "PUT" as const,
  path: `/api/v1/${record}`,
  body: {},
  record,
  label: record,
});

describe("HomeScreen", () => {
  it("shows who is signed in and a change waiting to send", async () => {
    const services = await fakeServices({ http: scriptedHttp(new Offline()) });
    await services.outbox.enqueue(change("things/a"));
    await show(services);
    expect(await screen.findByText(/Signed in as/)).toBeOnTheScreen();
    expect(await screen.findByText("1 change waiting to send")).toBeOnTheScreen();
  });

  it("points out a change that needs attention, and signs out", async () => {
    const services = await fakeServices({ http: scriptedHttp({ status: 409, body: { title: "Conflict" } }) });
    await services.outbox.enqueue(change("things/a"));
    await show(services);
    expect(await screen.findByText("1 change needs your attention")).toBeOnTheScreen();
    await fireEvent.press(screen.getByRole("button", { name: "Sign out" }));
    await waitFor(() => expect(services.session.state).toBe("signedOut"));
  });
});
