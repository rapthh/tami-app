import { Input } from "../ui/input";

type FieldProps = Omit<React.ComponentProps<typeof Input>, "label">;

export const EmailInput = (props: FieldProps) => (
  <Input
    label="Email"
    icon="mail"
    type="email"
    autoComplete="email"
    autoCapitalize="none"
    spellCheck={false}
    placeholder="nama@email.com"
    {...props}
  />
);

export const NewPasswordInput = ({ label = "Password", ...props }: FieldProps & { label?: string }) => (
  <Input label={label} icon="lock" type="password" autoComplete="new-password" hint="Minimal 8 karakter." {...props} />
);

export const ConfirmPasswordInput = (props: FieldProps) => (
  <Input label="Konfirmasi password" icon="lock" type="password" autoComplete="new-password" {...props} />
);
