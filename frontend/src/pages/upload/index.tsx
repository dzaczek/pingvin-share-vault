import EncryptedBadge from "../../components/share/EncryptedBadge";
import { ScanError, sendEncrypted } from "../../services/encryptedShare";
import { getApiErrorMessage } from "../../utils/error.util";
import { consumeSharedFiles } from "../../utils/shareTarget.util";
import {
  Box,
  Button,
  Center,
  CopyButton,
  Textarea,
  Divider,
  Group,
  Paper,
  Progress,
  RingProgress,
  Space,
  Stack,
  Text,
  ThemeIcon,
  Title,
  useMantineTheme,
} from "@mantine/core";
import { useModals } from "@mantine/modals";
import { cleanNotifications } from "@mantine/notifications";
import { AxiosError } from "axios";
import pLimit from "p-limit";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { TbCheck, TbShieldLock } from "react-icons/tb";
import { FormattedMessage } from "react-intl";
import Meta from "../../components/Meta";
import Dropzone from "../../components/upload/Dropzone";
import FileList from "../../components/upload/FileList";
import showCompletedUploadModal, {
  Body as CompletedUploadBody,
} from "../../components/upload/modals/showCompletedUploadModal";
import showCreateUploadModal, {
  generateAvailableLink,
  CreateUploadModalBody,
  SimplifiedCreateUploadModalModal,
} from "../../components/upload/modals/showCreateUploadModal";
import useConfig from "../../hooks/config.hook";
import useConfirmLeave from "../../hooks/confirm-leave.hook";
import useTranslate from "../../hooks/useTranslate.hook";
import { useUploadPanel } from "../../hooks/uiStyle.hook";
import useUser from "../../hooks/user.hook";
import shareService from "../../services/share.service";
import { FileUpload } from "../../types/File.type";
import {
  CHUNK_RETRY_DELAY_MS,
  isRetryableUploadError,
  MAX_CHUNK_UPLOAD_RETRIES,
} from "../../utils/upload.util";
import { CompletedShare, CreateShare, Share } from "../../types/share.type";
import { byteToHumanSizeString } from "../../utils/fileSize.util";
import toast from "../../utils/toast.util";
import { useRouter } from "next/router";
import {
  getNormalizedFileName,
  filterDuplicateFiles,
} from "../../utils/file.util";

const promiseLimit = pLimit(3);
let errorToastShown = false;
let createdShare: Share;

