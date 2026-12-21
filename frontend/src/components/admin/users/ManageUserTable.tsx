import {
  ActionIcon,
  Anchor,
  Badge,
  Box,
  Group,
  Skeleton,
  Table,
} from "@mantine/core";
import { useModals } from "@mantine/modals";
import Link from "next/link";
import { TbCheck, TbEdit, TbTrash } from "react-icons/tb";
import User from "../../../types/user.type";
import showUpdateUserModal from "./showUpdateUserModal";
import { FormattedMessage } from "react-intl";
import useTranslate from "../../../hooks/useTranslate.hook";
import { HoverTip } from "../../core/HoverTip";
import { byteToHumanSizeString } from "../../../utils/fileSize.util";
import { CustomPasswordPolicy } from "../../../types/config.type";

const ManageUserTable = ({
  users,
  getUsers,
  deleteUser,
  isLoading,
  customPasswordPolicy,
}: {
  users: User[];
  getUsers: () => void;
  deleteUser: (user: User) => void;
  isLoading: boolean;
  customPasswordPolicy: CustomPasswordPolicy;
}) => {
  const modals = useModals();
  const t = useTranslate();

  const showDisplayName = users.some((user) => !!user.displayName);
  const showStorageQuota = users.some((user) => !!user.storageQuotaLimit);
  const showMaxShareSize = users.some((user) => !!user.shareSizeLimit);

  return (
    <Box sx={{ display: "block", overflowX: "auto" }}>
      <Table verticalSpacing="sm">
        <Table.Thead>
          <Table.Tr>
            {showDisplayName && (
              <Table.Th>
                <FormattedMessage id="admin.users.table.displayName" />
              </Table.Th>
            )}
            <Table.Th>
              <FormattedMessage id="admin.users.table.username" />
            </Table.Th>
            <Table.Th>
              <FormattedMessage id="admin.users.table.email" />
            </Table.Th>
            <Table.Th>
              <FormattedMessage id="admin.users.table.admin" />
            </Table.Th>
            {showStorageQuota && (
              <Table.Th>
                <FormattedMessage id="admin.users.table.storageQuota" />
              </Table.Th>
            )}
            {showMaxShareSize && (
              <Table.Th>
                <FormattedMessage id="admin.users.table.maxShareSize" />
              </Table.Th>
            )}
            <Table.Th></Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {isLoading
            ? getSkeletonRows(
                showDisplayName,
                showStorageQuota,
                showMaxShareSize,
              )
            : users.map((user) => (
                <Table.Tr key={user.id}>
                  {showDisplayName && (
                    <Table.Td>{user.displayName || "-"}</Table.Td>
                  )}
                  <Table.Td>
                    {/* the account's own page, with all it did */}
                    <Anchor component={Link} href={`/admin/users/${user.id}`}>
                      {user.username}
                    </Anchor>{" "}
                    {user.isLdap ? (
                      <Badge style={{ marginLeft: "1em" }}>LDAP</Badge>
                    ) : null}
                  </Table.Td>
                  <Table.Td>{user.email}</Table.Td>
                  <Table.Td>{user.isAdmin && <TbCheck />}</Table.Td>
                  {showStorageQuota && (
                    <Table.Td>
                      {user.storageQuotaLimit
                        ? byteToHumanSizeString(
                            parseInt(user.storageQuotaLimit),
                          )
                        : "-"}
                    </Table.Td>
                  )}
                  {showMaxShareSize && (
                    <Table.Td>
                      {user.shareSizeLimit
                        ? byteToHumanSizeString(parseInt(user.shareSizeLimit))
                        : "-"}
                    </Table.Td>
                  )}
                  <Table.Td>
                    <Group justify="flex-end">
                      {user.isLdap ? null : (
                        <HoverTip label={t("common.button.edit")}>
                          <ActionIcon
                            variant="light"
                            color="blue"
                            size={25}
                            onClick={() =>
                              showUpdateUserModal(
                                modals,
                                user,
                                getUsers,
                                customPasswordPolicy,
                              )
                            }
                          >
                            <TbEdit />
                          </ActionIcon>
                        </HoverTip>
                      )}
                      <HoverTip label={t("common.button.delete")}>
                        <ActionIcon
                          variant="light"
                          color="red"
                          size={25}
                          onClick={() => deleteUser(user)}
                        >
                          <TbTrash />
                        </ActionIcon>
                      </HoverTip>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
        </Table.Tbody>
      </Table>
    </Box>
  );
};

const getSkeletonRows = (
  showDisplayName: boolean,
  showStorageQuota: boolean,
  showMaxShareSize: boolean,
) =>
  [...Array(10)].map((v, i) => (
    <Table.Tr key={i}>
      {showDisplayName && (
        <Table.Td>
          <Skeleton key={i} height={20} />
        </Table.Td>
      )}
      <Table.Td>
        <Skeleton key={i} height={20} />
      </Table.Td>
      <Table.Td>
        <Skeleton key={i} height={20} />
      </Table.Td>
      <Table.Td>
        <Skeleton key={i} height={20} />
      </Table.Td>
      {showStorageQuota && (
        <Table.Td>
          <Skeleton key={i} height={20} />
        </Table.Td>
      )}
      {showMaxShareSize && (
        <Table.Td>
          <Skeleton key={i} height={20} />
        </Table.Td>
      )}
      <Table.Td>
        <Skeleton key={i} height={20} />
      </Table.Td>
    </Table.Tr>
  ));

export default ManageUserTable;
