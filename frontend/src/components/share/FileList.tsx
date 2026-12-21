import { filePath, previewUrl, downloadUrl } from "../../utils/fileUrl.util";
import FileTree from "../core/FileTree";
import {
  Button,
  SimpleGrid,
  UnstyledButton,
  ActionIcon,
  Box,
  Group,
  Skeleton,
  Stack,
  Table,
  TextInput,
} from "@mantine/core";
import { useClipboard } from "@mantine/hooks";
import { useModals } from "@mantine/modals";
import { Dispatch, SetStateAction, useEffect, useState } from "react";
import {
  TbDownload,
  TbEye,
  TbLink,
  TbClipboard,
  TbVirusSearch,
} from "react-icons/tb";
import { FormattedMessage, useIntl } from "react-intl";
import useConfig from "../../hooks/config.hook";
import useTranslate from "../../hooks/useTranslate.hook";
import shareService from "../../services/share.service";
import { FileMetaData } from "../../types/File.type";
import { Share } from "../../types/share.type";
import { getAnonymousWarningConfigKeyForLocale } from "../../utils/anonymousWarningMessage.util";
import { byteToHumanSizeString } from "../../utils/fileSize.util";
import toast from "../../utils/toast.util";
import TableSortIcon, { TableSort } from "../core/SortIcon";
import showFilePreviewModal from "./modals/showFilePreviewModal";
import showAnonymousDownloadWarningModal from "./showAnonymousDownloadWarningModal";
import { HoverTip } from "../core/HoverTip";
import api from "../../services/api.service";

const renderFileName = (name: string) => {
  const parts = name.split("/");
  if (parts.length === 1) return name;
  const fileName = parts.pop();
  const folderPath = parts.join("/");
  return (
    <span>
      <span style={{ opacity: 0.5 }}>{folderPath}/</span>
      <span style={{ fontWeight: 600 }}>{fileName}</span>
    </span>
  );
};

