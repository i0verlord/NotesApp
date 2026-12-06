import { SignIn } from "@clerk/react";
import { fakeData } from "../assets/fakeData";
import { bodyParser } from "../utils";

// Signed-out view: a few sample notes behind a blurred overlay, with Clerk's
// sign-in (and sign-up) card centred on top. It can't be dismissed.
const SignInGate = () => {
  return (
    <>
      <div className="gate-backdrop" aria-hidden="true">
        {fakeData.map((note) => {
          const colors = JSON.parse(note.colors);
          const { x, y } = JSON.parse(note.position);
          return (
            <div
              key={note.$id}
              className="card"
              style={{ left: x, top: y, backgroundColor: colors.colorBody }}
            >
              <div className="card-header" style={{ backgroundColor: colors.colorHeader, height: 24 }} />
              <div className="card-body" style={{ color: colors.colorText }}>
                {bodyParser(note.body)}
              </div>
            </div>
          );
        })}
      </div>
      <div className="gate-overlay">
        <SignIn routing="hash" withSignUp />
      </div>
    </>
  );
};

export default SignInGate;