const Upload = ({
  maxShareSize,
  isReverseShare = false,
  simplified,
  easyToken,
}: {
  maxShareSize?: number;
  isReverseShare: boolean;
  simplified: boolean;
  easyToken?: string;
}) => {
  const busy = useRef(false);
  const [sealedLink, setSealedLink] = useState("");
  const [scanning, setScanning] = useState(false);
  const [sent, setSent] = useState(false);
  const modals = useModals();
  const router = useRouter();
  const t = useTranslate();

  const { user } = useUser();
  const config = useConfig();
  const [files, setFiles] = useState<FileUpload[]>([]);
  const [isUploading, setisUploading] = useState(false);
  // Precision, and Glass when asked, keep the whole flow in one panel
  // instead of two modals
  const uploadPanel = useUploadPanel();
  const theme = useMantineTheme();
  const [completedShare, setCompletedShare] = useState<CompletedShare>();

  useConfirmLeave({
    message: t(sealedLink ? "sealed.keep" : "upload.notify.confirm-leave"),
    enabled: isUploading || !!sealedLink,
  });

  const chunkSize = useRef(parseInt(config.get("share.chunkSize")));

  maxShareSize ??= user?.shareSizeLimit
    ? parseInt(user.shareSizeLimit)
    : parseInt(config.get("share.maxSize"));

  const currentFilesSize = useMemo(() => {
    return files.reduce((acc, file) => acc + file.size, 0);
  }, [files]);

  const sharedRequest = useRef<string>(undefined);
  useEffect(() => {
    const id = router.query?.shared;
    if (
      isReverseShare ||
      typeof id !== "string" ||
      !id ||
      sharedRequest.current === id ||
      !router.isReady
    )
      return;
    sharedRequest.current = id;
    void router.replace("/upload", undefined, { shallow: true });
    consumeSharedFiles(id)
      .then((incoming) => {
        if (!incoming.length) {
          toast.error(t("upload.sharedError"));
          return;
        }
        if (
          incoming.reduce((n, file) => n + file.size, 0) + currentFilesSize >
          maxShareSize!
        ) {
          toast.error(
            t("upload.dropzone.notify.file-too-big", {
              maxSize: byteToHumanSizeString(maxShareSize!),
            }),
          );
          return;
        }
        setFiles((previous) => [...previous, ...incoming]);
      })
      .catch(() => toast.error(t("upload.sharedError")));
  }, [router.isReady, router.query?.shared, isReverseShare]);
  const autoOpenCreateUploadModal = config.get("share.autoOpenShareModal");

  const uploadFiles = async (share: CreateShare, files: FileUpload[]) => {
    setisUploading(true);

    try {
      const isReverseShare = router.pathname != "/upload";
      const totalSize = files.reduce((acc, file) => acc + file.size, 0);
      createdShare = await shareService.create(
        { ...share, size: totalSize },
        isReverseShare,
      );
    } catch (e) {
      toast.axiosError(e);
      setisUploading(false);
      if (easyToken) {
        busy.current = false;
        setFiles([]);
      }
      return;
    }

    if (share.encrypted) {
      const id = createdShare.id;
      try {
        if (!createdShare.encrypted) throw new Error("Unsupported server");
        const token = await sendEncrypted(
          id,
          files,
          chunkSize.current,
          (index, value) => {
            files[index].uploadingProgress = value;
            setFiles([...files]);
          },
          () => setScanning(true),
        );
        const origin =
          config.get("general.appUrl") !== config.get("general.appUrl", true)
            ? config.get("general.appUrl")
            : window.location.origin;
        setSealedLink(
          origin.replace(/\/$/, "") + "/share/" + id + "#key=" + token,
        );
      } catch (e) {
        toast.error(
          e instanceof ScanError
            ? t(e.infected ? "sealed.infected" : "sealed.unscanned")
            : (getApiErrorMessage(e) ?? t("sealed.failed")),
          { autoClose: false },
        );
        await shareService.remove(id).catch(() => undefined);
      } finally {
        setScanning(false);
        setFiles([]);
        setisUploading(false);
      }
      return;
    }
    const fileUploadPromises = files.map(async (file, fileIndex) =>
      // Limit the number of concurrent uploads to 3
      promiseLimit(async () => {
        let fileId;

        const setFileProgress = (progress: number) => {
          setFiles((files) =>
            files.map((file, callbackIndex) => {
              if (fileIndex == callbackIndex) {
                file.uploadingProgress = progress;
              }
              return file;
            }),
          );
        };

        setFileProgress(1);

        let chunks = Math.ceil(file.size / chunkSize.current);

        // If the file is 0 bytes, we still need to upload 1 chunk
        if (chunks == 0) chunks++;

        let retries = 0;
        for (let chunkIndex = 0; chunkIndex < chunks; chunkIndex++) {
          const from = chunkIndex * chunkSize.current;
          const to = from + chunkSize.current;
          const blob = file.slice(from, to);
          try {
            await shareService
              .uploadFile(
                createdShare.id,
                blob,
                {
                  id: fileId,
                  name: getNormalizedFileName(file),
                },
                chunkIndex,
                chunks,
                (progressEvent) => {
                  if (progressEvent.total && file.size > 0) {
                    const chunkProgress =
                      progressEvent.loaded / progressEvent.total;
                    const uploadedBytesBeforeThisChunk =
                      chunkIndex * chunkSize.current;
                    const uploadedBytesInThisChunk = blob.size * chunkProgress;
                    const totalUploaded =
                      uploadedBytesBeforeThisChunk + uploadedBytesInThisChunk;
                    const overallPercent = (totalUploaded / file.size) * 100;
                    setFileProgress(Math.min(overallPercent, 99.9));
                  }
                },
              )
              .then((response) => {
                fileId = response.id;
              });

            setFileProgress(((chunkIndex + 1) / chunks) * 100);
            retries = 0;
          } catch (e) {
            if (
              e instanceof AxiosError &&
              e.response?.data.error == "unexpected_chunk_index"
            ) {
              // Retry with the expected chunk index
              chunkIndex = e.response!.data!.expectedChunkIndex - 1;
              continue;
            } else if (
              isRetryableUploadError(e) &&
              retries < MAX_CHUNK_UPLOAD_RETRIES
            ) {
              // Transient failure: send the same chunk again after a pause
              retries++;
              await new Promise((resolve) =>
                setTimeout(resolve, CHUNK_RETRY_DELAY_MS),
              );
              chunkIndex--;
              continue;
            } else {
              // Permanent failure (quota, locked share, rejected file) or
              // retries used up: stop this file instead of looping forever
              setFileProgress(-1);
              break;
            }
          }
        }
      }),
    );

    await Promise.all(fileUploadPromises);
    if (easyToken && files.some((file) => file.uploadingProgress === -1)) {
      busy.current = false;
      setisUploading(false);
      setFiles([]);
      toast.error(t("upload.notify.generic-error"));
    }
  };

  const createUploadOptions = {
    canEncrypt: !!user?.canEncrypt && !isReverseShare,
    isUserSignedIn: user ? true : false,
    isReverseShare,
    appUrl: config.get("general.appUrl"),
    defaultAppUrl: config.get("general.appUrl", true),
    allowUnauthenticatedShares: config.get(
      "security.allowUnauthenticatedShares",
    ),
    enableEmailRecepients: config.get("share.enableShareEmailRecipients"),
    enableUserRecipients: config.get("share.enableUserRecipients"),
    maxExpiration: user?.isAdmin
      ? { value: 0, unit: "days" }
      : config.get("share.maxExpiration"),
    defaultExpiration: config.get("share.defaultExpiration"),
    shareIdLength: config.get("share.shareIdLength"),
    simplified,
  };

  const showCreateUploadModalCallback = (files: FileUpload[]) => {
    showCreateUploadModal(modals, createUploadOptions, files, uploadFiles);
  };

  const handleDropzoneFilesChanged = (newFiles: FileUpload[]) => {
    const filtered = filterDuplicateFiles(newFiles, files, (normalizedName) =>
      toast.error(
        t("upload.notify.duplicate-skipped", { name: normalizedName }),
      ),
    );
    if (filtered.length === 0) return;

    if (easyToken) {
      if (busy.current) return;
      busy.current = true;
      setSent(false);
      setisUploading(true);
      setFiles(filtered);
      void (async () => {
        try {
          const id = await generateAvailableLink(
            createUploadOptions.shareIdLength,
          );
          await shareService.setReverseShare(easyToken);
          await uploadFiles(
            { id, expiration: "never", recipients: [], security: {} },
            filtered,
          );
        } catch (e) {
          busy.current = false;
          setisUploading(false);
          setFiles([]);
          toast.axiosError(e);
        }
      })();
      return;
    }
    if (autoOpenCreateUploadModal && !uploadPanel) {
      setFiles(filtered);
      showCreateUploadModalCallback(filtered);
    } else {
      setFiles((oldArr) => [...oldArr, ...filtered]);
    }
  };

  useEffect(() => {
    // Check if there are any files that failed to upload
    const fileErrorCount = files.filter(
      (file) => file.uploadingProgress == -1,
    ).length;

    if (fileErrorCount > 0) {
      if (!errorToastShown) {
        toast.error(
          t("upload.notify.count-failed", { count: fileErrorCount }),
          {
            withCloseButton: false,
            autoClose: false,
          },
        );
      }
      errorToastShown = true;
    } else {
      cleanNotifications();
      errorToastShown = false;
    }

    // Complete share
    if (
      files.length > 0 &&
      files.every((file) => file.uploadingProgress >= 100) &&
      fileErrorCount == 0
    ) {
      shareService
        .completeShare(createdShare.id)
        .then((share) => {
          setisUploading(false);
          if (easyToken) {
            busy.current = false;
            setSent(true);
          } else if (uploadPanel) setCompletedShare(share);
          else
            showCompletedUploadModal(
              modals,
              share,
              config.get("general.appUrl"),
              config.get("general.appUrl", true),
            );
          setFiles([]);
        })
        .catch(() => {
          if (easyToken) {
            busy.current = false;
            setisUploading(false);
            setFiles([]);
          }
          toast.error(t("upload.notify.generic-error"));
        });
    }
  }, [files]);

  if (user && user.allowShare === false && !isReverseShare) {
    return (
      <>
        <Meta title={t("upload.title")} />
        <Center style={{ height: "70vh" }}>
          <Stack align="center" gap={10}>
            <TbShieldLock size={48} color="gray" />
            <Title order={3}>
              <FormattedMessage id="upload.error.not-allowed.title" />
            </Title>
            <Text c="dimmed" ta="center">
              <FormattedMessage id="upload.error.not-allowed.description" />
            </Text>
            <Space h={5} />
            <Button component={Link} href="/account/shares" variant="light">
              <FormattedMessage id="account.shares.title" />
            </Button>
          </Stack>
        </Center>
      </>
    );
  }

  if (scanning || sealedLink)
    return (
      <Paper p="lg" mx="auto" maw={620} withBorder>
        <Stack>
          <EncryptedBadge />
          <Title order={3}>
            {t(scanning ? "sealed.scan" : "sealed.ready")}
          </Title>
          {scanning ? (
            <Progress value={100} animated />
          ) : (
            <>
              <Text>{t("sealed.keep")}</Text>
              <Textarea
                readOnly
                autosize
                value={sealedLink}
                aria-label={t("sealed.ready")}
              />
              <CopyButton value={sealedLink}>
                {({ copied, copy }) => (
                  <Button onClick={copy}>
                    {t(copied ? "sealed.copied" : "common.button.copy-link")}
                  </Button>
                )}
              </CopyButton>
              <Button variant="subtle" onClick={() => setSealedLink("")}>
                {t("sealed.close")}
              </Button>
            </>
          )}
        </Stack>
      </Paper>
    );
  if (easyToken)
    return (
      <Stack>
        <Meta title={t("upload.title")} />
        <Text role="status">{t(sent ? "reverse.sent" : "reverse.easy")}</Text>
        {isUploading ? (
          files.map((file) => (
            <Stack gap={4} key={getNormalizedFileName(file)}>
              <Text>{getNormalizedFileName(file)}</Text>
              <Progress
                aria-label={getNormalizedFileName(file)}
                value={Math.max(0, file.uploadingProgress)}
                animated
              />
            </Stack>
          ))
        ) : (
          <Dropzone
            maxShareSize={maxShareSize}
            currentFilesSize={0}
            onFilesChanged={handleDropzoneFilesChanged}
            isUploading={false}
          />
        )}
      </Stack>
    );
  if (uploadPanel) {
    const uploadedBytes = files.reduce(
      (n, file) => n + (file.size * Math.max(file.uploadingProgress, 0)) / 100,
      0,
    );
    const percent = currentFilesSize
      ? Math.floor((uploadedBytes / currentFilesSize) * 100)
      : 0;

    return (
      <>
        <Meta title={t("upload.title")} />
        {/* the golden section of a page about 1000px wide */}
        <Paper p="lg" mx="auto" sx={{ maxWidth: 618 }}>
          {completedShare ? (
            <Stack>
              <Group gap="sm" wrap="nowrap">
                <ThemeIcon color="green" radius={999} size={36}>
                  <TbCheck size={20} />
                </ThemeIcon>
                <Title order={3}>
                  <FormattedMessage id="upload.precision.done" />
                </Title>
              </Group>
              <CompletedUploadBody
                share={completedShare}
                appUrl={config.get("general.appUrl")}
                defaultAppUrl={config.get("general.appUrl", true)}
                onDone={
                  isReverseShare
                    ? undefined
                    : () => setCompletedShare(undefined)
                }
              />
            </Stack>
          ) : isUploading ? (
            <Stack align="center" gap="xs" py="md">
              <RingProgress
                size={180}
                thickness={10}
                roundCaps
                sections={[{ value: percent, color: theme.primaryColor }]}
                label={
                  <Text ta="center" fw={650} fz={28}>
                    {percent}%
                  </Text>
                }
              />
              <Text fw={600}>
                <FormattedMessage id="upload.precision.uploading" />
              </Text>
              <Text size="sm" c="dimmed">
                <FormattedMessage
                  id="upload.precision.progress"
                  values={{
                    done: byteToHumanSizeString(uploadedBytes),
                    total: byteToHumanSizeString(currentFilesSize),
                  }}
                />
              </Text>
            </Stack>
          ) : (
            <Stack>
              <Dropzone
                maxShareSize={maxShareSize}
                currentFilesSize={currentFilesSize}
                onFilesChanged={handleDropzoneFilesChanged}
                isUploading={isUploading}
              />
              {files.length > 0 && (
                <>
                  <Text size="xs" c="dimmed">
                    <FormattedMessage
                      id="upload.precision.summary"
                      values={{
                        count: files.length,
                        size: byteToHumanSizeString(currentFilesSize),
                        max: byteToHumanSizeString(maxShareSize),
                      }}
                    />
                  </Text>
                  <Box sx={{ maxHeight: 240, overflowY: "auto" }}>
                    <FileList<FileUpload> files={files} setFiles={setFiles} />
                  </Box>
                  <Divider />
                  {simplified ? (
                    <SimplifiedCreateUploadModalModal
                      options={createUploadOptions}
                      files={files}
                      uploadCallback={uploadFiles}
                    />
                  ) : (
                    <CreateUploadModalBody
                      options={createUploadOptions}
                      files={files}
                      uploadCallback={uploadFiles}
                    />
                  )}
                </>
              )}
            </Stack>
          )}
        </Paper>
      </>
    );
  }

  return (
    <>
      <Meta title={t("upload.title")} />
      <Group justify="flex-end" mb={20}>
        <Button
          loading={isUploading}
          disabled={files.length <= 0}
          onClick={() => showCreateUploadModalCallback(files)}
        >
          <FormattedMessage id="common.button.share" />
        </Button>
      </Group>
      <Dropzone
        title={
          !autoOpenCreateUploadModal && files.length > 0
            ? t("share.edit.append-upload")
            : undefined
        }
        maxShareSize={maxShareSize}
        currentFilesSize={currentFilesSize}
        onFilesChanged={handleDropzoneFilesChanged}
        isUploading={isUploading}
      />
      {files.length > 0 && (
        <FileList<FileUpload> files={files} setFiles={setFiles} />
      )}
    </>
  );
};
export default Upload;
