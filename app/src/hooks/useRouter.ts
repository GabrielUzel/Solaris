import { useState } from "react";

export type Route =
  | "welcome"
  | "dashboard"
  | "analytics"
  | "categories"
  | "cards"
  | "investments"
  | "history"
  | "settings";

export function useRouter(initial: Route = "welcome") {
  const [route, setRoute] = useState<Route>(initial);
  return { route, navigate: setRoute };
}
