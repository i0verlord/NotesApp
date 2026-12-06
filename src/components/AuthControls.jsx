import { Show, SignInButton, SignUpButton, UserButton } from "@clerk/react";

const AuthControls = () => {
  return (
    <div id="auth-controls">
      <Show when="signed-out">
        <SignInButton mode="modal">
          <button className="auth-button">Sign in</button>
        </SignInButton>
        <SignUpButton mode="modal">
          <button className="auth-button auth-button-primary">Sign up</button>
        </SignUpButton>
      </Show>
      <Show when="signed-in">
        <UserButton />
      </Show>
    </div>
  );
};

export default AuthControls;
