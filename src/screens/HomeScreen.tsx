/**
 * The signed-in home. The first feature adds its screens (reads through `api.get`, changes through
 * the outbox); on an ApiError of 500 or more, reportError(e) ties it to the API's trace.
 */
import { Link } from "expo-router";
import { useOutbox, useServices } from "../AppContext";
import { Body, Button, Screen, Title } from "../ui/components";

export function HomeScreen() {
  const { session } = useServices();
  const waiting = useOutbox();
  const who = session.claims;
  const problems = waiting.filter((c) => c.state !== "pending").length;

  return (
    <Screen>
      <Title>Home</Title>
      {who?.name || who?.preferred_username ? (
        <Body muted>Signed in as {who.name ?? who.preferred_username}</Body>
      ) : null}

      {waiting.length > 0 ? (
        <Link href="/changes" accessibilityRole="link">
          <Body>
            {problems > 0
              ? `${String(problems)} change${problems === 1 ? "" : "s"} need${problems === 1 ? "s" : ""} your attention`
              : `${String(waiting.length)} change${waiting.length === 1 ? "" : "s"} waiting to send`}
          </Body>
        </Link>
      ) : null}

      <Button label="Sign out" kind="secondary" onPress={() => void session.signOut()} />
    </Screen>
  );
}