const FileList = ({
  files,
  setShare,
  share,
  isLoading,
  recipientId,
  warnAnonymous,
  isAdmin,
}: {
  files?: FileMetaData[];
  setShare: Dispatch<SetStateAction<Share | undefined>>;
  share: Share;
  isLoading: boolean;
  recipientId?: string;
  warnAnonymous?: boolean;
  isAdmin?: boolean;
}) => {
  const clipboard = useClipboard();
  const config = useConfig();
  const modals = useModals();
  const t = useTranslate();
  const { locale } = useIntl();

  const anonymousWarningOverrideKey =
    getAnonymousWarningConfigKeyForLocale(locale);
  const anonymousWarningMessage = anonymousWarningOverrideKey
    ? config.get(anonymousWarningOverrideKey)
    : "";

  const [sort, setSort] = useState<TableSort>({
    property: "name",
    direction: "desc",
  });

  const sortFiles = () => {
    if (files && sort.property) {
      const sortedFiles = files.sort((a: any, b: any) => {
        if (sort.direction === "asc") {
          return b[sort.property!].localeCompare(a[sort.property!], undefined, {
            numeric: true,
          });
        } else {
          return a[sort.property!].localeCompare(b[sort.property!], undefined, {
            numeric: true,
          });
        }
      });

      setShare({
        ...share,
        files: sortedFiles,
      });
    }
  };

  const copyFileLink = (file: FileMetaData) => {
    const base =
      config.get("general.appUrl") !== config.get("general.appUrl", true)
        ? config.get("general.appUrl")
        : window.location.origin;
    const link = base + downloadUrl(share.id, file.id, recipientId);

    if (window.isSecureContext) {
      clipboard.copy(link);
      toast.success(t("common.notify.copied-link"));
    } else {
      modals.openModal({
        title: t("share.modal.file-link"),
        children: (
          <Stack align="stretch">
            <TextInput variant="filled" value={link} />
          </Stack>
        ),
      });
    }
  };

  useEffect(sortFiles, [sort]);
  const [gallery, setGallery] = useState(false);
  const images = isLoading
    ? []
    : (files ?? []).filter((file) =>
        /\.(png|jpe?g|gif|webp|avif)$/i.test(file.name),
      );

  return (
    <Box sx={{ display: "block", overflowX: "auto" }}>
      {images.length > 0 && (
        <Button
          variant="light"
          mb="sm"
          aria-expanded={gallery}
          onClick={() => setGallery(!gallery)}
        >
          {t("share.gallery")} ({images.length})
        </Button>
      )}
      {gallery && (
        <SimpleGrid
          cols={{ base: 2, sm: 4 }}

          mb="md"
        >
          {images.map((file) => (
            <UnstyledButton
              key={file.id}
              title={file.name}
              onClick={() => showFilePreviewModal(share.id, file, modals)}
            >
              <img
                alt={file.name}
                loading="lazy"
                style={{
                  width: "100%",
                  aspectRatio: "1",
                  objectFit: "cover",
                  borderRadius: 8,
                }}
                src={previewUrl(share.id, file.id)}
              />
            </UnstyledButton>
          ))}
        </SimpleGrid>
      )}
      <Table>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>
              <Group gap="xs">
                <FormattedMessage id="share.table.name" />
                <TableSortIcon sort={sort} setSort={setSort} property="name" />
              </Group>
            </Table.Th>
            <Table.Th>
              <Group gap="xs">
                <FormattedMessage id="share.table.size" />
                <TableSortIcon sort={sort} setSort={setSort} property="size" />
              </Group>
            </Table.Th>
            <Table.Th></Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {isLoading ? (
            skeletonRows
          ) : (
            <FileTree
              files={files ?? []}
              path={(file) => file.name}
              row={(file) => (
                <Table.Tr key={file.id}>
                  <Table.Td>{renderFileName(file.name)}</Table.Td>
                  <Table.Td>
                    {byteToHumanSizeString(parseInt(file.size))}
                  </Table.Td>
                  <Table.Td>
                    <Group justify="flex-end" wrap="nowrap">
                      {shareService.isShareTextFile(file.name) && (
                        <HoverTip label={t("share.copy-text-contents")}>
                          <ActionIcon
                            color="blue"
                            variant="light"
                            size={25}
                            onClick={() => {
                              api
                                .get(
                                  filePath(share.id, file.id) +
                                    "?download=false",
                                )
                                .then((res) => {
                                  if (window.isSecureContext) {
                                    clipboard.copy(res.data);
                                    toast.success(
                                      t("share.notify.copied-contents"),
                                    );
                                  } else {
                                    toast.error(
                                      t("share.notify.copy-not-supported"),
                                    );
                                  }
                                });
                            }}
                          >
                            <TbClipboard />
                          </ActionIcon>
                        </HoverTip>
                      )}
                      {shareService.doesFileSupportPreview(file.name) && (
                        <HoverTip label={t("common.button.preview")}>
                          <ActionIcon
                            color="green"
                            variant="light"
                            size={25}
                            onClick={() =>
                              showFilePreviewModal(share.id, file, modals)
                            }
                          >
                            <TbEye />
                          </ActionIcon>
                        </HoverTip>
                      )}
                      {!share.hasPassword && (
                        <HoverTip label={t("common.button.copy-link")}>
                          <ActionIcon
                            color="victoria"
                            variant="light"
                            size={25}
                            onClick={() => copyFileLink(file)}
                          >
                            <TbLink />
                          </ActionIcon>
                        </HoverTip>
                      )}

                      {isAdmin && (
                        <HoverTip label={t("share.file.lookup.virustotal")}>
                          <ActionIcon
                            color="orange"
                            variant="light"
                            size={25}
                            aria-label={t("share.file.lookup.virustotal")}
                            onClick={async () => {
                              // Opened before the request, not after it: a tab
                              // opened once the hash comes back is a popup as
                              // far as the browser is concerned, and gets
                              // blocked.
                              const tab = window.open("", "_blank");
                              try {
                                const sha256 = await shareService.getFileSha256(
                                  share.id,
                                  file.id,
                                );
                                const url = `https://www.virustotal.com/gui/file/${sha256}`;
                                if (tab) tab.location.href = url;
                                else window.open(url, "_blank");
                              } catch (e) {
                                tab?.close();
                                toast.axiosError(e);
                              }
                            }}
                          >
                            <TbVirusSearch />
                          </ActionIcon>
                        </HoverTip>
                      )}

                      <HoverTip label={t("common.button.download")}>
                        <ActionIcon
                          color="cyan"
                          variant="light"
                          size={25}
                          onClick={async () => {
                            const download = () =>
                              shareService.downloadFile(
                                share.id,
                                file.id,
                                recipientId,
                              );
                            if (warnAnonymous) {
                              showAnonymousDownloadWarningModal(
                                modals,
                                download,
                                anonymousWarningMessage,
                              );
                            } else {
                              await download();
                            }
                          }}
                        >
                          <TbDownload />
                        </ActionIcon>
                      </HoverTip>
                    </Group>
                  </Table.Td>
                </Table.Tr>
              )}
            />
          )}
        </Table.Tbody>
      </Table>
    </Box>
  );
};

const skeletonRows = [...Array(5)].map((c, i) => (
  <Table.Tr key={i}>
    <Table.Td>
      <Skeleton height={30} width={30} />
    </Table.Td>
    <Table.Td>
      <Skeleton height={14} />
    </Table.Td>
    <Table.Td>
      <Skeleton height={14} />
    </Table.Td>
    <Table.Td>
      <Skeleton height={25} width={25} />
    </Table.Td>
  </Table.Tr>
));

export default FileList;
