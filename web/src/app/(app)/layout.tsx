import { AppFrame } from "./app-frame";

/*
 * Every signed-in page lives in this (app) folder. The brackets keep "app"
 * out of the URL: (app)/sales/page.tsx is /sales.
 */
export default function SignedInLayout({ children }: LayoutProps<"/">) {
  return <AppFrame>{children}</AppFrame>;
}
