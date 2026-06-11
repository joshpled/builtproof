import { ViewTransition } from "react";

/* Default crossfade between authenticated pages. A template re-renders per
   navigation, so wrapping children here activates the browser View Transition
   on every route change inside (app). Safari degrades to an instant swap. */
export default function AppTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ViewTransition>{children}</ViewTransition>;
}
