import { Show, UserButton } from "@clerk/react";

// Signed out, the sign-in card is already centred on screen (SignInGate),
// so the nav only needs the account button once signed in.
const AuthControls = () => {
  return (
    <Show when="signed-in">
      <UserButton />
    </Show>
  );
};

export default AuthControls;
