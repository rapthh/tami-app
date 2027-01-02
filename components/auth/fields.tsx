import { Input } from "../ui/input";

type FieldProps = Omit<React.ComponentProps<typeof Input>, "label">;

/** Bentuk field layar akun (acuan: sudut membulat, bukan pil). */
export const AuthInput = ({ className = "", ...props }: React.ComponentProps<typeof Input>) => (
  <Input {...props} className={`rounded-tile! lg:h-11! lg:text-sm! ${className}`} />
);

export const EmailInput = (props: FieldProps) => (
  <AuthInput
    label="Email"
    type="email"
    autoComplete="email"
    autoCapitalize="none"
    spellCheck={false}
    placeholder="nama@email.com"
    {...props}
  />
);

export const NewPasswordInput = ({ label = "Kata Sandi", ...props }: FieldProps & { label?: string }) => (
  <AuthInput label={label} type="password" autoComplete="new-password" placeholder="Minimal 8 karakter" {...props} />
);

export const ConfirmPasswordInput = (props: FieldProps) => (
  <AuthInput label="Konfirmasi Kata Sandi" type="password" autoComplete="new-password" placeholder="Ulangi kata sandi kamu" {...props} />
);
