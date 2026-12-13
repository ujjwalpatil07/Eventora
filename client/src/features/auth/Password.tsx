import { Eye, EyeOff, LockKeyhole } from "lucide-react";
import { useState } from "react";
import { Input } from "../../components/UI";
export function Password({
  confirm,
  signup,
}: {
  confirm?: boolean;
  signup?: boolean;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <Input
      label={confirm ? "Confirm password" : "Password"}
      name={confirm ? "confirm" : "password"}
      icon={LockKeyhole}
      placeholder={
        confirm
          ? "Repeat your password"
          : signup
            ? "At least 8 characters"
            : "Enter your password"
      }
      type={visible ? "text" : "password"}
      required
      autoComplete={signup ? "new-password" : "current-password"}
      end={
        <button
          type="button"
          className="icon"
          aria-label={
            (visible ? "Hide" : "Show") +
            (confirm ? " password confirmation" : " password")
          }
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff /> : <Eye />}
        </button>
      }
    />
  );
}
