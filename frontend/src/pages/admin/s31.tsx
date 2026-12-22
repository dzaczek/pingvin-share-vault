import {
  Alert,
  Button,
  Center,
  Group,
  Loader,
  NumberInput,
  Paper,
  Select,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  Textarea,
  Title,
} from "@mantine/core";
import { useEffect, useState } from "react";
import { useIntl } from "react-intl";
import { TbRefresh } from "react-icons/tb";
import Meta from "../../components/Meta";
import api from "../../services/api.service";
import toast from "../../utils/toast.util";

interface Policy {
  mode: string;
  holodeck: boolean;
  odo: boolean;
  tricorder: boolean;
  threshold: number;
  minutes: number;
  starfleet: string;
}
const outcomes = ["refusedKnown", "refusedNew", "refusedWrong"] as const;
type Totals = Record<"bans" | (typeof outcomes)[number], number>;
interface Snapshot {
  labels: Record<string, string>;
  policy: Policy;
  locked: boolean;
  bans: { address: string; until: number }[];
  rehearsal: Totals & {
    addresses: (Totals & {
      address: string;
      signals: string[];
      last: string;
    })[];
  };
  events: {
    id: number;
    at: string;
    address: string;
    score: number;
    reason: string;
  }[];
}
const endpoint = "admin/s31";
export default function Bridge() {
  const { locale, formatMessage } = useIntl();
  const [data, setData] = useState<Snapshot>();
  const [policy, setPolicy] = useState<Policy>();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    api
      .get<Snapshot>(endpoint, {
        params: { locale },
        signal: controller.signal,
      })
      .then(({ data }) => {
        setData(data);
        setPolicy(data.policy);
        setFailed(false);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => controller.abort();
  }, [locale]);
  if (failed)
    return <Alert color="red">{formatMessage({ id: "common.error" })}</Alert>;
  if (!data || !policy)
    return (
      <Center>
        <Loader />
      </Center>
    );
  const { labels: t, bans, events, locked, rehearsal } = data;
  const disabled = busy || locked;
  const date = (value: string | number) =>
    new Date(value).toLocaleString(locale);
  async function run(action: "save" | "refresh" | "lift", address?: string) {
    setBusy(true);
    try {
      if (action === "save") await api.patch(endpoint, policy);
      if (action === "lift" && address)
        await api.post(endpoint + "/lift/" + encodeURIComponent(address), {});
      const { data: result } = await api.get<Snapshot>(endpoint, {
        params: { locale },
      });
      setData(result);
      if (action === "save") setPolicy(result.policy);
      if (action !== "refresh") toast.success(t.saved);
    } catch {
      toast.error(t.error);
    } finally {
      setBusy(false);
    }
  }
  return (
    <Stack gap="lg" pb="xl">
      <Meta title={t.title} />
      <Group justify="space-between">
        <Title order={3}>{t.title}</Title>
        <Button
          variant="light"
          leftSection={<TbRefresh />}
          disabled={busy}
          onClick={() => run("refresh")}
        >
          {t.refresh}
        </Button>
      </Group>
      {locked && <Alert>{t.locked}</Alert>}
      <Paper withBorder radius="md" p="lg">
        <Stack>
          <Select
            label={t.mode}
            allowDeselect={false}
            disabled={disabled}
            data={["off", "observe", "protect"].map((value) => ({
              value,
              label: t[value],
            }))}
            value={policy.mode}
            onChange={(mode) => mode && setPolicy({ ...policy, mode })}
          />
          <Text size="sm" c="dimmed">
            {t.hint} {t.savedBan}
          </Text>
          <Group gap="xl">
            {(["holodeck", "odo", "tricorder"] as const).map((key) => (
              <Switch
                key={key}
                label={t[key]}
                checked={policy[key]}
                disabled={disabled}
                onChange={(e) =>
                  setPolicy({ ...policy, [key]: e.currentTarget.checked })
                }
              />
            ))}
          </Group>
          <Text size="sm" c="dimmed">
            {t.details}
          </Text>
          <SimpleGrid cols={{ base: 1, sm: 2 }}>
            {(["threshold", "minutes"] as const).map((key) => (
              <NumberInput
                key={key}
                label={t[key]}
                disabled={disabled}
                min={key === "minutes" ? 1 : 3}
                max={key === "minutes" ? 1440 : 20}
                allowDecimal={false}
                value={policy[key]}
                onChange={(v) => setPolicy({ ...policy, [key]: v })}
              />
            ))}
          </SimpleGrid>
          <Textarea
            disabled={disabled}
            label={t.starfleet}
            placeholder={t.placeholder}
            value={policy.starfleet}
            maxLength={2048}
            onChange={(e) =>
              setPolicy({ ...policy, starfleet: e.currentTarget.value })
            }
          />
          <Group justify="flex-end">
            <Button
              disabled={
                disabled ||
                JSON.stringify(policy) === JSON.stringify(data.policy)
              }
              onClick={() => run("save")}
            >
              {t.save}
            </Button>
          </Group>
        </Stack>
      </Paper>
      <Title order={4}>{t.dryRun}</Title>
      <Text size="sm" c="dimmed">
        {t.dryRunHint}
      </Text>
      <SimpleGrid cols={{ base: 2, md: 4 }}>
        {(["bans", ...outcomes] as const).map((key) => (
          <Paper key={key} withBorder radius="md" p="md">
            <Text
              fz={28}
              fw={650}
              c={rehearsal[key] && /Known|New/.test(key) ? "orange" : undefined}
            >
              {rehearsal[key]}
            </Text>
            <Text size="sm">{key === "bans" ? t.shadowBans : t[key]}</Text>
          </Paper>
        ))}
      </SimpleGrid>
      {rehearsal.addresses.length > 0 && (
        <Table.ScrollContainer minWidth={750}>
          <Table striped>
            <Table.Thead>
              <Table.Tr>
                {["address", "signals", "shadowBans", ...outcomes, "last"].map(
                  (key) => (
                    <Table.Th key={key}>{t[key]}</Table.Th>
                  ),
                )}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rehearsal.addresses.map((row) => (
                <Table.Tr key={row.address}>
                  <Table.Td>{row.address}</Table.Td>
                  <Table.Td>
                    {row.signals.map((signal) => t[signal]).join(", ")}
                  </Table.Td>
                  <Table.Td>{row.bans}</Table.Td>
                  {outcomes.map((key) => (
                    <Table.Td key={key}>{row[key]}</Table.Td>
                  ))}
                  <Table.Td>{date(row.last)}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
      <Title order={4}>
        {t.bans} ({bans.length})
      </Title>
      {bans.length === 0 ? (
        <Text c="dimmed">{t.empty}</Text>
      ) : (
        <Table.ScrollContainer minWidth={500}>
          <Table striped>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t.address}</Table.Th>
                <Table.Th>{t.until}</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {bans.map((b) => (
                <Table.Tr key={b.address}>
                  <Table.Td>{b.address}</Table.Td>
                  <Table.Td>{date(b.until)}</Table.Td>
                  <Table.Td>
                    <Button
                      size="xs"
                      variant="light"
                      disabled={disabled}
                      onClick={() => run("lift", b.address)}
                    >
                      {t.lift}
                    </Button>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
      <Title order={4}>{t.events}</Title>
      {!events.length ? (
        <Text c="dimmed">{t.empty}</Text>
      ) : (
        <Table.ScrollContainer minWidth={550}>
          <Table striped>
            <Table.Thead>
              <Table.Tr>
                {["time", "address", "reason", "score"].map((key) => (
                  <Table.Th key={key}>{t[key]}</Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {events.map((e) => (
                <Table.Tr key={e.id}>
                  <Table.Td>{date(e.at)}</Table.Td>
                  <Table.Td>{e.address}</Table.Td>
                  <Table.Td>{t[e.reason]}</Table.Td>
                  <Table.Td>{e.score}</Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
    </Stack>
  );
}
