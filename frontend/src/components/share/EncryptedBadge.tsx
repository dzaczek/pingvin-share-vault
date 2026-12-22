import { Badge } from "@mantine/core";
import { TbLock } from "react-icons/tb";
import useTranslate from "../../hooks/useTranslate.hook";

export default function EncryptedBadge() {
  const t = useTranslate();
  return (
    <Badge
      color="violet"
      variant="light"
      leftSection={<TbLock size={14} aria-hidden="true" />}
    >
      {t("sealed.badge")}
    </Badge>
  );
}
