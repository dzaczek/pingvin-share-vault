import {
  Accordion,
  ActionIcon,
  Anchor,
  Box,
  Button,
  Center,
  Group,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { useModals } from "@mantine/modals";
import moment from "moment";
import { useEffect, useState } from "react";
import { TbInfoCircle, TbLink, TbPlus, TbTrash } from "react-icons/tb";
import { FormattedMessage } from "react-intl";
import Meta from "../../components/Meta";
import showReverseShareLinkModal from "../../components/account/showReverseShareLinkModal";
import showShareLinkModal from "../../components/account/showShareLinkModal";
import { HoverTip } from "../../components/core/HoverTip";
import CenterLoader from "../../components/core/CenterLoader";
import showCreateReverseShareModal from "../../components/share/modals/showCreateReverseShareModal";
import useConfig from "../../hooks/config.hook";
import useUser from "../../hooks/user.hook";
import useTranslate from "../../hooks/useTranslate.hook";
import shareService from "../../services/share.service";
import { MyReverseShare } from "../../types/share.type";
import { byteToHumanSizeString } from "../../utils/fileSize.util";
import toast from "../../utils/toast.util";

const MyShares = () => {
  const modals = useModals();
  const clipboard = useClipboard();
  const t = useTranslate();

  const config = useConfig();
  const { user } = useUser();
  const appUrl = config.get("general.appUrl");
  const defaultAppUrl = config.get("general.appUrl", true);

  const userMaxShareSize = user?.shareSizeLimit
    ? parseInt(user.shareSizeLimit)
    : parseInt(config.get("share.maxSize"));

  const [reverseShares, setReverseShares] = useState<MyReverseShare[]>();

  const getReverseShares = () => {
    shareService
      .getMyReverseShares()
      .then((shares) => setReverseShares(shares));
  };

  useEffect(() => {
    getReverseShares();
  }, []);

  if (!reverseShares) return <CenterLoader />;
  return (
    <>
      <Meta title={t("account.reverseShares.title")} />
      <Group justify="space-between" align="baseline" mb={20}>
        <Group align="center" gap={3} mb={30}>
          <Title order={3}>
            <FormattedMessage id="account.reverseShares.title" />
          </Title>
          <HoverTip label={t("account.reverseShares.description")}>
            <ActionIcon color="blue">
              <TbInfoCircle />
            </ActionIcon>
          </HoverTip>
        </Group>
        {user?.allowCreateReverseShares !== false && (
          <Button
            onClick={() =>
              showCreateReverseShareModal(
                modals,
                config.get("smtp.enabled"),
                user?.isAdmin
                  ? { value: 0, unit: "days" }
                  : config.get("share.maxExpiration"),
                config.get("share.defaultExpiration"),
                config.get("share.reverseShareSimpleOnly"),
                appUrl,
                defaultAppUrl,
                userMaxShareSize,
                getReverseShares,
                config.get("share.shareIdLength"),
              )
            }
            leftSection={<TbPlus size={20} />}
          >
            <FormattedMessage id="common.button.create" />
          </Button>
        )}
      </Group>
      {reverseShares.length == 0 ? (
        <Center style={{ height: "70vh" }}>
          <Stack align="center" gap={10}>
            <Title order={3}>
              <FormattedMessage id="account.reverseShares.title.empty" />
            </Title>
            <Text
              c={
                user?.allowCreateReverseShares === false ? "dimmed" : undefined
              }
              ta="center"
            >
              <FormattedMessage
                id={
                  user?.allowCreateReverseShares === false
                    ? "account.reverseShares.description.not-allowed"
                    : "account.reverseShares.description.empty"
                }
              />
            </Text>
          </Stack>
        </Center>
      ) : (
        <Box sx={{ display: "block", overflowX: "auto" }}>
          <Table>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t("reverse.private")}</Table.Th>
                <Table.Th>
                  <FormattedMessage id="account.reverseShares.table.shares" />
                </Table.Th>
                <Table.Th>
                  <FormattedMessage id="account.reverseShares.table.remaining" />
                </Table.Th>
                <Table.Th>
                  <FormattedMessage id="account.reverseShares.table.max-size" />
                </Table.Th>
                <Table.Th>
                  <FormattedMessage id="account.reverseShares.table.expires" />
                </Table.Th>
                <Table.Th></Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {reverseShares.map((reverseShare) => (
                <Table.Tr key={reverseShare.id}>
                  <Table.Td style={{ maxWidth: 240, overflowWrap: "anywhere" }}>
                    {reverseShare.description || "—"}
                    {reverseShare.easyUpload && <div>{t("reverse.easy")}</div>}
                  </Table.Td>
                  <Table.Td style={{ width: 220 }}>
                    {reverseShare.shares.length == 0 ? (
                      <Text c="dimmed" size="sm">
                        <FormattedMessage id="account.reverseShares.table.no-shares" />
                      </Text>
                    ) : (
                      <Accordion>
                        <Accordion.Item
                          value="customization"
                          sx={{ borderBottom: "none" }}
                        >
                          <Accordion.Control p={0}>
                            <Text size="sm">
                              {reverseShare.shares.length == 1
                                ? `1 ${t(
                                    "account.reverseShares.table.count.singular",
                                  )}`
                                : `${reverseShare.shares.length} ${t(
                                    "account.reverseShares.table.count.plural",
                                  )}`}
                            </Text>
                          </Accordion.Control>
                          <Accordion.Panel>
                            {reverseShare.shares.map((share) => (
                              <Group key={share.id} mb={4}>
                                <Anchor
                                  href={`${appUrl !== defaultAppUrl ? appUrl : window.location.origin}/share/${share.id}`}
                                  target="_blank"
                                >
                                  <Text maw={120} truncate>
                                    {share.id}
                                  </Text>
                                </Anchor>
                                <HoverTip label={t("common.button.copy-link")}>
                                  <ActionIcon
                                    color="victoria"
                                    variant="light"
                                    size={25}
                                    onClick={() => {
                                      if (window.isSecureContext) {
                                        clipboard.copy(
                                          `${appUrl !== defaultAppUrl ? appUrl : window.location.origin}/s/${share.id}`,
                                        );
                                        toast.success(
                                          t("common.notify.copied-link"),
                                        );
                                      } else {
                                        showShareLinkModal(
                                          modals,
                                          share.id,
                                          appUrl,
                                          defaultAppUrl,
                                        );
                                      }
                                    }}
                                  >
                                    <TbLink />
                                  </ActionIcon>
                                </HoverTip>
                              </Group>
                            ))}
                          </Accordion.Panel>
                        </Accordion.Item>
                      </Accordion>
                    )}
                  </Table.Td>
                  <Table.Td>{reverseShare.remainingUses}</Table.Td>
                  <Table.Td>
                    {byteToHumanSizeString(parseInt(reverseShare.maxShareSize))}
                  </Table.Td>
                  <Table.Td>
                    {moment(reverseShare.shareExpiration).unix() === 0
                      ? "Never"
                      : moment(reverseShare.shareExpiration).format("LLL")}
                  </Table.Td>
                  <Table.Td>
                    <Group justify="flex-end">
                      <HoverTip label={t("common.button.copy-link")}>
                        <ActionIcon
                          color="victoria"
                          variant="light"
                          size={25}
                          onClick={() => {
                            if (window.isSecureContext) {
                              clipboard.copy(
                                `${appUrl !== defaultAppUrl ? appUrl : window.location.origin}/upload/${
                                  reverseShare.token
                                }`,
                              );
                              toast.success(t("common.notify.copied-link"));
                            } else {
                              showReverseShareLinkModal(
                                modals,
                                reverseShare.token,
                                appUrl,
                                defaultAppUrl,
                              );
                            }
                          }}
                        >
                          <TbLink />
                        </ActionIcon>
                      </HoverTip>
                      <HoverTip label={t("common.button.delete")}>
                        <ActionIcon
                          color="red"
                          variant="light"
                          size={25}
                          onClick={() => {
                            modals.openConfirmModal({
                              title: t(
                                "account.reverseShares.modal.delete.title",
                              ),
                              children: (
                                <Text size="sm">
                                  <FormattedMessage id="account.reverseShares.modal.delete.description" />
                                </Text>
                              ),
                              confirmProps: {
                                color: "red",
                              },
                              labels: {
                                confirm: t("common.button.delete"),
                                cancel: t("common.button.cancel"),
                              },
                              onConfirm: () => {
                                shareService.removeReverseShare(
                                  reverseShare.id,
                                );
                                setReverseShares(
                                  reverseShares.filter(
                                    (item) => item.id !== reverseShare.id,
                                  ),
                                );
                              },
                            });
                          }}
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
      )}
    </>
  );
};

export default MyShares;
