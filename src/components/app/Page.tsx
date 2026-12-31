import { ViewTransition, type ReactNode } from "react";

/**
 * Moves one page out and the next one in. The browser does the work with two still pictures,
 * so it costs nothing while loading; browsers without the feature simply show the next page.
 * The header and the tab bar have their own names in globals.css and stay where they are.
 */
export const Page = ({ children }: { children: ReactNode }) => (
  <ViewTransition enter="page" exit="page" default="none"><div className="bg-white">{children}</div></ViewTransition>
);
