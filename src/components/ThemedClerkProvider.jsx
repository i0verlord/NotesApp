import { ClerkProvider } from "@clerk/react";
import { clerkAppearance, useTheme } from "../theme";

const ThemedClerkProvider = ({ children }) => {
  const { resolved } = useTheme();
  return (
    <ClerkProvider afterSignOutUrl="/" appearance={clerkAppearance(resolved)}>
      {children}
    </ClerkProvider>
  );
};

export default ThemedClerkProvider;
