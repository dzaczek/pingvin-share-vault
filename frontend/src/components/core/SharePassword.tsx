import {
  Button,
  PasswordInput,
  PasswordInputProps,
  Stack,
} from "@mantine/core";
import { FormattedMessage } from "react-intl";
import { generatePassword } from "../../utils/generatePassword";
export default function SharePassword({
  onGenerate,
  ...props
}: PasswordInputProps & { onGenerate: (value: string) => void }) {
  return (
    <Stack spacing={4}>
      <PasswordInput {...props} />
      <Button
        type="button"
        disabled={props.disabled}
        size="xs"
        variant="subtle"
        onClick={() => onGenerate(generatePassword())}
      >
        <FormattedMessage id="share.generate" />
      </Button>
    </Stack>
  );
}
