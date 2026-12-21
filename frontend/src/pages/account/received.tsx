import {
  Box,
  Button,
  Center,
  Group,
  Space,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import moment from "moment";
import Link from "next/link";
import { useRouter } from "next/router";
import { useEffect, useState } from "react";
import { FormattedMessage } from "react-intl";
import Meta from "../../components/Meta";
import CenterLoader from "../../components/core/CenterLoader";
import useConfig from "../../hooks/config.hook";
import useTranslate from "../../hooks/useTranslate.hook";
import useHomeHref from "../../hooks/homeHref.hook";
import shareService from "../../services/share.service";

const ReceivedShares = () => {
  const t = useTranslate();
  const router = useRouter();
  const config = useConfig();
  const homeHref = useHomeHref();
  const [receivedShares, setReceivedShares] = useState<any[]>();

  useEffect(() => {
    if (!config.get("share.enableUserRecipients")) {
      router.replace(homeHref);
      return;
    }
    shareService.getReceivedShares().then((data) => setReceivedShares(data));
  }, []);

  if (!receivedShares) return <CenterLoader />;

  return (
    <>
      <Meta title={t("account.received-shares.title")} />
      <Title mb={30} order={3}>
        <FormattedMessage id="account.received-shares.title" />
      </Title>
      {receivedShares.length === 0 ? (
        <Center style={{ height: "70vh" }}>
          <Stack align="center" gap={10}>
            <Title order={3}>
              <FormattedMessage id="account.received-shares.title.empty" />
            </Title>
            <Text>
              <FormattedMessage id="account.received-shares.description.empty" />
            </Text>
            <Space h={5} />
          </Stack>
        </Center>
      ) : (
        <Box sx={{ display: "block", overflowX: "auto" }}>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>
                  <FormattedMessage id="account.shares.table.id" />
                </Table.Th>
                <Table.Th>
                  <FormattedMessage id="account.shares.table.name" />
                </Table.Th>
                <Table.Th>
                  <FormattedMessage id="account.received-shares.table.from" />
                </Table.Th>
                <Table.Th>
                  <FormattedMessage id="account.shares.table.expiresAt" />
                </Table.Th>
                <Table.Th></Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {receivedShares.map(({ share }) => (
                <Table.Tr key={share.id}>
                  <Table.Td>{share.id}</Table.Td>
                  <Table.Td>{share.name}</Table.Td>
                  <Table.Td>{share.creator?.username ?? "—"}</Table.Td>
                  <Table.Td>
                    {moment(share.expiration).unix() === 0 ? (
                      <FormattedMessage id="account.shares.table.expiry-never" />
                    ) : (
                      moment(share.expiration).format("LLL")
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Group justify="flex-end">
                      <Button
                        component={Link}
                        href={`/share/${share.id}`}
                        variant="light"
                        size="xs"
                        color="victoria"
                      >
                        <FormattedMessage id="account.received-shares.button.open" />
                      </Button>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Box>
      )}
    </>
  );
};

export default ReceivedShares;
