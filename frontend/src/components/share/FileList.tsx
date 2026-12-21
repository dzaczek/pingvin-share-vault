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
    const recipientQuery = recipientId
      ? `?recipient=${encodeURIComponent(recipientId)}`
      : "";
    const link = `${config.get("general.appUrl") !== config.get("general.appUrl", true) ? config.get("general.appUrl") : window.location.origin}/api/shares/${
      share.id
    }/files/${file.id}${recipientQuery}`;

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
          cols={4}
          breakpoints={[{ maxWidth: "sm", cols: 2 }]}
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
                src={`/api/shares/${share.id}/files/${file.id}?download=false`}
              />
            </UnstyledButton>
          ))}
        </SimpleGrid>
      )}
      <Table>
        <thead>
          <tr>
            <th>
              <Group spacing="xs">
                <FormattedMessage id="share.table.name" />
                <TableSortIcon sort={sort} setSort={setSort} property="name" />
              </Group>
            </th>
            <th>
              <Group spacing="xs">
                <FormattedMessage id="share.table.size" />
                <TableSortIcon sort={sort} setSort={setSort} property="size" />
              </Group>
            </th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {isLoading ? (
            skeletonRows
          ) : (
            <FileTree
              files={files ?? []}
              path={(file) => file.name}
              row={(file) => (
                <tr key={file.id}>
                  <td>{renderFileName(file.name)}</td>
                  <td>{byteToHumanSizeString(parseInt(file.size))}</td>
                  <td>
                    <Group position="right" noWrap>
                      {shareService.isShareTextFile(file.name) && (
                        <HoverTip label={t("share.copy-text-contents")}>
                          <ActionIcon
                            color="blue"
                            variant="light"
                            size={25}
                            onClick={() => {
                              api
                                .get(
                                  `/shares/${share.id}/files/${file.id}?download=false`,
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
                  </td>
                </tr>
              )}
            />
          )}
        </tbody>
      </Table>
    </Box>
  );
};

const skeletonRows = [...Array(5)].map((c, i) => (
  <tr key={i}>
    <td>
      <Skeleton height={30} width={30} />
    </td>
    <td>
      <Skeleton height={14} />
    </td>
    <td>
      <Skeleton height={14} />
    </td>
    <td>
      <Skeleton height={25} width={25} />
    </td>
  </tr>
));

export default FileList;
