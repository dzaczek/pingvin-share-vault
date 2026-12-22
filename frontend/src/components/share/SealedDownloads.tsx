import EncryptedBadge from "./EncryptedBadge";
import {
  Alert,
  Button,
  Group,
  Paper,
  Progress,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useState } from "react";
import Meta from "../Meta";
import useTranslate from "../../hooks/useTranslate.hook";
import {
  memoryLimit,
  picker,
  saveEncrypted,
  SealedFile,
} from "../../services/encryptedShare";
import { Share } from "../../types/share.type";
import { byteToHumanSizeString } from "../../utils/fileSize.util";

export default function SealedDownloads({ share }: { share: Share }) {
  const t = useTranslate();
  const [active, setActive] = useState("");
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const token = /^#key=([A-Za-z0-9_-]{43})$/.exec(window.location.hash)?.[1];
  async function download(file: SealedFile) {
    if (!token) return;
    setActive(file.id);
    setFailed(false);
    setProgress(0);
    try {
      await saveEncrypted(share.id, file, token, setProgress);
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError"))
        setFailed(true);
    } finally {
      setActive("");
    }
  }
  return (
    <Paper p="lg" mx="auto" maw={760} withBorder>
      <Stack>
        <Meta title={t("sealed.title")} />
        <EncryptedBadge />
        <Title order={3}>{share.name || share.id}</Title>
        {share.description && <Text>{share.description}</Text>}
        <Text size="sm">{t("sealed.check")}</Text>
        {!token && <Alert color="orange">{t("sealed.missing")}</Alert>}
        {failed && <Alert color="red">{t("sealed.invalid")}</Alert>}
        {share.files.map((file: SealedFile) => {
          const unsupported = !picker() && Number(file.plainSize) > memoryLimit;
          return (
            <Paper key={file.id} withBorder p="sm">
              <Group justify="space-between">
                <div style={{ overflowWrap: "anywhere" }}>
                  <Text>{file.name}</Text>
                  <Text c="dimmed" size="sm">
                    {byteToHumanSizeString(Number(file.plainSize))}
                  </Text>
                </div>
                <Button
                  disabled={!token || !!active || unsupported}
                  loading={file.id === active}
                  onClick={() => download(file)}
                >
                  {t("sealed.save")}
                </Button>
              </Group>
              {unsupported && <Text size="sm">{t("sealed.browser")}</Text>}
              {active === file.id && <Progress mt="sm" value={progress} />}
            </Paper>
          );
        })}
      </Stack>
    </Paper>
  );
}
