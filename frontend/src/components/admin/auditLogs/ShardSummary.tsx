import {
  Anchor,
  Center,
  Loader,
  Paper,
  Table,
  Text,
  Title,
} from "@mantine/core";
import moment from "moment";
import { useEffect, useState } from "react";
import { FormattedMessage } from "react-intl";
import auditLogService from "../../../services/auditLog.service";
import { ShardSummaryRow } from "../../../types/auditLog.type";
import { IdentityKind } from "./AuditLogTable";
import { byteToHumanSizeString } from "../../../utils/fileSize.util";
import toast from "../../../utils/toast.util";

const ShardSummary = ({
  onSelectShard,
}: {
  onSelectShard?: (kind: IdentityKind, value: string) => void;
}) => {
  const [rows, setRows] = useState<ShardSummaryRow[] | null>(null);

  useEffect(() => {
    auditLogService.shards().then(setRows).catch(toast.axiosError);
  }, []);

  if (!rows)
    return (
      <Center p="xl">
        <Loader />
      </Center>
    );

  if (rows.length === 0)
    return (
      <Center p="xl">
        <Text c="dimmed">
          <FormattedMessage id="admin.auditLogs.empty" />
        </Text>
      </Center>
    );

  const byShard = new Map<string, ShardSummaryRow[]>();
  for (const row of rows)
    byShard.set(row.shardId, [...(byShard.get(row.shardId) ?? []), row]);

  return (
    <>
      {[...byShard.entries()].map(([shardId, shardRows]) => (
        <Paper withBorder p="md" mb="md" key={shardId}>
          <Title order={5} mb="xs">
            <Anchor
              component="button"
              inherit
              onClick={() => onSelectShard?.("shardId", shardId)}
            >
              {shardId}
            </Anchor>
          </Title>
          <Table fz="sm" verticalSpacing="xs">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>
                  <FormattedMessage id="admin.auditLogs.table.action" />
                </Table.Th>
                <Table.Th>
                  <FormattedMessage id="admin.auditLogs.shards.storage" />
                </Table.Th>
                <Table.Th>
                  <FormattedMessage id="admin.auditLogs.shards.count" />
                </Table.Th>
                <Table.Th>
                  <FormattedMessage id="admin.auditLogs.shards.bytes" />
                </Table.Th>
                <Table.Th>
                  <FormattedMessage id="admin.auditLogs.shards.lastSeen" />
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {shardRows.map((row) => (
                <Table.Tr key={`${row.action}-${row.storage}`}>
                  <Table.Td>{row.action}</Table.Td>
                  <Table.Td>{row.storage ?? "-"}</Table.Td>
                  <Table.Td>{row.count}</Table.Td>
                  <Table.Td style={{ whiteSpace: "nowrap" }}>
                    {row.bytes ? byteToHumanSizeString(row.bytes) : "-"}
                  </Table.Td>
                  <Table.Td style={{ whiteSpace: "nowrap" }}>
                    {moment(row.lastSeen).format("lll")}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Paper>
      ))}
    </>
  );
};

export default ShardSummary;
